import type { HttpClient } from '../internal/http-client.js';
import type { Entitlement, EntitlementListParams, EntitlementListResponse } from '../types/entitlements.js';

/** 고객별 구독·단건 권한을 조회합니다. */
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
}
