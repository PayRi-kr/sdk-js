import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { typecheckVirtualFiles } from './helpers/typecheck.js';

const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
const allowedPayriEnvironmentVariables = new Set([
  'PAYRI_API_KEY',
  'PAYRI_WEBHOOK_SECRET',
  'PAYRI_WEBHOOK_SECRET_PREVIOUS',
]);

describe('README environment variables', () => {
  it('uses only the documented PAYRI environment variables', () => {
    const usedPayriEnvironmentVariables = new Set(
      [...readme.matchAll(/\bprocess\.env(?:\.([A-Z0-9_]+)|\[['"]([A-Z0-9_]+)['"]\])/g)]
        .map((match) => match[1] ?? match[2])
        .filter((name): name is string => name?.startsWith('PAYRI_') === true),
    );
    const unexpected = [...usedPayriEnvironmentVariables]
      .filter((name) => !allowedPayriEnvironmentVariables.has(name));

    expect(unexpected, `허용되지 않은 PAYRI 환경 변수: ${unexpected.join(', ')}`).toEqual([]);
  });
});

const readmeGlobals = `
import type { Payri, RefundRequest } from '@payri/sdk';

declare global {
  const payri: Payri;
  const APP_URL: string;
  const generation: { id: string; attempt: number };
  const attemptId: string;
  const productId: string;
  const customerRef: string;
  const subscriptionId: string;
  const orderId: string;
  const refundId: string;
  const refundRequestId: string;
  function shouldApprove(request: RefundRequest): boolean;
  const rawBody: string;
  const request: Request;
  const licenseKey: string;
  const deviceName: string;
  const savedActivationId: string;
  function saveActivationId(id: string): Promise<void>;
  interface LoginSession { identityVerificationId?: string | undefined }
}

export {};
`;

describe('README TypeScript examples', () => {
  it('type-checks every ts block and reports README line numbers', () => {
    const examples = [...readme.matchAll(/^```ts\s*\n([\s\S]*?)^```/gm)];
    const files: Record<string, string> = { 'readme-globals.d.ts': readmeGlobals };
    const fenceLines = new Map<string, number>();

    examples.forEach((match, index) => {
      const start = match.index ?? 0;
      const fenceLine = readme.slice(0, start).split('\n').length;
      const fileName = `readme-${index}.ts`;
      files[fileName] = `${match[1] ?? ''}\nexport {};`;
      fenceLines.set(fileName, fenceLine);
    });

    const diagnostics = typecheckVirtualFiles(files);
    const failures = diagnostics.map((diagnostic) => {
      const fenceLine = fenceLines.get(diagnostic.fileName);
      if (fenceLine === undefined) {
        return `${diagnostic.fileName}:${diagnostic.line}:${diagnostic.column} ${diagnostic.message}`;
      }
      return `README ${fenceLine + diagnostic.line}행 (${diagnostic.fileName}): ${diagnostic.message}`;
    });

    expect(examples.length, 'README에 TypeScript 예제가 있어야 합니다.').toBeGreaterThan(0);
    expect(failures).toEqual([]);
  }, 60_000);

  it('allows wrapper variables with undefined under both optional property settings', () => {
    const wrapper = `
import { Payri, PayriLicensing, Webhooks, type BillingInterval, type CreateCheckoutSessionParams } from '@payri/sdk';

const apiKey = 'pyr_test_0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZab';
const productId = 'prod_123';
declare const planId: string | undefined;
declare const interval: BillingInterval | undefined;
declare const customerRef: string | undefined;
declare const customerId: string | undefined;
declare const service: string | undefined;
declare const baseUrl: string | undefined;
declare const timeoutMs: number | undefined;
declare const maxRetries: number | undefined;
declare const idempotencyKey: string | undefined;
declare const query: Record<string, string | undefined> | undefined;
declare const body: unknown | undefined;
declare const headers: Record<string, string> | undefined;
declare const previous: string | undefined;

const planCheckout = { productId, planId, interval } satisfies CreateCheckoutSessionParams;
const refCheckout = { productId, customerRef, service } satisfies CreateCheckoutSessionParams;
const idCheckout = { productId, customerId } satisfies CreateCheckoutSessionParams;
const payri = new Payri({ apiKey, baseUrl, timeoutMs, maxRetries });
payri.checkout.sessions.create(planCheckout);
payri.checkout.sessions.create(refCheckout);
payri.checkout.sessions.create(idCheckout);
payri.orders.refund('ord_123', undefined, { idempotencyKey });
payri.request({ method: 'POST', path: '/v1/example', query, body, headers, idempotencyKey });
new PayriLicensing({ productId, baseUrl, timeoutMs });
void Webhooks.verify({ payload: '{}', headers: {}, secret: ['whsec_dGVzdA==', previous] });
`;

    for (const exactOptionalPropertyTypes of [false, true]) {
      expect(typecheckVirtualFiles({ 'wrapper.ts': `${wrapper}\nexport {};` }, {
        exactOptionalPropertyTypes,
      })).toEqual([]);
    }
  }, 60_000);
});
