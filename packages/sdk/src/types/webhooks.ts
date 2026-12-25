import type { components } from '../generated/v1.js';

/** 웹훅 이벤트 공통 봉투입니다. */
export type WebhookEnvelope<TType extends string, TData> = {
  id: string;
  type: TType;
  createdAt: string;
  mode: 'live' | 'test';
  data: TData;
};

/** 주문 환불 이벤트에 포함되는 환불 기록입니다. */
export type OrderRefundRecord = components['schemas']['V1OrderRefundDetail'];

/** 주문 환불 이벤트 data의 형태입니다. */
export type OrderRefundedData = components['schemas']['V1WebhookData_order_refunded'];

/** 구독 생성 웹훅 data의 형태입니다. */
export type SubscriptionCreatedData = components['schemas']['V1WebhookData_subscription_created'];

/** 구독 변경 웹훅 data의 형태입니다. */
export type SubscriptionUpdatedData = components['schemas']['V1WebhookData_subscription_updated'];

/** 구독 생성·변경 웹훅 data의 형태입니다. */
export type SubscriptionChangeData = SubscriptionCreatedData | SubscriptionUpdatedData;

/** 구독 종료 이벤트 data의 형태입니다. */
export type SubscriptionEndedData = components['schemas']['V1WebhookData_subscription_ended'];

/** 구독 결제 실패 이벤트 data입니다. */
export type SubscriptionPaymentFailedData = components['schemas']['V1WebhookData_subscription_payment_failed'];

/** 구독 1회권 종료 예정 이벤트 data입니다. */
export type SubscriptionPassWillEndData = components['schemas']['V1WebhookData_subscription_pass_will_end'];

/** 권한 변경 웹훅 data의 형태입니다. */
export type EntitlementUpdatedData = components['schemas']['V1WebhookData_entitlement_updated'];

/** 플랜 변경 웹훅 data의 형태입니다. */
export type PlanUpdatedData = components['schemas']['V1WebhookData_plan_updated'];

/** 웹훅 테스트 이벤트 data의 형태입니다. */
export type WebhookTestData = components['schemas']['V1WebhookData_webhook_test'];

/** verification.completed 웹훅 data입니다. */
export type VerificationCompletedData = components['schemas']['V1WebhookData_verification_completed'];

/** verification.failed 웹훅 data입니다. */
export type VerificationFailedData = components['schemas']['V1WebhookData_verification_failed'];

/** verification.completed 웹훅 이벤트입니다. */
export type VerificationCompletedEvent = components['schemas']['V1WebhookEnvelope_verification_completed'];

/** verification.failed 웹훅 이벤트입니다. */
export type VerificationFailedEvent = components['schemas']['V1WebhookEnvelope_verification_failed'];

/** 구독 관련 웹훅 이벤트 이름입니다. */
export type SubscriptionEventType = Extract<PayriWebhookEventType, `subscription.${string}`>;

/** 환불 요청 관련 웹훅 이벤트 이름입니다. */
export type RefundRequestEventType = Extract<PayriWebhookEventType, `refund.${string}`>;

/** 결제 완료 이벤트입니다. */
export type OrderPaidEvent = components['schemas']['V1WebhookEnvelope_order_paid'];

/** 주문 환불 이벤트입니다. */
export type OrderRefundedEvent = components['schemas']['V1WebhookEnvelope_order_refunded'];

/** 구독 생성 이벤트입니다. */
export type SubscriptionCreatedEvent = components['schemas']['V1WebhookEnvelope_subscription_created'];

/** 구독 변경 이벤트입니다. */
export type SubscriptionUpdatedEvent = components['schemas']['V1WebhookEnvelope_subscription_updated'];

/** 구독 종료 이벤트입니다. */
export type SubscriptionEndedEvent = components['schemas']['V1WebhookEnvelope_subscription_ended'];

/** 구독 결제 실패 이벤트입니다. */
export type SubscriptionPaymentFailedEvent = components['schemas']['V1WebhookEnvelope_subscription_payment_failed'];

/** 구독 1회권 종료 예정 이벤트입니다. */
export type SubscriptionPassWillEndEvent = components['schemas']['V1WebhookEnvelope_subscription_pass_will_end'];

/** 환불 요청 접수 이벤트입니다. */
export type RefundRequestedEvent = components['schemas']['V1WebhookEnvelope_refund_requested'];

/** 환불 요청 승인 이벤트입니다. */
export type RefundApprovedEvent = components['schemas']['V1WebhookEnvelope_refund_approved'];

/** 환불 요청 거절 이벤트입니다. */
export type RefundRejectedEvent = components['schemas']['V1WebhookEnvelope_refund_rejected'];

/** 환불 요청 보류 이벤트입니다. */
export type RefundOnHoldEvent = components['schemas']['V1WebhookEnvelope_refund_on_hold'];

/** 환불 요청 철회 이벤트입니다. */
export type RefundWithdrawnEvent = components['schemas']['V1WebhookEnvelope_refund_withdrawn'];

/** 권한 변경 이벤트입니다. */
export type EntitlementUpdatedEvent = components['schemas']['V1WebhookEnvelope_entitlement_updated'];

/** 플랜 권한 변경 이벤트입니다. */
export type PlanUpdatedEvent = components['schemas']['V1WebhookEnvelope_plan_updated'];

/** 웹훅 연결 테스트 이벤트입니다. */
export type WebhookTestEvent = components['schemas']['V1WebhookEnvelope_webhook_test'];

/** SDK가 처리하는 웹훅 이벤트의 합집합입니다. */
export type PayriWebhookEvent =
  | OrderPaidEvent
  | OrderRefundedEvent
  | SubscriptionCreatedEvent
  | SubscriptionUpdatedEvent
  | SubscriptionEndedEvent
  | SubscriptionPaymentFailedEvent
  | SubscriptionPassWillEndEvent
  | RefundRequestedEvent
  | RefundApprovedEvent
  | RefundRejectedEvent
  | RefundOnHoldEvent
  | RefundWithdrawnEvent
  | EntitlementUpdatedEvent
  | PlanUpdatedEvent
  | WebhookTestEvent
  | VerificationCompletedEvent
  | VerificationFailedEvent;

/** SDK가 처리하는 웹훅 이벤트 이름입니다. */
export type PayriWebhookEventType = PayriWebhookEvent['type'];

/** 이벤트 이름에 맞는 웹훅 봉투 타입입니다. */
export type WebhookEventByType<T extends PayriWebhookEventType> = Extract<PayriWebhookEvent, { type: T }>;

/** 환불 요청 처리 관련 웹훅 이벤트입니다. */
export type RefundRequestWebhookEvent =
  | RefundRequestedEvent
  | RefundApprovedEvent
  | RefundRejectedEvent
  | RefundOnHoldEvent
  | RefundWithdrawnEvent;
