import type { HttpClient, PostRequestOptions } from '../internal/http-client.js';
import type {
  Entitlement,
  EntitlementDeliverParams,
  EntitlementListParams,
  EntitlementListResponse,
} from '../types/entitlements.js';

/** 고객별 구독·단건 권한을 조회하고 전달 완료를 기록합니다. */
export class Entitlements {
  constructor(private readonly http: HttpClient) {}

  /** 권한 목록을 조회합니다. */
  list(params: EntitlementListParams = {}): Promise<EntitlementListResponse> {
    return this.http.request({ method: 'GET', path: '/v1/entitlements', query: { ...params } });
  }

  /** 권한을 조회합니다. */
  retrieve(id: string): Promise<Entitlement> {
    return this.http.request({ method: 'GET', path: `/v1/entitlements/${encodeURIComponent(id)}` });
  }

  /** 서비스 이용 상품의 전달 완료를 기록하며, 구독은 이용 달마다 한 번 기록합니다. */
  deliver(id: string, params: EntitlementDeliverParams = {}, options?: PostRequestOptions): Promise<Entitlement> {
    return this.http.request({
      method: 'POST',
      path: `/v1/entitlements/${encodeURIComponent(id)}/deliver`,
      body: params,
      idempotencyKey: options?.idempotencyKey,
    });
  }
}
