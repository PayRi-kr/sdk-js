import type { HttpClient, PostRequestOptions } from '../internal/http-client.js';
import type {
  CancelSubscriptionParams,
  CancelSubscriptionResult,
  Subscription,
  SubscriptionCancelPreview,
  SubscriptionListParams,
  SubscriptionListResponse,
  StartTrialParams,
} from '../types/subscriptions.js';

/** 구독 조회, 체험 시작과 해지를 제공합니다. */
export class Subscriptions {
  constructor(private readonly http: HttpClient) {}

  /** 구독 목록을 조회합니다. */
  list(params: SubscriptionListParams = {}): Promise<SubscriptionListResponse> {
    return this.http.request({ method: 'GET', path: '/v1/subscriptions', query: { ...params } });
  }

  /** 구독 상품의 무료 체험을 시작합니다. 요청 옵션으로 멱등성 키를 지정할 수 있습니다. */
  startTrial(params: StartTrialParams, options?: PostRequestOptions): Promise<Subscription> {
    return this.http.request({
      method: 'POST',
      path: '/v1/subscriptions/trials',
      body: params,
      idempotencyKey: options?.idempotencyKey,
    });
  }

  /** 구독을 조회합니다. */
  retrieve(id: string): Promise<Subscription> {
    return this.http.request({ method: 'GET', path: `/v1/subscriptions/${encodeURIComponent(id)}` });
  }

  /** 구독 해지 결과를 미리 계산합니다. */
  cancelPreview(id: string): Promise<SubscriptionCancelPreview> {
    return this.http.request({
      method: 'GET',
      path: `/v1/subscriptions/${encodeURIComponent(id)}/cancel-preview`,
    });
  }

  /** 지정한 시점으로 구독을 해지합니다. */
  cancel(id: string, params: CancelSubscriptionParams, options?: PostRequestOptions): Promise<CancelSubscriptionResult> {
    return this.http.request({
      method: 'POST',
      path: `/v1/subscriptions/${encodeURIComponent(id)}/cancel`,
      body: params,
      idempotencyKey: options?.idempotencyKey,
    });
  }

  /** 셀러가 예약한 기간 종료 해지를 취소합니다. */
  resume(id: string, options?: PostRequestOptions): Promise<Subscription> {
    return this.http.request({
      method: 'POST',
      path: `/v1/subscriptions/${encodeURIComponent(id)}/resume`,
      body: {},
      idempotencyKey: options?.idempotencyKey,
    });
  }
}
