import type { components } from '../generated/v1.js';
import type { BillingInterval } from './common.js';

/** 체크아웃 세션 상태입니다. */
export type CheckoutSessionStatus = components['schemas']['V1CheckoutSessionResponse']['status'];

/** 체크아웃 생성 때 전달하는 구매자 정보입니다. */
export type CheckoutCustomer = components['schemas']['V1CheckoutCustomerDto'];

/** 체크아웃 세션에 포함되는 구매자 정보입니다. */
export type CheckoutSessionCustomer = components['schemas']['V1CheckoutCustomer'];

type CheckoutSessionParamsBase = Omit<
  components['schemas']['V1CreateCheckoutSessionDto'],
  | 'planId'
  | 'interval'
  | 'customerId'
  | 'customerRef'
  | 'service'
  | 'trialDays'
  | 'couponCode'
  | 'subscriptionId'
  | 'quantity'
>;

type GeneralCheckoutSessionParams = CheckoutSessionParamsBase & (
  | { planId?: undefined; interval?: undefined }
  | { planId: string | undefined; interval?: BillingInterval | undefined }
) & (
  | { customerId?: undefined; customerRef?: undefined; service?: undefined }
  | { customerId: string | undefined; customerRef?: undefined; service?: undefined }
  | { customerRef: string | undefined; service?: string | undefined; customerId?: undefined }
) & (
  | { trialDays?: undefined; couponCode?: undefined }
  | {
      trialDays: components['schemas']['V1CreateCheckoutSessionDto']['trialDays'] | undefined;
      couponCode?: undefined;
    }
  | { couponCode: string | undefined; trialDays?: undefined }
) & { subscriptionId?: undefined; quantity?: undefined };

type AddonCheckoutSessionParams = CheckoutSessionParamsBase & {
  subscriptionId: string;
  quantity?: number | undefined;
  planId?: undefined;
  interval?: undefined;
  trialDays?: undefined;
  couponCode?: undefined;
  customer?: undefined;
  customerId?: undefined;
  customerRef?: undefined;
  service?: undefined;
};

/** 체크아웃 세션 생성 요청입니다. 구독 상품은 요금제 ID와 주기를 함께, 옵션 상품은 옵션 ID만 지정합니다. 추가 상품은 subscriptionId와 선택적 quantity로 연결하며 요금제·주기·체험·쿠폰·고객 필드는 지정할 수 없고, trialDays와 couponCode는 함께 지정할 수 없습니다. */
export type CreateCheckoutSessionParams = GeneralCheckoutSessionParams | AddonCheckoutSessionParams;

/** 체크아웃 세션 응답입니다. */
export type CheckoutSession = components['schemas']['V1CheckoutSessionResponse'];
