import type { ApiKeyScope } from './types/common.js';
import type { components } from './generated/v1.js';
import type { PayriErrorDetailsByCode as GeneratedPayriErrorDetailsByCode, PayriKnownErrorCode } from './generated/spec-extensions.js';

export type { PayriKnownErrorCode } from './generated/spec-extensions.js';

/** 오류 코드별 details 형태입니다. `code`를 확인한 뒤 `details`를 해당 타입으로 단언해 주세요. */
export interface PayriErrorDetailsByCode extends GeneratedPayriErrorDetailsByCode {
  /** 필드별 검증 문제입니다. */
  VALIDATION_FAILED: ValidationErrorDetails;
  /** 요청에 필요한 API 키 권한입니다. */
  API_KEY_SCOPE_MISSING: ScopeMissingErrorDetails;
}

/** CREDIT_INSUFFICIENT 오류의 details 형태입니다. */
export type CreditInsufficientErrorDetails = PayriErrorDetailsByCode['CREDIT_INSUFFICIENT'];

/** CREDIT_DEBIT_DUPLICATE_REFERENCE 오류의 details 형태입니다. */
export type CreditDebitDuplicateReferenceErrorDetails = PayriErrorDetailsByCode['CREDIT_DEBIT_DUPLICATE_REFERENCE'];

/** CREDIT_LIMIT_EXCEEDED 오류의 details 형태입니다. */
export type CreditLimitExceededErrorDetails = PayriErrorDetailsByCode['CREDIT_LIMIT_EXCEEDED'];

/** CREDIT_REFUND_AMOUNT_MISMATCH 오류의 details 형태입니다. */
export type CreditRefundAmountMismatchErrorDetails = PayriErrorDetailsByCode['CREDIT_REFUND_AMOUNT_MISMATCH'];

/** CREDIT_PRICING_INVALID 오류의 details 형태입니다. */
export type CreditPricingInvalidErrorDetails = PayriErrorDetailsByCode['CREDIT_PRICING_INVALID'];

/** CREDIT_DEBIT_INVALID 오류의 details 형태입니다. */
export type CreditDebitInvalidErrorDetails = PayriErrorDetailsByCode['CREDIT_DEBIT_INVALID'];

/** CREDIT_FREE_INSUFFICIENT 오류의 details 형태입니다. */
export type CreditFreeInsufficientErrorDetails = PayriErrorDetailsByCode['CREDIT_FREE_INSUFFICIENT'];

/** PayRi SDK의 모든 오류 기반 클래스입니다. */
export class PayriError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

/** API 오류 코드입니다. `PayriKnownErrorCode` 밖의 문자열도 올 수 있습니다. */
export type PayriErrorCode = PayriKnownErrorCode | (string & {});

/** API 오류 응답의 세부 정보입니다. */
export type ApiErrorDetails = NonNullable<components['schemas']['ApiError']['details']>;

/** VALIDATION_FAILED 오류의 details 형태입니다. */
export type ValidationErrorDetails = Extract<ApiErrorDetails, { fields: unknown }>;

/** VALIDATION_FAILED details.fields에 포함되는 항목입니다. */
export type ValidationErrorField = ValidationErrorDetails['fields'][number];

/** API_KEY_SCOPE_MISSING details의 필수 API scope 목록입니다. */
export type ScopeMissingErrorDetails = Omit<Extract<ApiErrorDetails, { required: unknown }>, 'required'> & {
  required: ApiKeyScope[];
};

/** HTTP API 오류 응답을 나타냅니다. */
export class PayriApiError extends PayriError {
  /** HTTP 상태 코드입니다. */
  readonly status: number;
  /** 오류 코드이며 응답에 없으면 `UNKNOWN_ERROR`입니다. */
  readonly code: PayriErrorCode;
  /** 오류 세부 정보이며 `code`를 확인한 뒤 `PayriErrorDetailsByCode`의 해당 타입으로 단언해 주세요. 없으면 `null`입니다. */
  readonly details: unknown;
  /** 응답의 `X-Request-Id` 헤더 값이며 문의할 때 이 값을 알려 주세요. 헤더가 없으면 `null`입니다. */
  readonly requestId: string | null;
  /** 오류 응답 본문이며 JSON이 아니면 문자열입니다. */
  readonly body: unknown;

  constructor(
    status: number,
    message: string,
    options: {
      code?: PayriErrorCode;
      details?: unknown;
      requestId?: string | null;
      body?: unknown;
    } = {},
  ) {
    super(message);
    this.status = status;
    this.code = options.code ?? 'UNKNOWN_ERROR';
    this.details = options.details ?? null;
    this.requestId = options.requestId ?? null;
    this.body = options.body ?? null;
  }
}

