import { PayriWebhookError } from './errors.js';
import { base64ToBytes, importSecret, signWebhook, timingSafeEqualBytes } from './internal/webhook-crypto.js';
import type { PayriWebhookEvent } from './types/webhooks.js';

/** 기본 웹훅 타임스탬프 허용 오차입니다. */
export const DEFAULT_WEBHOOK_TOLERANCE_SECONDS = 300;

/** 웹훅 시크릿 문자열(`whsec_` 접두사 허용) 또는 원본 바이트입니다. */
export type WebhookSecret = string | Uint8Array;
/** Node 헤더 객체 또는 Fetch `Headers`입니다. */
export type WebhookHeaders = Record<string, string | string[] | undefined> | Headers;

/** 웹훅 서명 검증 옵션입니다. */
export interface WebhookOptions {
  /** JSON으로 파싱하기 전의 요청 본문(문자열 또는 Uint8Array)입니다. 파싱 뒤 다시 직렬화한 값은 서명이 맞지 않습니다. */
  payload: string | Uint8Array;
  /** `webhook-id`·`webhook-timestamp`·`webhook-signature`가 담긴 요청 헤더입니다. */
  headers: WebhookHeaders;
  /** 웹훅 시크릿이며 교체 중에는 배열로 넘기고 빈 값은 건너뜁니다. */
  secret: WebhookSecret | ReadonlyArray<WebhookSecret | null | undefined>;
  /** 타임스탬프 허용 오차(초)이며 기본값은 300입니다. */
  toleranceInSeconds?: number | undefined;
  /** 현재 시각(Unix 초)을 바꾸는 테스트용 값입니다. */
  nowSeconds?: number | undefined;
}

/** `Webhooks.handle()` 옵션입니다. */
export interface HandleWebhookOptions extends WebhookOptions {
  /** 서명을 확인한 이벤트를 처리하며, 예외를 던지면 `handle()`도 예외를 던집니다. */
  onEvent?: ((event: PayriWebhookEvent) => void | Promise<void>) | undefined;
}

/** `Webhooks.createHandler()` 옵션입니다. */
export interface WebhookHandlerOptions extends Omit<HandleWebhookOptions, 'payload' | 'headers'> {}

/** `Webhooks.handle()`이 돌려주는 HTTP 응답입니다. */
export interface WebhookHandlerResult {
  /** 검증 실패면 400, 처리했으면 200입니다. */
  status: number;
  /** 응답 헤더입니다. */
  headers: Record<string, string>;
  /** JSON 응답 본문입니다. */
  body: string;
}

/** Standard Webhooks 서명 검증과 이벤트 처리를 제공합니다. */
export class Webhooks {
  /** 웹훅 서명을 검증합니다. */
  static async verify(options: WebhookOptions): Promise<void> {
    if (typeof options.payload !== 'string' && !(options.payload instanceof Uint8Array)) {
      throw new PayriWebhookError(
        'INVALID_PAYLOAD',
        '웹훅 payload에는 JSON으로 파싱하기 전의 요청 본문(문자열 또는 Uint8Array)을 전달해야 합니다.',
      );
    }

    const configuredSecrets: ReadonlyArray<unknown> = Array.isArray(options.secret) ? options.secret : [options.secret];
    const secrets: WebhookSecret[] = [];
    for (const secret of configuredSecrets) {
      if (secret === undefined || secret === null) continue;
      if (typeof secret === 'string') {
        if (secret.trim().length > 0) secrets.push(secret);
        continue;
      }
      if (secret instanceof Uint8Array) {
        if (secret.length > 0) secrets.push(secret);
        continue;
      }
      throw new PayriWebhookError('INVALID_SECRET');
    }
    if (secrets.length === 0) {
      throw new PayriWebhookError('INVALID_SECRET', '사용할 수 있는 웹훅 시크릿이 없습니다.');
    }

    const id = findHeader(options.headers, 'webhook-id');
    const timestamp = findHeader(options.headers, 'webhook-timestamp');
    const signature = findHeader(options.headers, 'webhook-signature');
    if (!id || !timestamp || !signature) throw new PayriWebhookError('MISSING_REQUIRED_HEADERS');

    verifyTimestamp(
      timestamp,
      options.toleranceInSeconds ?? DEFAULT_WEBHOOK_TOLERANCE_SECONDS,
      options.nowSeconds ?? Math.floor(Date.now() / 1000),
    );

    const versionedSignatures = signature.trim().split(/\s+/);
    for (const secret of secrets) {
      const key = await importSecret(secret);
      const expected = await signWebhook(key, id, timestamp, options.payload);
      for (const versioned of versionedSignatures) {
        const comma = versioned.indexOf(',');
        if (comma < 0 || versioned.slice(0, comma) !== 'v1') continue;
        let candidate: Uint8Array;
        try {
          candidate = base64ToBytes(versioned.slice(comma + 1));
        } catch {
          continue;
        }
        if (timingSafeEqualBytes(candidate, expected)) return;
      }
    }
    throw new PayriWebhookError('NO_MATCHING_SIGNATURE');
  }

