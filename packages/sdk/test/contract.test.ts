import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  Payri,
  PayriLicensing,
  Webhooks,
  type FetchLike,
  type VerifyLicenseParams,
  type ActivateLicenseParams,
  type DeactivateLicenseParams,
  type CreateCheckoutSessionParams,
  type CheckoutSession,
  type Customer,
  type CustomerMode,
  type CreateCustomerParams,
  type UpdateCustomerParams,
  type CustomerListParams,
  type CustomerListResponse,
  type CustomerLink,
  type CustomerSelector,
  type CancelCreditDebitParams,
  type CreateCreditDebitParams,
  type CreateCreditFreeDeductionParams,
  type CreateCreditGrantParams,
  type CreditDebit,
  type CreditLedgerEntryType,
  type RefundOrderParams,
  type CancelSubscriptionParams,
  type CreatePortalSessionParams,
  type StartTrialParams,
  type ProductTrial,
  type CreditGrantReason,
  type PortalSessionFlow,
  type SubscriptionPassWillEndEvent,
  type EntitlementDeliverParams,
  type EntitlementDeliverySource,
  type Entitlement,
  type EntitlementAddonSummary,
  type Order,
  type OrderRefundPreviewErrorCode,
  type Pricing,
  type PricingPlan,
  type ProductOptionAxis,
  type CreatePhoneVerificationParams,
  type CheckPhoneVerificationParams,
  type CreateIdentityVerificationParams,
  type Product,
  type ProductAddon,
  type DeliverableType,
  type ProductRefundAfterDelivery,
  type RefundRequestApproveParams,
  type RefundRequestRejectParams,
  type RefundRequestHoldParams,
  type RefundRequestCreditBreakdown,
  type RefundRequestCreditBreakdownDebit,
  type RefundRequestKind,
  type ApiErrorDetails,
  type ValidationErrorDetails,
  type ScopeMissingErrorDetails,
  type RefundRequestWarningCode,
  type SubscriptionCancelBlockedReason,
  type SubscriptionPassSource,
  type SubscriptionEndReason,
  type SubscriptionChangeKind,
  type SubscriptionChange,
  type SubscriptionHistoryEntry,
  type SubscriptionListParams,
  type Subscription,
  type SubscriptionUpdateKind,
  type SubscriptionUpdatedData,
  type ScheduledSubscriptionChange,
  type LicenseStatus,
  type PayriKnownErrorCode,
  type PayriErrorDetailsByCode,
  type CreditInsufficientErrorDetails,
  type CreditDebitDuplicateReferenceErrorDetails,
  type CreditLimitExceededErrorDetails,
  type CreditRefundAmountMismatchErrorDetails,
  type CreditPricingInvalidErrorDetails,
  type CreditDebitInvalidErrorDetails,
  type CreditFreeInsufficientErrorDetails,
  type UsagePeriod,
  type ImmediateSubscriptionCancelPreview,
  type SubscriptionCancelPreview,
  type SubscriptionRefundTerms,
  type ProductSubscriptionRefundTerms,
  type EntitlementUpdatedData,
  type ApiKeyScope,
} from '../src/index.js';

type JsonRecord = Record<string, unknown>;

interface RequestExample {
  method: string;
  url: string;
  body?: JsonRecord;
  headers?: Record<string, string>;
}

interface SpecOperation {
  operationId?: string;
  'x-payri-idempotent'?: boolean;
  'x-payri-request-example'?: RequestExample;
  'x-payri-response-example'?: JsonRecord;
  'x-payri-scope'?: string[];
  parameters?: Array<{ in?: string; name?: string }>;
  requestBody?: {
    content?: Record<string, {
      example?: unknown;
      examples?: Record<string, { value?: unknown }>;
    }>;
  };
}

interface OpenApiSpec {
  paths: Record<string, Record<string, SpecOperation>>;
  webhooks: Record<string, { post?: SpecOperation }>;
  'x-payri-error-catalog': Record<string, unknown>;
}

interface CapturedRequest {
  url: string;
  method: string;
  headers: Headers;
  body: JsonRecord | undefined;
}

interface CallContext {
  payri: Payri;
  calls: CapturedRequest[];
  example: RequestExample;
  url: URL;
  body: JsonRecord;
  idempotencyKey?: string;
}

type SdkCall = (context: CallContext) => Promise<unknown>;

const spec = JSON.parse(readFileSync(new URL('../openapi/v1.json', import.meta.url), 'utf8')) as OpenApiSpec;
const API_KEY = `pyr_test_${'a'.repeat(38)}`;
const SIGNING_KID = 'contract-test-key';
const WEBHOOK_SECRET_BYTES = new Uint8Array(Array.from({ length: 32 }, (_, index) => index + 1));
const WEBHOOK_SECRET = `whsec_${encodeBase64(WEBHOOK_SECRET_BYTES)}`;
const SIGNED_AT = Math.floor(Date.now() / 1000);

let licenseSigningKeyPair: CryptoKeyPair;
let licensePublicKey: string;

function pathId(url: URL): string {
  const segments = url.pathname.split('/').filter(Boolean);
  const index = segments.findIndex((segment) => [
    'sessions',
    'orders',
    'subscriptions',
    'refund-requests',
    'products',
    'licenses',
    'entitlements',
    'phone-verifications',
    'identity-verifications',
    'customers',
    'debits',
  ].includes(segment));
  return segments[index + 1] ?? '';
}

function queryParams(url: URL): JsonRecord {
  return Object.fromEntries(url.searchParams.entries());
}

function bodyWithoutNonce(body: JsonRecord | undefined): JsonRecord | undefined {
  if (body === undefined) return undefined;
  const { nonce: _nonce, ...rest } = body;
  return rest;
}