/** 인증 실패 응답을 나타냅니다. */
export class PayriAuthError extends PayriApiError {}

/** 요청 제한 응답과 재시도 대기 시간을 나타냅니다. */
export class PayriRateLimitError extends PayriApiError {
  /** `Retry-After` 헤더의 초 값이며 없으면 `null`입니다. */
  readonly retryAfterSeconds: number | null;

  constructor(
    status: number,
    message: string,
    options: ConstructorParameters<typeof PayriApiError>[2] & { retryAfterSeconds?: number | null } = {},
  ) {
    super(status, message, options);
    this.retryAfterSeconds = options.retryAfterSeconds ?? null;
  }
}

/** 네트워크 실패 또는 요청 시간 초과를 나타냅니다. */
export class PayriConnectionError extends PayriError {
  /** 원래 발생한 오류입니다. */
  readonly cause?: unknown;

  constructor(message: string, cause?: unknown) {
    super(message);
    this.cause = cause;
  }
}

/** 웹훅 검증 실패 사유입니다. */
export type WebhookVerificationFailureReason =
  | 'MISSING_REQUIRED_HEADERS'
  | 'NO_MATCHING_SIGNATURE'
  | 'INVALID_SIGNATURE'
  | 'TIMESTAMP_TOO_OLD'
  | 'TIMESTAMP_TOO_NEW'
  | 'INVALID_PAYLOAD'
  | 'INVALID_SECRET';

const WEBHOOK_MESSAGES: Record<WebhookVerificationFailureReason, string> = {
  MISSING_REQUIRED_HEADERS: '필수 웹훅 헤더가 누락되었습니다.',
  NO_MATCHING_SIGNATURE: '일치하는 웹훅 서명을 찾을 수 없습니다.',
  INVALID_SIGNATURE: '웹훅 서명이 유효하지 않습니다.',
  TIMESTAMP_TOO_OLD: '웹훅 타임스탬프가 허용 시간을 초과했습니다.',
  TIMESTAMP_TOO_NEW: '웹훅 타임스탬프가 미래 시간으로 설정되어 있습니다.',
  INVALID_PAYLOAD: '웹훅 페이로드를 파싱하지 못했습니다.',
  INVALID_SECRET: '웹훅 시크릿 형식이 올바르지 않습니다.',
};

/** 웹훅 서명 검증 실패 사유를 나타냅니다. */
export class PayriWebhookError extends PayriError {
  /** 검증 실패 사유입니다. */
  readonly reason: WebhookVerificationFailureReason;

  constructor(reason: WebhookVerificationFailureReason, message?: string) {
    super(message ?? WEBHOOK_MESSAGES[reason]);
    this.reason = reason;
  }
}

/** 라이선스 응답 서명 검증 실패 사유입니다. */
export type PayriLicenseSignatureFailureReason =
  | 'MISSING_SIGNATURE'
  | 'UNKNOWN_KEY_ID'
  | 'INVALID_SIGNATURE'
  | 'INVALID_RESPONSE'
  | 'NONCE_MISMATCH'
  | 'REQUEST_MISMATCH'
  | 'RESPONSE_EXPIRED';

const LICENSE_SIGNATURE_MESSAGES: Record<PayriLicenseSignatureFailureReason, string> = {
  MISSING_SIGNATURE: '라이선스 응답 서명이 없거나 형식이 올바르지 않습니다.',
  UNKNOWN_KEY_ID: '라이선스 응답 서명 키를 확인할 수 없습니다.',
  INVALID_SIGNATURE: '라이선스 응답 서명을 검증하지 못했습니다.',
  INVALID_RESPONSE: '라이선스 응답 형식이 올바르지 않습니다.',
  NONCE_MISMATCH: '라이선스 응답 nonce가 요청과 일치하지 않습니다.',
  REQUEST_MISMATCH: '라이선스 응답이 요청한 동작, 상품, 키 또는 기기와 일치하지 않습니다.',
  RESPONSE_EXPIRED: '라이선스 응답 발급 시간이 허용 범위를 벗어났습니다.',
};

/** 라이선스 응답 서명 또는 응답 무결성 검증 실패를 나타냅니다. */
export class PayriLicenseSignatureError extends PayriError {
  /** 검증 실패 사유입니다. */
  readonly reason: PayriLicenseSignatureFailureReason;

  constructor(reason: PayriLicenseSignatureFailureReason) {
    super(LICENSE_SIGNATURE_MESSAGES[reason]);
    this.reason = reason;
  }
}
