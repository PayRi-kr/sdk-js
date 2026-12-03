import { PayriError } from './errors.js';
import { HttpClient, type PostRequestOptions, type RequestOptions } from './internal/http-client.js';
import { DEFAULT_BASE_URL } from './internal/constants.js';
import type { FetchLike } from './internal/runtime.js';
import { Checkout } from './resources/checkout.js';
import { Credits } from './resources/credits.js';
import { Customers } from './resources/customers.js';
import { Entitlements } from './resources/entitlements.js';
import { IdentityVerifications } from './resources/identity-verifications.js';
import { Licenses } from './resources/licenses.js';
import { Orders } from './resources/orders.js';
import { PhoneVerifications } from './resources/phone-verifications.js';
import { PortalSessions } from './resources/portal-sessions.js';
import { Products } from './resources/products.js';
import { RefundRequests } from './resources/refund-requests.js';
import { Subscriptions } from './resources/subscriptions.js';

export { DEFAULT_BASE_URL } from './internal/constants.js';

/** Payri 서버 클라이언트 설정입니다. */
export interface PayriOptions {
  /** `pyr_live_` 또는 `pyr_test_`로 시작하는 비밀 API 키입니다. 서버 환경 변수에만 보관해 주세요. */
  apiKey: string;
  /** API 주소이며 기본값은 `DEFAULT_BASE_URL`입니다. */
  baseUrl?: string | undefined;
  /** 사용할 fetch 구현이며 생략하면 전역 `fetch`를 사용합니다. */
  fetch?: FetchLike | undefined;
  /** 요청 한 번의 제한 시간(밀리초)이며 기본값은 30000입니다. 재시도마다 따로 적용됩니다. */
  timeoutMs?: number | undefined;
  /** 네트워크 오류·408·429·5xx·`IDEMPOTENCY_IN_PROGRESS` 응답을 다시 보내는 최대 횟수이며 기본값은 2입니다. 한 호출의 재시도 대기는 합쳐 60초를 넘지 않습니다. */
  maxRetries?: number | undefined;
  /** 브라우저에서 생성을 허용합니다. 비밀 API 키가 노출되므로 사용하지 마세요. */
  dangerouslyAllowBrowser?: boolean | undefined;
  /** 키 회전 유예 만료 시각을 클라이언트당 한 번 전달합니다. */
  onKeyDeprecated?: ((expiresAt: string) => void) | undefined;
}

/** 비밀 API 키로 PayRi 서버 API를 호출합니다. */
export class Payri {
  /** 상품 조회입니다. */
  readonly products: Products;
  /** 체크아웃 세션입니다. */
  readonly checkout: Checkout;
  /** 고객 관리입니다. */
  readonly customers: Customers;
  /** 크레딧 잔액·차감·지급입니다. */
  readonly credits: Credits;
  /** 주문 조회와 환불입니다. */
  readonly orders: Orders;
  /** 구독 조회와 해지입니다. */
  readonly subscriptions: Subscriptions;
  /** 구매자 포털 세션입니다. */
  readonly portalSessions: PortalSessions;
  /** 환불 요청 처리입니다. */
  readonly refundRequests: RefundRequests;
  /** 라이선스 조회입니다. */
  readonly licenses: Licenses;
  /** 권한 조회와 전달 완료 기록입니다. */
  readonly entitlements: Entitlements;
  /** 전화번호 인증입니다. */
  readonly phoneVerifications: PhoneVerifications;
  /** 본인확인입니다. */
  readonly identityVerifications: IdentityVerifications;
  private readonly http: HttpClient;

  constructor(options: PayriOptions) {
    if (!options.apiKey) throw new PayriError('apiKey가 필요합니다.');
    if (!/^pyr_(live|test)_[0-9A-Za-z]{38}$/.test(options.apiKey)) {
      throw new PayriError('apiKey 형식이 올바르지 않습니다. pyr_live_ 또는 pyr_test_ 로 시작하는 API 키를 사용해주세요.');
    }
    const isBrowser = typeof globalThis.window !== 'undefined' && typeof globalThis.document !== 'undefined';
    if (isBrowser && options.dangerouslyAllowBrowser !== true) {
      throw new PayriError('API 키는 비밀키라 브라우저에 노출하면 안 됩니다. 라이선스 확인은 PayriLicensing을 사용해주세요.');
    }

    this.http = new HttpClient({
      baseUrl: options.baseUrl ?? DEFAULT_BASE_URL,
      apiKey: options.apiKey,
      fetch: options.fetch,
      timeoutMs: options.timeoutMs,
      maxRetries: options.maxRetries ?? 2,
      autoIdempotencyKey: true,
      onKeyDeprecated: options.onKeyDeprecated,
    });
    this.products = new Products(this.http);
    this.checkout = new Checkout(this.http);
    this.customers = new Customers(this.http);
    this.credits = new Credits(this.http);
    this.orders = new Orders(this.http);
    this.subscriptions = new Subscriptions(this.http);
    this.portalSessions = new PortalSessions(this.http);
    this.refundRequests = new RefundRequests(this.http);
    this.licenses = new Licenses(this.http);
    this.entitlements = new Entitlements(this.http);
    this.phoneVerifications = new PhoneVerifications(this.http);
    this.identityVerifications = new IdentityVerifications(this.http);
  }

  /** SDK에서 제공하지 않는 API를 같은 인증과 오류 처리로 호출합니다. */
  request<T = unknown>(options: RequestOptions): Promise<T> {
    return this.http.request<T>(options);
  }
}

export type { FetchLike, PostRequestOptions, RequestOptions };
