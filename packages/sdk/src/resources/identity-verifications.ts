import type { HttpClient, PostRequestOptions } from '../internal/http-client.js';
import type {
  CreateIdentityVerificationParams,
  IdentityVerification,
  IdentityVerificationResult,
} from '../types/identity-verifications.js';

/** 본인확인을 시작하고 결과를 조회합니다. */
export class IdentityVerifications {
  constructor(private readonly http: HttpClient) {}

  /** 본인확인을 시작합니다. */
  create(params: CreateIdentityVerificationParams, options?: PostRequestOptions): Promise<IdentityVerification> {
    return this.http.request({
      method: 'POST',
      path: '/v1/identity-verifications',
      body: params,
      idempotencyKey: options?.idempotencyKey,
    });
  }

  /** 본인확인 결과를 조회합니다. */
  retrieve(id: string): Promise<IdentityVerificationResult> {
    return this.http.request({
      method: 'GET',
      path: `/v1/identity-verifications/${encodeURIComponent(id)}`,
    });
  }
}
