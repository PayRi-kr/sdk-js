import type { HttpClient, PostRequestOptions } from '../internal/http-client.js';
import type { CheckoutSession, CreateCheckoutSessionParams } from '../types/checkout.js';

/** 체크아웃 세션 API를 제공합니다. */
export class CheckoutSessions {
  constructor(private readonly http: HttpClient) {}

  /**
   * 체크아웃 세션을 생성합니다.
   *
   * - 옵션 없는 단건 상품은 `planId`와 `interval`을 보낼 수 없습니다.
   * - 구독 상품은 `planId`와 `interval`을 모두 지정해야 합니다.
   * - 추가 상품은 `subscriptionId`와 선택적 `quantity`로 기본 구독에 연결하며, 요금제·주기·체험·쿠폰·고객 필드는 보낼 수 없습니다.
   * - 옵션 상품에는 `interval`을 보낼 수 없습니다.
   * - 판매 중 옵션이 2개 이상이면 `planId`가 필수이고, 하나면 생략 시 해당 옵션을 선택합니다.
   * - 없는 옵션이나 판매 중이 아닌 옵션은 400 오류(`field: planId`), 품절 옵션은 `SOLD_OUT` 오류가 됩니다.
   */
  create(params: CreateCheckoutSessionParams, options?: PostRequestOptions): Promise<CheckoutSession> {
    return this.http.request({
      method: 'POST',
      path: '/v1/checkout/sessions',
      body: params,
      idempotencyKey: options?.idempotencyKey,
    });
  }

  /** 체크아웃 세션을 조회합니다. */
  retrieve(id: string): Promise<CheckoutSession> {
    return this.http.request({ method: 'GET', path: `/v1/checkout/sessions/${encodeURIComponent(id)}` });
  }
}

/** checkout.sessions 리소스를 묶어 제공합니다. */
export class Checkout {
  /** 체크아웃 세션을 생성하고 조회합니다. */
  readonly sessions: CheckoutSessions;

  constructor(http: HttpClient) {
    this.sessions = new CheckoutSessions(http);
  }
}
