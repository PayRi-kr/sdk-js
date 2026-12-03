import type { HttpClient, PostRequestOptions } from '../internal/http-client.js';
import type {
  CheckPhoneVerificationParams,
  PhoneVerification,
  CreatePhoneVerificationParams,
} from '../types/phone-verifications.js';

/** 전화번호 인증을 시작하고 확인합니다. */
export class PhoneVerifications {
  constructor(private readonly http: HttpClient) {}

  /** 전화번호 인증을 시작합니다. */
  create(params: CreatePhoneVerificationParams, options?: PostRequestOptions): Promise<PhoneVerification> {
    return this.http.request({
      method: 'POST',
      path: '/v1/phone-verifications',
      body: params,
      idempotencyKey: options?.idempotencyKey,
    });
  }

  /** 인증번호를 확인합니다. 틀리면 `PHONE_VERIFICATION_CODE_INVALID` 코드의 `PayriApiError`가 발생하며 남은 횟수는 `details.attemptsLeft`이고 0이면 인증이 실패 처리되므로 새로 시작해야 합니다. */
  check(id: string, params: CheckPhoneVerificationParams, options?: PostRequestOptions): Promise<PhoneVerification> {
    return this.http.request({
      method: 'POST',
      path: `/v1/phone-verifications/${encodeURIComponent(id)}/check`,
      body: params,
      idempotencyKey: options?.idempotencyKey,
    });
  }

  /** 전화번호 인증 상태를 조회합니다. */
  retrieve(id: string): Promise<PhoneVerification> {
    return this.http.request({
      method: 'GET',
      path: `/v1/phone-verifications/${encodeURIComponent(id)}`,
    });
  }
}
