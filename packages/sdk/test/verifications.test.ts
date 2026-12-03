import { describe, expect, it } from 'vitest';
import { Payri, PayriApiError, Webhooks, type CreateIdentityVerificationParams, type FetchLike } from '../src/index.js';

const API_KEY = `pyr_test_${'a'.repeat(38)}`;
const SECRET = 'whsec_dGVzdHNlY3JldA==';
const SIGNED_AT = 1_700_000_000;

interface CapturedRequest {
  url: string;
  method: string;
  headers: Headers;
  body: unknown;
}

function createPayri(calls: CapturedRequest[], responseBody: unknown = {}): Payri {
  const fetch: FetchLike = async (input, init = {}) => {
    const body = typeof init.body === 'string' ? JSON.parse(init.body) as unknown : undefined;
    calls.push({
      url: String(input),
      method: init.method ?? 'GET',
      headers: new Headers(init.headers),
      body,
    });
    return new Response(JSON.stringify(responseBody), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
  return new Payri({ apiKey: API_KEY, baseUrl: 'https://api.example.test', fetch, maxRetries: 0 });
}

function encodeBase64(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

async function signedHeaders(payload: string, id: string): Promise<Headers> {
  const keyBytes = Uint8Array.from(atob(SECRET.replace(/^whsec_/, '')), (char) => char.charCodeAt(0));
  const key = await crypto.subtle.importKey('raw', keyBytes, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const timestamp = String(SIGNED_AT);
  const signature = await crypto.subtle.sign(
    'HMAC',
    key,
    new TextEncoder().encode(`${id}.${timestamp}.${payload}`),
  );
  return new Headers({
    'webhook-id': id,
    'webhook-timestamp': timestamp,
    'webhook-signature': `v1,${encodeBase64(new Uint8Array(signature))}`,
  });
}

describe('verification resources', () => {
  it('sends phone verification requests with their paths, bodies, and idempotency keys', async () => {
    const calls: CapturedRequest[] = [];
    const payri = createPayri(calls);
    const phoneParams = {
      phone: '+14155550123',
      returnUrl: 'https://merchant.example.test/verification-return',
      service: 'course',
    };

    await payri.phoneVerifications.create(phoneParams, { idempotencyKey: 'phone-create-key' });
    await payri.phoneVerifications.check('pv/123', { code: '123456' }, { idempotencyKey: 'phone-check-key' });
    await payri.phoneVerifications.retrieve('pv/123');

    expect(calls.map(({ method, url }) => [method, new URL(url).pathname])).toEqual([
      ['POST', '/v1/phone-verifications'],
      ['POST', '/v1/phone-verifications/pv%2F123/check'],
      ['GET', '/v1/phone-verifications/pv%2F123'],
    ]);
    expect(calls.map(({ body }) => body)).toEqual([
      phoneParams,
      { code: '123456' },
      undefined,
    ]);
    expect(calls.map(({ headers }) => headers.get('Idempotency-Key'))).toEqual([
      'phone-create-key',
      'phone-check-key',
      null,
    ]);
  });

  it('does not retry an invalid phone verification code and preserves its error details', async () => {
    let fetchCalls = 0;
    const fetch: FetchLike = async () => {
      fetchCalls += 1;
      return new Response(JSON.stringify({
        statusCode: 400,
        code: 'PHONE_VERIFICATION_CODE_INVALID',
        message: '인증번호가 맞지 않아요.',
        details: { attemptsLeft: 4 },
      }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    };
    const payri = new Payri({ apiKey: API_KEY, baseUrl: 'https://api.example.test', fetch, maxRetries: 2 });
    const error = await payri.phoneVerifications.check('pv_invalid', { code: '123456' }).catch((value: unknown) => value);

    expect(error).toBeInstanceOf(PayriApiError);
    expect(error).toMatchObject({
      status: 400,
      code: 'PHONE_VERIFICATION_CODE_INVALID',
      details: { attemptsLeft: 4 },
    });
    expect(fetchCalls).toBe(1);
  });

  it('allows omitted identity fields without adding them to the request body', async () => {
    const withoutFields = { returnUrl: 'https://app.example.com/identity' } satisfies CreateIdentityVerificationParams;
    const returnUrl = withoutFields.returnUrl;
    const withFields = { returnUrl, fields: ['isAdult'] } satisfies CreateIdentityVerificationParams;
    // @ts-expect-error returnUrl은 필수입니다.
    const withoutReturnUrl = { fields: ['isAdult'] } satisfies CreateIdentityVerificationParams;
    void [withoutFields, withFields, withoutReturnUrl];

    const calls: CapturedRequest[] = [];
    const payri = createPayri(calls);

    await payri.identityVerifications.create({ returnUrl });

    expect(calls[0]?.body).toEqual({ returnUrl });
    expect(calls[0]?.body).not.toHaveProperty('fields');
  });

  it('returns the overseas Firebase verification URL and channel', async () => {
    const response = {
      id: 'pv_overseas',
      phone: '+14155550123',
      service: 'course',
      channel: 'firebase',
      country: 'US',
      status: 'pending',
      attemptsLeft: 5,
      expiresAt: '2026-11-09T00:03:00.000Z',
      verifiedAt: null,
      failedReason: null,
      createdAt: '2026-11-09T00:00:00.000Z',
      url: 'https://verify.example.test/phone/token',
    };
    const calls: CapturedRequest[] = [];
    const payri = createPayri(calls, response);
    const params = {
      phone: '+14155550123',
      returnUrl: 'https://merchant.example.test/verification-return',
      service: 'course',
    };

    const verification = await payri.phoneVerifications.create(params, { idempotencyKey: 'phone-overseas-key' });

    expect(verification.channel).toBe('firebase');
    expect(verification.country).toBe('US');
    expect(verification.url).toBe(response.url);
    expect(calls[0]?.body).toEqual(params);
    expect(calls[0]?.headers.get('Idempotency-Key')).toBe('phone-overseas-key');
  });

  it('retrieves typed identity result fields and accepts a null result while pending', async () => {
    const verifiedResponse = {
      id: 'idv_123',
      status: 'verified',
      fields: ['name', 'isAdult'],
      result: { name: '홍길동', isAdult: true },
      subjectId: 'subject_123',
      firstSeen: true,
      service: 'course',
      createdAt: '2026-11-09T00:00:00.000Z',
      failedReason: null,
      verifiedAt: '2026-11-09T00:02:00.000Z',
    };
    const verifiedCalls: CapturedRequest[] = [];
    const verified = await createPayri(verifiedCalls, verifiedResponse).identityVerifications.retrieve('idv/123');

    expect(new URL(verifiedCalls[0]!.url).pathname).toBe('/v1/identity-verifications/idv%2F123');
    expect(verified.result?.name).toBe('홍길동');
    expect(verified.fields).toEqual(['name', 'isAdult']);
    expect(verified.subjectId).toBe('subject_123');
    expect(verified.firstSeen).toBe(true);

    const pendingCalls: CapturedRequest[] = [];
    const pending = await createPayri(pendingCalls, {
      ...verifiedResponse,
      status: 'pending',
      result: null,
      subjectId: null,
      firstSeen: null,
      verifiedAt: null,
    }).identityVerifications.retrieve('idv_456');

    expect(pending.result).toBeNull();
  });

  it.each([
    {
      type: 'verification.completed',
      data: {
        kind: 'phone', mode: 'test', id: 'pv_done', status: 'verified', phone: '+821012345678',
        service: 'course', verifiedAt: '2026-11-09T00:02:00.000Z', failedReason: null,
      },
    },
    {
      type: 'verification.failed',
      data: {
        kind: 'phone', mode: 'test', id: 'pv_failed', status: 'failed', phone: '+821012345678',
        service: 'course', verifiedAt: null, failedReason: 'too_many_attempts',
      },
    },
    {
      type: 'verification.completed',
      data: {
        kind: 'identity', mode: 'test', id: 'iv_done', status: 'verified', service: 'course',
        subjectId: 'subject_123', firstSeen: true, verifiedAt: '2026-11-09T00:02:00.000Z', failedReason: null,
      },
    },
    {
      type: 'verification.failed',
      data: {
        kind: 'identity', mode: 'test', id: 'iv_failed', status: 'failed', service: 'course',
        verifiedAt: null, failedReason: 'underage',
      },
    },
  ])('constructs the $type webhook for $data.kind verification', async ({ type, data }, index) => {
    const id = `evt_verification_${index}`;
    const payload = JSON.stringify({
      id,
      type,
      createdAt: '2026-11-09T00:02:00.000Z',
      mode: 'test',
      data,
    });
    const headers = await signedHeaders(payload, id);
    const event = await Webhooks.constructEvent({ payload, headers, secret: SECRET, nowSeconds: SIGNED_AT });

    expect(event.type).toBe(type);
    expect(event.data).toMatchObject(data);
    if (event.type === 'verification.completed' && event.data.kind === 'identity') {
      expect(event.data.subjectId).toBe('subject_123');
    }
    if (event.type === 'verification.failed' && event.data.failedReason === 'underage') {
      expect(event.data.kind).toBe('identity');
    }
  });
});