function createFetch(calls: CapturedRequest[]): FetchLike {
  return async (input, init = {}) => {
    const url = String(input);
    const requestBody = typeof init.body === 'string' ? JSON.parse(init.body) as JsonRecord : undefined;
    calls.push({
      url,
      method: init.method ?? 'GET',
      headers: new Headers(init.headers),
      body: requestBody,
    });

    const path = new URL(url).pathname;
    if (['/v1/licenses/verify', '/v1/licenses/activate', '/v1/licenses/deactivate'].includes(path)) {
      const responseBody = {
        ...spec.paths[path]?.post?.['x-payri-response-example'],
        nonce: requestBody?.nonce,
        issuedAt: new Date().toISOString(),
      };
      const responseText = JSON.stringify(responseBody);
      const signature = await crypto.subtle.sign(
        'Ed25519',
        licenseSigningKeyPair.privateKey,
        new TextEncoder().encode(responseText),
      );
      return new Response(responseText, {
        status: 200,
        headers: { 'Payri-Signature': `kid=${SIGNING_KID}, ed25519=${encodeBase64(new Uint8Array(signature))}` },
      });
    }

    return new Response('{}', { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
}

function createPayri(baseUrl: string, calls: CapturedRequest[]): Payri {
  return new Payri({ apiKey: API_KEY, baseUrl, fetch: createFetch(calls), maxRetries: 0 });
}

function createLicensing(baseUrl: string, productId: string, calls: CapturedRequest[]): PayriLicensing {
  return new PayriLicensing({
    productId,
    baseUrl,
    fetch: createFetch(calls),
    maxRetries: 0,
    publicKeys: { [SIGNING_KID]: licensePublicKey },
  });
}

function operationEntries(): Array<[string, string, SpecOperation]> {
  return Object.entries(spec.paths).flatMap(([path, pathItem]) =>
    Object.entries(pathItem).flatMap(([, operation]) => operation.operationId
      ? [[operation.operationId, path, operation] as [string, string, SpecOperation]]
      : []));
}

function operationFor(operationId: string): { path: string; operation: SpecOperation } {
  const found = operationEntries().find(([id]) => id === operationId);
  if (found === undefined) throw new Error(`OpenAPI operation ${operationId} was not found.`);
  return { path: found[1], operation: found[2] };
}

function callContext(
  example: RequestExample,
  calls: CapturedRequest[],
  idempotencyKey?: string,
): CallContext {
  const url = new URL(example.url);
  const body = example.body ?? {};
  return {
    payri: createPayri(url.origin, calls),
    calls,
    example,
    url,
    body,
    ...(idempotencyKey !== undefined ? { idempotencyKey } : {}),
  };
}

const sdkCalls: Record<string, SdkCall> = {
  CheckoutV1Controller_create: ({ payri, body, idempotencyKey }) =>
    payri.checkout.sessions.create(body as unknown as CreateCheckoutSessionParams, postOptions(idempotencyKey)),
  CheckoutV1Controller_get: ({ payri, url }) => payri.checkout.sessions.retrieve(pathId(url)),
  CustomersV1Controller_list: ({ payri, url }) => payri.customers.list(queryParams(url) as never),
  CustomersV1Controller_create: ({ payri, body, idempotencyKey }) =>
    payri.customers.create(body as unknown as CreateCustomerParams, postOptions(idempotencyKey)),
  CustomersV1Controller_get: ({ payri, url }) => payri.customers.retrieve(pathId(url)),
  CustomersV1Controller_update: ({ payri, url, body }) =>
    payri.customers.update(pathId(url), body as unknown as UpdateCustomerParams),
  CreditsV1Controller_balance: ({ payri, url }) => payri.credits.balance.retrieve(queryParams(url) as never),
  CreditsV1Controller_listDebits: ({ payri, url }) => payri.credits.debits.list(queryParams(url) as never),
  CreditsV1Controller_debit: ({ payri, body, idempotencyKey }) =>
    payri.credits.debits.create(body as unknown as CreateCreditDebitParams, postOptions(idempotencyKey)),
  CreditsV1Controller_getDebit: ({ payri, url }) => payri.credits.debits.retrieve(pathId(url)),
  CreditsV1Controller_cancelDebit: ({ payri, url, body, idempotencyKey }) =>
    payri.credits.debits.cancel(pathId(url), body as unknown as CancelCreditDebitParams, postOptions(idempotencyKey)),
  CreditsV1Controller_grant: ({ payri, body, idempotencyKey }) =>
    payri.credits.grants.create(body as unknown as CreateCreditGrantParams, postOptions(idempotencyKey)),
  CreditsV1Controller_deductFree: ({ payri, body, idempotencyKey }) =>
    payri.credits.freeDeductions.create(body as unknown as CreateCreditFreeDeductionParams, postOptions(idempotencyKey)),
  CreditsV1Controller_listLedger: ({ payri, url }) => payri.credits.ledger.list(queryParams(url) as never),
  EntitlementsV1Controller_list: ({ payri, url }) => payri.entitlements.list(queryParams(url) as never),
  EntitlementsV1Controller_get: ({ payri, url }) => payri.entitlements.retrieve(pathId(url)),
  EntitlementsV1Controller_deliver: ({ payri, url, body, idempotencyKey }) =>
    payri.entitlements.deliver(pathId(url), body as unknown as EntitlementDeliverParams, postOptions(idempotencyKey)),
  IdentityVerificationV1Controller_create: ({ payri, body, idempotencyKey }) =>
    payri.identityVerifications.create(body as unknown as CreateIdentityVerificationParams, postOptions(idempotencyKey)),
  IdentityVerificationV1Controller_get: ({ payri, url }) => payri.identityVerifications.retrieve(pathId(url)),
  PhoneVerificationsV1Controller_create: ({ payri, body, idempotencyKey }) =>
    payri.phoneVerifications.create(body as unknown as CreatePhoneVerificationParams, postOptions(idempotencyKey)),
  PhoneVerificationsV1Controller_get: ({ payri, url }) => payri.phoneVerifications.retrieve(pathId(url)),
  PhoneVerificationsV1Controller_check: ({ payri, url, body, idempotencyKey }) =>
    payri.phoneVerifications.check(pathId(url), body as unknown as CheckPhoneVerificationParams, postOptions(idempotencyKey)),
  LicenseV1Controller_list: ({ payri, url }) => payri.licenses.list(queryParams(url) as never),
  LicenseV1Controller_get: ({ payri, url }) => payri.licenses.retrieve(pathId(url)),
  LicenseAppV1Controller_verify: ({ example, body, calls }) => {
    const url = new URL(example.url);
    const { productId, nonce: _nonce, ...params } = body;
    return createLicensing(url.origin, String(productId), calls).verify(params as unknown as VerifyLicenseParams);
  },
  LicenseAppV1Controller_activate: ({ example, body, calls }) => {
    const url = new URL(example.url);
    const { productId, nonce: _nonce, ...params } = body;
    return createLicensing(url.origin, String(productId), calls).activate(params as unknown as ActivateLicenseParams);
  },
  LicenseAppV1Controller_deactivate: ({ example, body, calls }) => {
    const url = new URL(example.url);
    const { productId, nonce: _nonce, ...params } = body;
    return createLicensing(url.origin, String(productId), calls).deactivate(params as unknown as DeactivateLicenseParams);
  },
  OrdersV1Controller_list: ({ payri, url }) => payri.orders.list(queryParams(url) as never),
  OrdersV1Controller_get: ({ payri, url }) => payri.orders.retrieve(pathId(url)),
  OrdersV1Controller_refundPreview: ({ payri, url }) => payri.orders.refundPreview(pathId(url)),
  OrdersV1Controller_refund: ({ payri, url, body, idempotencyKey }) =>
    payri.orders.refund(pathId(url), body as unknown as RefundOrderParams, postOptions(idempotencyKey)),
  PortalSessionsV1Controller_create: ({ payri, body, idempotencyKey }) =>
    payri.portalSessions.create(body as unknown as CreatePortalSessionParams, postOptions(idempotencyKey)),
  ProductsV1Controller_list: ({ payri, url }) => payri.products.list(queryParams(url) as never),
  ProductsV1Controller_get: ({ payri, url }) => payri.products.retrieve(pathId(url)),
  RefundRequestsV1Controller_list: ({ payri, url }) => payri.refundRequests.list(queryParams(url) as never),
  RefundRequestsV1Controller_get: ({ payri, url }) => payri.refundRequests.retrieve(pathId(url)),
  RefundRequestsV1Controller_approve: ({ payri, url, body, idempotencyKey }) =>
    payri.refundRequests.approve(pathId(url), body as unknown as RefundRequestApproveParams, postOptions(idempotencyKey)),
  RefundRequestsV1Controller_reject: ({ payri, url, body, idempotencyKey }) =>
    payri.refundRequests.reject(pathId(url), body as unknown as RefundRequestRejectParams, postOptions(idempotencyKey)),
  RefundRequestsV1Controller_hold: ({ payri, url, body, idempotencyKey }) =>
    payri.refundRequests.hold(pathId(url), body as unknown as RefundRequestHoldParams, postOptions(idempotencyKey)),
  SubscriptionsV1Controller_list: ({ payri, url }) => payri.subscriptions.list(queryParams(url) as never),
  SubscriptionsV1Controller_get: ({ payri, url }) => payri.subscriptions.retrieve(pathId(url)),
  SubscriptionsV1Controller_previewCancel: ({ payri, url }) => payri.subscriptions.cancelPreview(pathId(url)),
  SubscriptionsV1Controller_cancel: ({ payri, url, body, idempotencyKey }) =>
    payri.subscriptions.cancel(pathId(url), body as unknown as CancelSubscriptionParams, postOptions(idempotencyKey)),
  SubscriptionsV1Controller_resume: ({ payri, url, idempotencyKey }) =>
    payri.subscriptions.resume(pathId(url), postOptions(idempotencyKey)),
  SubscriptionsV1Controller_startTrial: ({ payri, body, idempotencyKey }) =>
    payri.subscriptions.startTrial(body as unknown as StartTrialParams, postOptions(idempotencyKey)),
};

function postOptions(idempotencyKey: string | undefined): { idempotencyKey: string } | undefined {
  return idempotencyKey === undefined ? undefined : { idempotencyKey };
}

const excludedOperations = {
  // SDK는 서버가 제공하는 OpenAPI 문서를 호출하지 않고 패키지에 고정한 명세를 사용합니다.
  OpenApiV1Controller_getOpenApiDocument: true,
  OpenApiV1Controller_getOpenApiIndex: true,
  OpenApiV1Controller_getOpenApiTagDocument: true,
  // SDK는 서버가 돌려주는 서명 키를 신뢰하지 않고 앱에 고정된 공개 키만 검증에 사용합니다.
  LicenseAppV1Controller_signingKeys: true,
};

function sortedQuery(url: URL): Array<[string, string]> {
  return [...url.searchParams.entries()].sort(([leftKey, leftValue], [rightKey, rightValue]) =>
    leftKey.localeCompare(rightKey) || leftValue.localeCompare(rightValue));
}

function encodeBase64(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

async function signedWebhookHeaders(payload: string): Promise<Headers> {
  const key = await crypto.subtle.importKey('raw', WEBHOOK_SECRET_BYTES, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const id = 'evt_contract';
  const timestamp = String(SIGNED_AT);
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${id}.${timestamp}.${payload}`));
  return new Headers({
    'webhook-id': id,
    'webhook-timestamp': timestamp,
    'webhook-signature': `v1,${encodeBase64(new Uint8Array(signature))}`,
  });
}

function webhookExample(operation: SpecOperation): JsonRecord {
  const content = operation.requestBody?.content?.['application/json'];
  if (content?.example !== undefined) return content.example as JsonRecord;
  const first = Object.values(content?.examples ?? {}).find((item) => item.value !== undefined);
  if (first?.value === undefined) throw new Error('Webhook operation has no JSON request example.');
  return first.value as JsonRecord;
}

function typeValues(source: string, name: string): string[] {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = source.match(new RegExp(`export type ${escaped} =\\n((?:  \\| "(?:[^"\\\\]|\\\\.)*"\\n?)+);`));
  if (match === null) throw new Error(`Generated type ${name} was not found.`);
  return [...match[1]!.matchAll(/  \| ("(?:[^"\\]|\\.)*")/g)].map((entry) => JSON.parse(entry[1]!) as string);
}

function interfaceKeys(source: string, name: string): string[] {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = source.match(new RegExp(`export interface ${escaped} \\{\\n([\\s\\S]*?)\\n\\}`));
  if (match === null) throw new Error(`Generated interface ${name} was not found.`);
  return [...match[1]!.matchAll(/^  ("(?:[^"\\]|\\.)+"): \{/gm)]
    .map((entry) => JSON.parse(entry[1]!) as string);
}

describe('OpenAPI contract', () => {
  beforeAll(async () => {
    licenseSigningKeyPair = await crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify']);
    licensePublicKey = encodeBase64(new Uint8Array(await crypto.subtle.exportKey('raw', licenseSigningKeyPair.publicKey)));
  });

  it('covers every API operation except the intentionally unused discovery calls', () => {
    const specOperationIds = operationEntries().map(([operationId]) => operationId).sort();
    const sdkOperationIds = Object.keys(sdkCalls).sort();
    const excludedOperationIds = Object.keys(excludedOperations).sort();
    const covered = [...sdkOperationIds, ...excludedOperationIds].sort();

    expect(specOperationIds).toHaveLength(49);
    expect(sdkOperationIds).toHaveLength(45);
    expect(Object.keys(spec.webhooks)).toHaveLength(17);
    expect(Object.keys(spec.webhooks)).not.toContain('license.issue');
    expect(covered).toEqual(specOperationIds);
  });

  it.each(Object.entries(sdkCalls))('replays %s request example through the SDK', async (operationId, callSdk) => {
    const { operation } = operationFor(operationId);
    const example = operation['x-payri-request-example'];
    expect(example).toBeDefined();
    const calls: CapturedRequest[] = [];
    const context = callContext(example!, calls, example!.headers?.['Idempotency-Key']);

    // The SDK owns the nonce and the constructor supplies productId from the request example.
    await callSdk(context);

    expect(calls).toHaveLength(1);
    const actual = calls[0]!;
    const expectedUrl = new URL(example!.url);
    const actualUrl = new URL(actual.url);
    expect(actual.method).toBe(example!.method);
    expect(actualUrl.pathname).toBe(expectedUrl.pathname);
    expect(sortedQuery(actualUrl)).toEqual(sortedQuery(expectedUrl));

    const expectedBody = operationId.startsWith('LicenseAppV1Controller_')
      ? bodyWithoutNonce(example!.body)
      : example!.body;
    const actualBody = operationId.startsWith('LicenseAppV1Controller_')
      ? bodyWithoutNonce(actual.body)
      : actual.body;
    expect(actualBody).toEqual(expectedBody);
    expect(actual.headers.get('Idempotency-Key')).toBe(example!.headers?.['Idempotency-Key'] ?? null);
  });

  it.each(operationEntries().filter(([, , operation]) => operation['x-payri-idempotent'] === true))(
    'adds an idempotency key automatically for %s',
    async (operationId, _path, operation) => {
      const example = operation['x-payri-request-example']!;
      const calls: CapturedRequest[] = [];
      const context = callContext(example, calls);
      context.payri = createPayri(context.url.origin, calls);
      await sdkCalls[operationId]!(context);
      expect(calls[0]!.headers.get('Idempotency-Key')).toMatch(/^[0-9a-f-]{36}$/i);
    },
  );

  it.each(operationEntries().filter(([operationId, , operation]) =>
    operationId in sdkCalls && operation['x-payri-idempotent'] !== true))(
    'omits an idempotency key for non-idempotent %s',
    async (operationId, _path, operation) => {
      const example = operation['x-payri-request-example']!;
      const calls: CapturedRequest[] = [];
      const context = callContext(example, calls);
      await sdkCalls[operationId]!(context);
      expect(calls[0]!.headers.get('Idempotency-Key')).toBeNull();
    },
  );

  it.each(Object.entries(spec.webhooks))('constructs the signed %s webhook example', async (type, item) => {
    const operation = item.post;
    expect(operation).toBeDefined();
    const example = webhookExample(operation!);
    const payload = JSON.stringify(example);
    const headers = await signedWebhookHeaders(payload);
    const event = await Webhooks.constructEvent({ payload, headers, secret: WEBHOOK_SECRET, nowSeconds: SIGNED_AT });
    expect(event.type).toBe(type);
  });

  it('keeps generated error codes and scopes synchronized with the OpenAPI file', () => {
    const generated = readFileSync(new URL('../src/generated/spec-extensions.ts', import.meta.url), 'utf8');
    const expectedErrorCodes = Object.keys(spec['x-payri-error-catalog']).sort();
    const allOperations = [
      ...operationEntries().map(([, , operation]) => operation),
      ...Object.values(spec.webhooks).flatMap((item) => item.post === undefined ? [] : [item.post]),
    ];
    const expectedScopes = [...new Set(allOperations.flatMap((operation) => operation['x-payri-scope'] ?? []))].sort();
    expect(expectedErrorCodes).toHaveLength(128);
    expect(typeValues(generated, 'PayriKnownErrorCode')).toEqual(expectedErrorCodes);
    expect(typeValues(generated, 'ApiKeyScope')).toEqual(expectedScopes);
  });

  it('generates error details types from the OpenAPI error catalog', () => {
    const generated = readFileSync(new URL('../src/generated/spec-extensions.ts', import.meta.url), 'utf8');
    const expectedDetailsCodes = Object.entries(spec['x-payri-error-catalog'])
      .filter(([, entry]) => entry !== null && typeof entry === 'object' && Object.hasOwn(entry, 'details'))
      .map(([code]) => code)
      .sort();
    const detailsByCodeKeys = interfaceKeys(generated, 'PayriErrorDetailsByCode');
    const insufficient = { available: 3 } satisfies CreditInsufficientErrorDetails;
    const duplicateReference = { debitId: 'crd_123' } satisfies CreditDebitDuplicateReferenceErrorDetails;
    const limitExceeded = {
      scope: 'customer',
      limit: 500000,
      available: 120000,
    } satisfies CreditLimitExceededErrorDetails;
    const refundMismatch = { refundable: 9000 } satisfies CreditRefundAmountMismatchErrorDetails;
    const pricingInvalid = {} satisfies CreditPricingInvalidErrorDetails;
    const debitInvalid = { field: 'credits' } satisfies CreditDebitInvalidErrorDetails;
    const freeInsufficient = { available: 0 } satisfies CreditFreeInsufficientErrorDetails;
    const paymentAmountLimitExceeded = { limit: 1000000 } satisfies PayriErrorDetailsByCode['PAYMENT_AMOUNT_LIMIT_EXCEEDED'];
    const phoneRateLimited = { limit: 'phone_10m', retryAfter: 60 } satisfies PayriErrorDetailsByCode['PHONE_VERIFICATION_RATE_LIMITED'];
    const phoneSendFailed = { id: 'pv_failed' } satisfies PayriErrorDetailsByCode['PHONE_VERIFICATION_SEND_FAILED'];
    const phoneCodeInvalid = { attemptsLeft: 4 } satisfies PayriErrorDetailsByCode['PHONE_VERIFICATION_CODE_INVALID'];
    const phoneDailyRateLimited = { limit: 'store_24h', retryAfter: 3600 } satisfies PayriErrorDetailsByCode['PHONE_VERIFICATION_RATE_LIMITED'];
    const customerRefTaken = { customerId: 'cus_123' } satisfies PayriErrorDetailsByCode['CUSTOMER_REF_TAKEN'];
    const customerEmailTaken = { customerId: 'cus_123' } satisfies PayriErrorDetailsByCode['CUSTOMER_EMAIL_TAKEN'];
    const customerPhoneTaken = {} satisfies PayriErrorDetailsByCode['CUSTOMER_PHONE_TAKEN'];
    const validationFailed = { fields: [{ field: 'productId', message: '필수 값이에요.' }] } satisfies ValidationErrorDetails;
    const scopeMissing = { required: ['orders:read'] } satisfies ScopeMissingErrorDetails;
    const detailsByCode = {
      CREDIT_INSUFFICIENT: insufficient,
      CREDIT_DEBIT_DUPLICATE_REFERENCE: duplicateReference,
      CREDIT_LIMIT_EXCEEDED: limitExceeded,
      CREDIT_REFUND_AMOUNT_MISMATCH: refundMismatch,
      CREDIT_PRICING_INVALID: pricingInvalid,
      CREDIT_DEBIT_INVALID: debitInvalid,
      CREDIT_FREE_INSUFFICIENT: freeInsufficient,
      PAYMENT_AMOUNT_LIMIT_EXCEEDED: paymentAmountLimitExceeded,
      PHONE_VERIFICATION_RATE_LIMITED: phoneRateLimited,
      PHONE_VERIFICATION_SEND_FAILED: phoneSendFailed,
      PHONE_VERIFICATION_CODE_INVALID: phoneCodeInvalid,
      CUSTOMER_REF_TAKEN: customerRefTaken,
      CUSTOMER_EMAIL_TAKEN: customerEmailTaken,
      CUSTOMER_PHONE_TAKEN: customerPhoneTaken,
      VALIDATION_FAILED: validationFailed,
      API_KEY_SCOPE_MISSING: scopeMissing,
    } satisfies PayriErrorDetailsByCode;

    // @ts-expect-error CREDIT_INSUFFICIENT에는 available이 필요합니다.
    const missingAvailable: CreditInsufficientErrorDetails = {};
    void missingAvailable;
    // @ts-expect-error CREDIT_FREE_INSUFFICIENT에는 available이 필요합니다.
    const missingFreeAvailable: CreditFreeInsufficientErrorDetails = {};
    void missingFreeAvailable;
    // @ts-expect-error scope는 명세에 정의된 값만 허용합니다.
    const invalidLimitScope: CreditLimitExceededErrorDetails = { scope: 'shop' };
    void invalidLimitScope;
    // @ts-expect-error limit는 명세에 정의된 값만 허용합니다.
    const invalidPhoneLimit: PayriErrorDetailsByCode['PHONE_VERIFICATION_RATE_LIMITED'] = { limit: 'phone_1h', retryAfter: 60 };
    void invalidPhoneLimit;
    // @ts-expect-error id는 필수입니다.
    const missingPhoneSendFailedId: PayriErrorDetailsByCode['PHONE_VERIFICATION_SEND_FAILED'] = {};
    void missingPhoneSendFailedId;
    // @ts-expect-error attemptsLeft는 필수입니다.
    const missingAttemptsLeft: PayriErrorDetailsByCode['PHONE_VERIFICATION_CODE_INVALID'] = {};
    void missingAttemptsLeft;
    void phoneDailyRateLimited;
    // @ts-expect-error customerId는 문자열이어야 합니다.
    const invalidCustomerId: PayriErrorDetailsByCode['CUSTOMER_REF_TAKEN'] = { customerId: 123 };
    void invalidCustomerId;

    expect(detailsByCodeKeys).toEqual(expectedDetailsCodes);
    expect(Object.keys(detailsByCode).sort()).toEqual([...expectedDetailsCodes, 'VALIDATION_FAILED', 'API_KEY_SCOPE_MISSING'].sort());
  });

  it('exposes the add-on contract on entitlements, products, and subscriptions', async () => {
    const addonSummary = {
      entitlementId: 'ent_addon_123',
      subscriptionId: 'sub_addon_123',
      productId: 'prod_addon',
      planId: 'plan_addon',
      quantity: 2,
      status: 'active',
      access: { seats: 2 },
    } satisfies EntitlementAddonSummary;
    const addonStatuses: EntitlementAddonSummary['status'][] = ['active', 'past_due', 'expired', 'revoked'];
    const entitlementFields = {
      quantity: 1,
      parentSubscriptionId: null,
      addons: [addonSummary],
    } satisfies Pick<Entitlement, 'quantity' | 'parentSubscriptionId' | 'addons'>;
    const productAddon = {
      parentProductId: 'prod_parent',
      maxQuantity: 10,
      unitLabel: '명',
    } satisfies ProductAddon;
    const productFields = { addon: productAddon } satisfies Pick<Product, 'addon'>;
    const subscriptionFields = {
      quantity: 1,
      parentSubscriptionId: 'sub_parent',
    } satisfies Pick<Subscription, 'quantity' | 'parentSubscriptionId'>;
    const scheduledChange = {
      type: 'quantity_change',
      effectiveAt: '2026-11-01T00:00:00.000Z',
      billingInterval: null,
      planId: null,
      quantity: 3,
    } satisfies ScheduledSubscriptionChange;
    const change = {
      kind: 'quantity_changed',
      quantity: 3,
    } satisfies Pick<SubscriptionChange, 'kind' | 'quantity'>;
    const historyEntry = {
      type: 'quantity_change_scheduled',
      quantity: 3,
    } satisfies Pick<SubscriptionHistoryEntry, 'type' | 'quantity'>;
    const webhookChange = {
      kind: 'quantity_change_scheduled',
      quantity: 3,
    } satisfies Pick<SubscriptionUpdatedData['change'], 'kind' | 'quantity'>;
    const subscriptionUpdateKind: SubscriptionUpdateKind = 'quantity_changed';
    const subscriptionChangeKind: SubscriptionChangeKind = 'quantity_change_scheduled';
    const listParams = { parentSubscriptionId: 'sub_parent' } satisfies SubscriptionListParams;
    const addonCheckoutErrorCodes: PayriKnownErrorCode[] = [
      'ADDON_REQUIRES_SUBSCRIPTION',
      'ADDON_NOT_AVAILABLE',
      'ADDON_ALREADY_ATTACHED',
      'ADDON_INTERVAL_UNSUPPORTED',
      'ADDON_QUANTITY_INVALID',
    ];
    const calls: CapturedRequest[] = [];

    await createPayri('https://api.example.com', calls).subscriptions.list(listParams);

    expect(entitlementFields.addons).toEqual([addonSummary]);
    expect(addonStatuses).toEqual(['active', 'past_due', 'expired', 'revoked']);
    expect(productFields.addon).toEqual(productAddon);
    expect(subscriptionFields).toEqual({ quantity: 1, parentSubscriptionId: 'sub_parent' });
    expect(scheduledChange).toMatchObject({ type: 'quantity_change', quantity: 3 });
    expect(change).toEqual({ kind: 'quantity_changed', quantity: 3 });
    expect(historyEntry).toEqual({ type: 'quantity_change_scheduled', quantity: 3 });
    expect(webhookChange).toEqual({ kind: 'quantity_change_scheduled', quantity: 3 });
    expect([subscriptionUpdateKind, subscriptionChangeKind, listParams.parentSubscriptionId]).toEqual([
      'quantity_changed', 'quantity_change_scheduled', 'sub_parent',
    ]);
    expect(addonCheckoutErrorCodes).toEqual([
      'ADDON_REQUIRES_SUBSCRIPTION',
      'ADDON_NOT_AVAILABLE',
      'ADDON_ALREADY_ATTACHED',
      'ADDON_INTERVAL_UNSUPPORTED',
      'ADDON_QUANTITY_INVALID',
    ]);
    expect(new URL(calls[0]!.url).searchParams.get('parentSubscriptionId')).toBe('sub_parent');
  });

  it('starts a trial subscription with the generated request and idempotency key', async () => {
    const trial: ProductTrial = { days: 7, requirement: 'none', credits: 0 };
    const productTrialFields = {
      trial,
      creditWalletProductId: 'prod_credits_123',
    } satisfies Pick<Product, 'trial' | 'creditWalletProductId'>;
    const monthlyCredits = { monthlyCredits: 500 } satisfies Pick<PricingPlan, 'monthlyCredits'>;
    const params = {
      productId: 'prod_membership_123',
      planId: 'plan_basic',
      interval: 'monthly',
      customerRef: 'user_123',
      customer: { email: 'buyer@example.com', name: '홍길동' },
      metadata: { campaign: 'fall' },
    } satisfies StartTrialParams;
    // @ts-expect-error 체험 시작 metadata 값은 문자열이어야 합니다.
    const invalidTrialMetadata = { ...params, metadata: { campaign: 1 } } satisfies StartTrialParams;
    const customerIdParams = {
      productId: 'prod_membership_123',
      customerId: 'cus_123',
      customer: { email: 'buyer@example.com' },
    } satisfies StartTrialParams;
    // @ts-expect-error 체험 시작에는 customerId 또는 customerRef가 필요합니다.
    const missingCustomerSelector: StartTrialParams = {
      productId: 'prod_membership_123',
      customer: { email: 'buyer@example.com' },
    };
    // @ts-expect-error customerId와 customerRef는 함께 지정할 수 없습니다.
    const conflictingCustomerSelectors: StartTrialParams = {
      productId: 'prod_membership_123',
      customerId: 'cus_123',
      customerRef: 'user_123',
      customer: { email: 'buyer@example.com' },
    };
    const errorCodes: PayriKnownErrorCode[] = [
      'NO_PLAN',
      'PASS_CONTINUE_WINDOW_CLOSED',
      'PASS_NOT_CONTINUABLE',
      'PROVIDER_NO_RECURRING',
      'TRIAL_ALREADY_USED',
      'TRIAL_DAYS_REQUIRED',
      'TRIAL_VERIFICATION_INVALID',
    ];
    const calls: CapturedRequest[] = [];
    const payri = createPayri('https://api.example.com', calls);
    await payri.subscriptions.startTrial(params, { idempotencyKey: 'trial-user-123' });

    expect(customerIdParams.customerId).toBe('cus_123');
    expect([productTrialFields, monthlyCredits, errorCodes.length]).toEqual([
      { trial, creditWalletProductId: 'prod_credits_123' },
      { monthlyCredits: 500 },
      7,
    ]);
    expect(calls[0]?.url).toBe('https://api.example.com/v1/subscriptions/trials');
    expect(calls[0]?.method).toBe('POST');
    expect(calls[0]?.body).toEqual(params);
    expect(calls[0]?.headers.get('Idempotency-Key')).toBe('trial-user-123');
    void [missingCustomerSelector, conflictingCustomerSelectors, invalidTrialMetadata];
  });

  it('exposes the product option contract on products, checkout, orders, and entitlements', async () => {
    const optionAxis = {
      name: '용량',
      values: ['20GB', '50GB'],
    } satisfies ProductOptionAxis;
    const optionPlan = {
      access: { downloads: 10 },
      amount: 12000,
      attributes: ['20GB'],
      currency: 'KRW',
      credits: null,
      features: null,
      id: 'option_20gb',
      monthlyAmount: null,
      monthlyCredits: null,
      name: '20GB',
      soldOut: false,
      stockLimit: 100,
      tagline: null,
      tier: 1,
      yearlyAmount: null,
    } satisfies PricingPlan;
    const optionPricing = {
      amount: null,
      optionAxes: [optionAxis],
    } satisfies Pick<Pricing, 'amount' | 'optionAxes'>;
    const subscriptionPlan = {
      access: null,
      amount: null,
      attributes: null,
      currency: 'KRW',
      credits: null,
      features: null,
      id: 'plan_yearly',
      monthlyAmount: null,
      monthlyCredits: 100,
      name: '연간',
      soldOut: null,
      stockLimit: null,
      tagline: null,
      tier: 1,
      yearlyAmount: 99000,
    } satisfies PricingPlan;
    const orderFields = {
      planId: 'option_20gb',
      planName: '20GB',
      billingInterval: null,
    } satisfies Pick<Order, 'planId' | 'planName' | 'billingInterval'>;
    const entitlementFields = {
      planId: 'option_20gb',
    } satisfies Pick<Entitlement, 'planId'>;
    const calls: CapturedRequest[] = [];
    // @ts-expect-error 주기만 지정할 수는 없습니다.
    const intervalOnly = { productId: 'prod_options_123', interval: 'monthly' } satisfies CreateCheckoutSessionParams;
    const addonCheckout = {
      productId: 'prod_addon_123',
      subscriptionId: 'sub_123',
      quantity: 2,
    } satisfies CreateCheckoutSessionParams;
    // @ts-expect-error 추가 상품 체크아웃에는 요금제를 지정할 수 없습니다.
    const addonWithPlan = { productId: 'prod_addon_123', subscriptionId: 'sub_123', planId: 'plan_basic' } satisfies CreateCheckoutSessionParams;
    // @ts-expect-error 추가 상품 체크아웃에는 쿠폰을 지정할 수 없습니다.
    const addonWithCoupon = { productId: 'prod_addon_123', subscriptionId: 'sub_123', couponCode: 'SUMMER20' } satisfies CreateCheckoutSessionParams;
    // @ts-expect-error 추가 상품 체크아웃에는 고객 참조를 지정할 수 없습니다.
    const addonWithCustomerRef = { productId: 'prod_addon_123', subscriptionId: 'sub_123', customerRef: 'user_123' } satisfies CreateCheckoutSessionParams;
    // @ts-expect-error quantity는 subscriptionId와 함께 지정해야 합니다.
    const quantityWithoutSubscription = { productId: 'prod_addon_123', quantity: 2 } satisfies CreateCheckoutSessionParams;
    void intervalOnly;
    void [addonCheckout, addonWithPlan, addonWithCoupon, addonWithCustomerRef, quantityWithoutSubscription];

    await createPayri('https://api.example.com', calls).checkout.sessions.create({
      productId: 'prod_options_123',
      planId: 'option_20gb',
    });
    await createPayri('https://api.example.com', calls).checkout.sessions.create({
      productId: 'prod_addon_123',
      subscriptionId: 'sub_123',
      quantity: 2,
    });

    expect(optionPlan).toMatchObject({ id: 'option_20gb', amount: 12000, attributes: ['20GB'] });
    expect(optionPricing).toEqual({ amount: null, optionAxes: [optionAxis] });
    expect(subscriptionPlan.monthlyAmount).toBeNull();
    expect(orderFields).toEqual({ planId: 'option_20gb', planName: '20GB', billingInterval: null });
    expect(entitlementFields).toEqual({ planId: 'option_20gb' });
    expect(calls[0]?.body).toEqual({ productId: 'prod_options_123', planId: 'option_20gb' });
    expect(calls[1]?.body).toEqual({ productId: 'prod_addon_123', subscriptionId: 'sub_123', quantity: 2 });
  });

  it('exposes the subscription usage period contract on entitlements, subscriptions, cancel previews, and webhooks', () => {
    const usagePeriod = {
      start: '2026-11-01T00:00:00.000Z',
      end: '2026-12-01T00:00:00.000Z',
      recordedAt: null,
    } satisfies UsagePeriod;
    const recordedPeriod = { ...usagePeriod, recordedAt: '2026-11-06T02:30:00.000Z' } satisfies UsagePeriod;
    const entitlementFields = { usagePeriod: recordedPeriod } satisfies Pick<Entitlement, 'usagePeriod'>;
    const endedSubscriptionFields = { usagePeriod: null } satisfies Pick<Subscription, 'usagePeriod'>;
    const cancelPreviewFields = { usagePeriod } satisfies Pick<SubscriptionCancelPreview, 'usagePeriod'>;
    const entitlementWebhookFields = { usagePeriod: recordedPeriod } satisfies Pick<EntitlementUpdatedData, 'usagePeriod'>;
    const subscriptionWebhookFields = { usagePeriod } satisfies Pick<SubscriptionUpdatedData, 'usagePeriod'>;
    const passWillEndHandler = (event: SubscriptionPassWillEndEvent): string => event.data.id;
    const previewReason: ImmediateSubscriptionCancelPreview['reason'] = 'usage_recorded';
    const refundTerms = { noRefundForUsedMonths: true } satisfies Pick<SubscriptionRefundTerms, 'noRefundForUsedMonths'>;
    const productRefundTerms = { noRefundForUsedMonths: false } satisfies Pick<ProductSubscriptionRefundTerms, 'noRefundForUsedMonths'>;
    // @ts-expect-error 이용 달의 start·end·recordedAt은 모두 필수입니다.
    const missingEnd: UsagePeriod = { start: '2026-11-01T00:00:00.000Z', recordedAt: null };
    void missingEnd;

    expect(entitlementFields.usagePeriod).toEqual({
      start: '2026-11-01T00:00:00.000Z',
      end: '2026-12-01T00:00:00.000Z',
      recordedAt: '2026-11-06T02:30:00.000Z',
    });
    expect(endedSubscriptionFields.usagePeriod).toBeNull();
    expect(cancelPreviewFields.usagePeriod.recordedAt).toBeNull();
    expect(entitlementWebhookFields.usagePeriod.recordedAt).toBe('2026-11-06T02:30:00.000Z');
    expect(subscriptionWebhookFields.usagePeriod.end).toBe('2026-12-01T00:00:00.000Z');
    expect(passWillEndHandler).toBeTypeOf('function');
    expect(previewReason).toBe('usage_recorded');
    expect([refundTerms.noRefundForUsedMonths, productRefundTerms.noRefundForUsedMonths]).toEqual([true, false]);
  });

  it('accepts OpenAPI ApiError detail examples', () => {
    const validationDetails = {
      fields: [{ field: 'productId', message: '필수 값이에요.' }],
    } satisfies ValidationErrorDetails;
    const scopeMissingDetails = {
      required: ['entitlements:write'],
    } satisfies ScopeMissingErrorDetails;
    const additionalDetails: ApiErrorDetails = { traceId: 'trace_123' };
    const warningCode: RefundRequestWarningCode = 'POLICY_DECISION';
    const blockedReasonCode: SubscriptionCancelBlockedReason['code'] = 'ALREADY_ENDED';
    const checkoutParams = {
      productId: 'prod_123',
      customerRef: 'user_123',
      trialDays: 14,
    } satisfies CreateCheckoutSessionParams;
    const checkoutSubscriptionId: CheckoutSession['subscriptionId'] = 'sub_123';
    const nullableCheckoutSubscriptionId: CheckoutSession['subscriptionId'] = null;
    const checkoutQuantity: CheckoutSession['quantity'] = 2;
    const nullableCheckoutQuantity: CheckoutSession['quantity'] = null;
    const continuesSubscriptionId: CheckoutSession['continuesSubscriptionId'] = 'sub_123';
    const nullableContinuesSubscriptionId: CheckoutSession['continuesSubscriptionId'] = null;
    const couponCheckout = { productId: 'prod_123', couponCode: 'SUMMER20' } satisfies CreateCheckoutSessionParams;
    const trialDaysCheckout = { productId: 'prod_123', trialDays: 14 } satisfies CreateCheckoutSessionParams;
    // @ts-expect-error trialDays와 couponCode는 함께 지정할 수 없습니다.
    const checkoutWithTrialAndCoupon = { productId: 'prod_123', trialDays: 14, couponCode: 'SUMMER20' } satisfies CreateCheckoutSessionParams;
    void [couponCheckout, trialDaysCheckout, checkoutWithTrialAndCoupon,
      checkoutSubscriptionId, nullableCheckoutSubscriptionId, checkoutQuantity, nullableCheckoutQuantity];
    void [continuesSubscriptionId, nullableContinuesSubscriptionId];
    const refundSettledCode: OrderRefundPreviewErrorCode = 'REFUND_SETTLED';
    // @ts-expect-error 환불 미리보기 오류 코드는 명세에 정의된 값만 허용합니다.
    const invalidRefundPreviewErrorCode: OrderRefundPreviewErrorCode = 'UNKNOWN_REFUND_ERROR';
    void [refundSettledCode, invalidRefundPreviewErrorCode];
    const optionalPlanId = undefined as string | undefined;
    const optionalCustomerRef = undefined as string | undefined;
    const optionalCustomerId = undefined as string | undefined;
    const optionalService = undefined as string | undefined;
    const optionalInterval = undefined as import('../src/index.js').BillingInterval | undefined;
    const checkoutWithUndefinedPlan = {
      productId: 'prod_123',
      planId: optionalPlanId,
      interval: optionalInterval,
    } satisfies CreateCheckoutSessionParams;
    const checkoutWithUndefinedCustomerRef = {
      productId: 'prod_123',
      customerRef: optionalCustomerRef,
      service: optionalService,
    } satisfies CreateCheckoutSessionParams;
    const checkoutWithUndefinedCustomerId = {
      productId: 'prod_123',
      customerId: optionalCustomerId,
    } satisfies CreateCheckoutSessionParams;
    // @ts-expect-error service는 customerRef와 함께만 지정할 수 있습니다.
    const checkoutWithServiceOnly = { productId: 'prod_123', service: 'course' } satisfies CreateCheckoutSessionParams;
    void [checkoutWithUndefinedPlan, checkoutWithUndefinedCustomerRef, checkoutWithUndefinedCustomerId, checkoutWithServiceOnly];
    const passSource: SubscriptionPassSource = 'coupon';
    const trialPassSource: SubscriptionPassSource = 'trial';
    // @ts-expect-error 구독 1회권 출처는 coupon 또는 trial입니다.
    const invalidPassSource: SubscriptionPassSource = null;
    void invalidPassSource;
    const endReason: SubscriptionEndReason = 'pass_expired';
    const changeKind: SubscriptionChangeKind = 'pass_continued';
    const entitlementScope: ApiKeyScope = 'entitlements:read';
    const entitlementWriteScope: ApiKeyScope = 'entitlements:write';
    const deliverySource: EntitlementDeliverySource = 'seller_api';
    const refundAfterDelivery: ProductRefundAfterDelivery = 'approval';
    const trialOnlyCode: PayriKnownErrorCode = 'TRIAL_SUBSCRIPTION_ONLY';
    const entitlementNotFoundCode: PayriKnownErrorCode = 'ENTITLEMENT_NOT_FOUND';
    const subscriptionActiveCode: PayriKnownErrorCode = 'SUBSCRIPTION_ALREADY_ACTIVE';
    const deliveryAutoTrackedCode: PayriKnownErrorCode = 'DELIVERY_AUTO_TRACKED';
    const deliveryNotAllowedCode: PayriKnownErrorCode = 'DELIVERY_NOT_ALLOWED';

    // @ts-expect-error 기존 전달 정책 오류 코드는 현재 명세에 없습니다.
    const removedDeliveryErrorCode: PayriKnownErrorCode = 'SERVICE_BEFORE_DELIVERY_NOT_ALLOWED';
    void removedDeliveryErrorCode;

    // @ts-expect-error 서버 라이선스 상태에는 pending이 없습니다.
    const removedLicenseStatus: LicenseStatus = 'pending';
    void removedLicenseStatus;

    // @ts-expect-error 경고 코드는 명세 enum에 정의된 값만 사용할 수 있습니다.
    const invalidWarningCode: RefundRequestWarningCode = 'UNKNOWN_WARNING';
    void invalidWarningCode;
    // @ts-expect-error 차단 코드는 명세 enum에 정의된 값만 사용할 수 있습니다.
    const invalidBlockedReasonCode: SubscriptionCancelBlockedReason['code'] = 'UNKNOWN_BLOCK';
    void invalidBlockedReasonCode;

    expect(validationDetails.fields[0]).toEqual({ field: 'productId', message: '필수 값이에요.' });
    expect(scopeMissingDetails.required).toEqual(['entitlements:write']);
    expect(additionalDetails).toEqual({ traceId: 'trace_123' });
    expect(warningCode).toBe('POLICY_DECISION');
    expect(blockedReasonCode).toBe('ALREADY_ENDED');
    expect(checkoutParams).toMatchObject({ customerRef: 'user_123', trialDays: 14 });
    expect([passSource, trialPassSource]).toEqual(['coupon', 'trial']);
    expect(endReason).toBe('pass_expired');
    expect(changeKind).toBe('pass_continued');
    expect(entitlementScope).toBe('entitlements:read');
    expect(entitlementWriteScope).toBe('entitlements:write');
    expect(deliverySource).toBe('seller_api');
    expect(refundAfterDelivery).toBe('approval');
    expect([trialOnlyCode, entitlementNotFoundCode, subscriptionActiveCode, deliveryAutoTrackedCode, deliveryNotAllowedCode]).toEqual([
      'TRIAL_SUBSCRIPTION_ONLY', 'ENTITLEMENT_NOT_FOUND', 'SUBSCRIPTION_ALREADY_ACTIVE',
      'DELIVERY_AUTO_TRACKED', 'DELIVERY_NOT_ALLOWED',
    ]);
  });

  it('exposes the credit contract on products, orders, refund requests, and credits', async () => {
    const deliverableType: DeliverableType = 'credit';
    const subscriptionGrantReason: CreditGrantReason = 'subscription';
    const pricingCredits = { credits: 100 } satisfies Pick<Pricing, 'credits'>;
    const planCredits = { credits: 100 } satisfies Pick<PricingPlan, 'credits'>;
    const orderCredits = { creditQuantity: 100 } satisfies Pick<Order, 'creditQuantity'>;
    const refundKind: RefundRequestKind = 'credit_dispute';
    const refundCredit: RefundRequestCreditBreakdown = {
      lotId: 'crl_123',
      usageIds: ['cru_123'],
      credits: 5,
      disposition: null,
      debits: [{ debitId: 'crd_123', reference: 'generation_123', credits: 5 } satisfies RefundRequestCreditBreakdownDebit],
    };
    const disposition: RefundRequestCreditBreakdown['disposition'] = 'restore';
    const ledgerType: CreditLedgerEntryType = 'dispute_restore';
    const debitMetadata: CreditDebit['metadata'] = { taskId: 'task_123' };
    const checkoutMetadata: CheckoutSession['metadata'] = { campaign: 'fall' };
    const orderMetadata: Order['metadata'] = { campaign: 'fall' };
    const debitParams: CreateCreditDebitParams = {
      productId: 'prod_123',
      customerRef: 'user_123',
      credits: 10,
      metadata: { taskId: 'task_123' },
    };
    const creditReadScope: ApiKeyScope = 'credits:read';
    const creditWriteScope: ApiKeyScope = 'credits:write';
    const insufficientCode: PayriKnownErrorCode = 'CREDIT_INSUFFICIENT';
    const duplicateReferenceCode: PayriKnownErrorCode = 'CREDIT_DEBIT_DUPLICATE_REFERENCE';
    const disputeAmountFixedCode: PayriKnownErrorCode = 'CREDIT_DISPUTE_AMOUNT_FIXED';
    const disputeNotAllowedCode: PayriKnownErrorCode = 'CREDIT_DISPUTE_NOT_ALLOWED';
    const customerRefRequiredCode: PayriKnownErrorCode = 'CREDIT_CUSTOMER_REF_REQUIRED';
    // @ts-expect-error 현재 명세의 오류 카탈로그에 없는 코드입니다.
    const removedRefundRouteCode: PayriKnownErrorCode = 'CREDIT_REFUND_ROUTE_REQUIRED';
    void removedRefundRouteCode;
    // @ts-expect-error 크레딧 차감 메타데이터 값은 문자열이어야 합니다.
    const invalidDebitParams: CreateCreditDebitParams = { ...debitParams, metadata: { taskId: 123 } };
    void invalidDebitParams;
    // @ts-expect-error 주문 metadata 값은 문자열이어야 합니다.
    const invalidOrderMetadata: Order['metadata'] = { campaign: 1 };
    void invalidOrderMetadata;

    const calls: CapturedRequest[] = [];
    const payri = createPayri('https://api.example.com', calls);
    await payri.credits.grants.create({
      productId: 'prod_123',
      customerRef: 'user_123',
      credits: 10,
      expiresAt: new Date('2027-11-11T00:00:00.000Z'),
      reason: 'promotion',
    });
    await payri.credits.debits.cancel('crd_123');

    expect([deliverableType, subscriptionGrantReason, refundKind, disposition, ledgerType]).toEqual([
      'credit', 'subscription', 'credit_dispute', 'restore', 'dispute_restore',
    ]);
    expect([pricingCredits.credits, planCredits.credits, orderCredits.creditQuantity]).toEqual([100, 100, 100]);
    expect(refundCredit).toEqual({ lotId: 'crl_123', usageIds: ['cru_123'], credits: 5, disposition: null, debits: [{ debitId: 'crd_123', reference: 'generation_123', credits: 5 }] });
    expect(debitMetadata).toEqual({ taskId: 'task_123' });
    expect([creditReadScope, creditWriteScope, insufficientCode, duplicateReferenceCode,
      disputeAmountFixedCode, disputeNotAllowedCode, customerRefRequiredCode, checkoutMetadata, orderMetadata]).toEqual([
      'credits:read', 'credits:write', 'CREDIT_INSUFFICIENT', 'CREDIT_DEBIT_DUPLICATE_REFERENCE',
      'CREDIT_DISPUTE_AMOUNT_FIXED', 'CREDIT_DISPUTE_NOT_ALLOWED', 'CREDIT_CUSTOMER_REF_REQUIRED',
      { campaign: 'fall' }, { campaign: 'fall' },
    ]);
    expect(calls[0]?.body?.expiresAt).toBe('2027-11-11T00:00:00.000Z');
    expect(calls[1]?.body).toEqual({});
    expect(calls[1]?.headers.get('Idempotency-Key')).toMatch(/^[0-9a-f-]{36}$/i);
  });

  it('exposes the shop customer contract on customers, checkout, orders, subscriptions, entitlements, products, and credits', async () => {
    const customer: Customer = {
      createdAt: '2026-11-11T00:00:00.000Z',
      customerRef: null,
      email: 'buyer@example.com',
      emailVerified: false,
      id: 'cus_123',
      memo: null,
      mode: 'test',
      name: '홍길동',
      phone: null,
      service: null,
      updatedAt: '2026-11-11T00:00:00.000Z',
    };
    const customerMode: CustomerMode = 'test';
    const createCustomerParams: CreateCustomerParams = { customerRef: 'user_123', email: 'buyer@example.com', service: 'course' };
    const updateCustomerParams: UpdateCustomerParams = { email: null };
    const customerListParams: CustomerListParams = { customerRef: 'user_123', service: 'course', page: 1, limit: 20 };
    const customerListResponse: CustomerListResponse = { data: [customer], total: 1, page: 1, limit: 20 };
    const customerSelector: CustomerSelector = { customerRef: 'user_123', service: 'course' };
    const customerLink: CustomerLink = 'assigned';
    const orderCustomerLink: Order['customerLink'] = 'assigned';
    const subscriptionCustomerLink: Subscription['customerLink'] = 'verified_email';
    const entitlementCustomerLink: Entitlement['customerLink'] = 'email';
    const checkoutCustomerId: CheckoutSession['customerId'] = 'cus_123';
    const optionalSubscriptionId = undefined as string | undefined;
    const portalWithOptionalSubscriptionId = {
      subscriptionId: optionalSubscriptionId,
      buyerEmail: 'a@example.com',
    } satisfies CreatePortalSessionParams;
    const portalFlow: PortalSessionFlow = 'continue';
    const portalWithFlow = {
      subscriptionId: 'sub_123',
      flow: portalFlow,
      returnUrl: 'https://shop.example.com/account',
    } satisfies CreatePortalSessionParams;
    // @ts-expect-error 구독 ID 또는 구매자 이메일이 필요합니다.
    const portalWithoutSelector: CreatePortalSessionParams = { returnUrl: 'https://shop.example.com/account' };
    // @ts-expect-error flow를 지정하면 subscriptionId가 필요합니다.
    const portalFlowWithoutSubscription: CreatePortalSessionParams = { buyerEmail: 'a@example.com', flow: 'continue' };
    void [portalWithOptionalSubscriptionId, portalWithFlow, portalWithoutSelector, portalFlowWithoutSubscription];
    const productCustomerService: Product['linkCustomerService'] = 'course';
    const nullableDebitCustomerRef: CreditDebit['customerRef'] = null;
    const customersReadScope: ApiKeyScope = 'customers:read';
    const customersWriteScope: ApiKeyScope = 'customers:write';
    const customerErrors: PayriKnownErrorCode[] = [
      'CUSTOMER_EMAIL_TAKEN',
      'CUSTOMER_ID_AND_REF_CONFLICT',
      'CUSTOMER_NOT_FOUND',
      'CUSTOMER_PHONE_TAKEN',
      'CUSTOMER_REF_IMMUTABLE',
      'CUSTOMER_REF_TAKEN',
      'CUSTOMER_SERVICE_REQUIRES_REF',
    ];
    const creditDebitById: CreateCreditDebitParams = { productId: 'prod_123', customerId: 'cus_123', credits: 1 };
    const creditDebitByRef: CreateCreditDebitParams = { productId: 'prod_123', customerRef: 'user_123', service: 'course', credits: 1 };

    // @ts-expect-error 고객 ID와 외부 ID는 함께 지정할 수 없습니다.
    const creditDebitWithBothIds: CreateCreditDebitParams = { productId: 'prod_123', customerId: 'cus_123', customerRef: 'user_123', credits: 1 };
    void creditDebitWithBothIds;
    // @ts-expect-error 크레딧 요청에는 고객 식별자가 필요합니다.
    const creditDebitWithoutCustomer: CreateCreditDebitParams = { productId: 'prod_123', credits: 1 };
    void creditDebitWithoutCustomer;
    // @ts-expect-error service는 customerRef와 함께만 지정할 수 있습니다.
    const creditDebitIdWithService: CreateCreditDebitParams = { productId: 'prod_123', customerId: 'cus_123', service: 'course', credits: 1 };
    void creditDebitIdWithService;
    // @ts-expect-error 체크아웃에는 customerId와 customerRef를 함께 지정할 수 없습니다.
    const checkoutWithBothCustomerIds: CreateCheckoutSessionParams = { productId: 'prod_123', customerId: 'cus_123', customerRef: 'user_123' };
    void checkoutWithBothCustomerIds;

    const calls: CapturedRequest[] = [];
    const payri = createPayri('https://api.example.com', calls);
    await payri.customers.update('cus_123', { email: null });
    await payri.credits.balance.retrieve({ productId: 'prod_123', customerId: 'cus_123' });

    expect([customerMode, customerSelector, customerLink, orderCustomerLink, subscriptionCustomerLink, entitlementCustomerLink]).toEqual([
      'test', { customerRef: 'user_123', service: 'course' }, 'assigned', 'assigned', 'verified_email', 'email',
    ]);
    expect([createCustomerParams, updateCustomerParams, customerListParams, customerListResponse.data[0]?.id]).toEqual([
      { customerRef: 'user_123', email: 'buyer@example.com', service: 'course' },
      { email: null },
      { customerRef: 'user_123', service: 'course', page: 1, limit: 20 },
      'cus_123',
    ]);
    expect([checkoutCustomerId, productCustomerService, nullableDebitCustomerRef, customersReadScope, customersWriteScope, customerErrors]).toEqual([
      'cus_123', 'course', null, 'customers:read', 'customers:write', [
        'CUSTOMER_EMAIL_TAKEN', 'CUSTOMER_ID_AND_REF_CONFLICT', 'CUSTOMER_NOT_FOUND', 'CUSTOMER_PHONE_TAKEN',
        'CUSTOMER_REF_IMMUTABLE', 'CUSTOMER_REF_TAKEN', 'CUSTOMER_SERVICE_REQUIRES_REF',
      ],
    ]);
    expect([creditDebitById.customerId, creditDebitByRef.customerRef]).toEqual(['cus_123', 'user_123']);
    expect(calls[0]?.method).toBe('PATCH');
    expect(new URL(calls[0]!.url).pathname).toBe('/v1/customers/cus_123');
    expect(calls[0]?.body).toEqual({ email: null });
    expect(calls[0]?.headers.get('Idempotency-Key')).toBeNull();
    expect(new URL(calls[1]!.url).searchParams.get('customerId')).toBe('cus_123');
  });
});