  /** 서명을 검증하고 이벤트 봉투를 반환합니다. */
  static async constructEvent(options: WebhookOptions): Promise<PayriWebhookEvent> {
    await Webhooks.verify(options);
    const payload = toText(options.payload);
    let parsed: unknown;
    try {
      parsed = JSON.parse(payload);
    } catch {
      throw new PayriWebhookError('INVALID_PAYLOAD');
    }
    if (!isValidEnvelope(parsed)) {
      throw new PayriWebhookError('INVALID_PAYLOAD');
    }
    return parsed;
  }

  /** 서명 검증 후 이벤트를 처리하고 HTTP 응답을 반환합니다. */
  static async handle(options: HandleWebhookOptions): Promise<WebhookHandlerResult> {
    let event: PayriWebhookEvent;
    try {
      event = await Webhooks.constructEvent(options);
    } catch (error) {
      if (error instanceof PayriWebhookError) {
        return jsonResult(400, { error: error.reason });
      }
      throw error;
    }

    await options.onEvent?.(event);
    return jsonResult(200, { received: true });
  }

  /** Fetch Request를 검증하고 Fetch Response를 반환하는 핸들러를 만듭니다. */
  static createHandler(options: WebhookHandlerOptions): (request: Request) => Promise<Response> {
    return async (request: Request): Promise<Response> => {
      const result = await Webhooks.handle({
        ...options,
        payload: await request.text(),
        headers: request.headers,
      });
      return new Response(result.body, { status: result.status, headers: result.headers });
    };
  }
}

function verifyTimestamp(timestamp: string, tolerance: number, now: number): void {
  if (!/^\d+$/.test(timestamp)) throw new PayriWebhookError('INVALID_SIGNATURE');
  const value = Number(timestamp);
  if (!Number.isSafeInteger(value)) throw new PayriWebhookError('INVALID_SIGNATURE');
  if (now - value > tolerance) throw new PayriWebhookError('TIMESTAMP_TOO_OLD');
  if (value - now > tolerance) throw new PayriWebhookError('TIMESTAMP_TOO_NEW');
}

function findHeader(headers: WebhookHeaders, name: string): string | undefined {
  if (headers instanceof Headers) return headers.get(name) ?? undefined;
  const target = name.toLowerCase();
  let found: string | undefined;
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() !== target) continue;
    for (const item of Array.isArray(value) ? value : [value]) {
      if (item === undefined) continue;
      if (found !== undefined) return undefined;
      found = item;
    }
  }
  return found;
}

function isValidEnvelope(value: unknown): value is PayriWebhookEvent {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.type !== 'string') return false;
  if (typeof value.createdAt !== 'string' || (value.mode !== 'live' && value.mode !== 'test')) return false;
  return value.data !== undefined;
}

function jsonResult(status: number, body: unknown): WebhookHandlerResult {
  return { status, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toText(payload: string | Uint8Array): string {
  return typeof payload === 'string' ? payload : new TextDecoder('utf-8').decode(payload);
}
