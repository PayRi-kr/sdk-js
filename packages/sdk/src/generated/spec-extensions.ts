// 이 파일은 openapi/v1.json 에서 생성됩니다. 직접 수정하지 마세요.

/** 현재 명세에 정의된 오류 코드입니다. */
export type PayriKnownErrorCode =
  | "ADDON_ALREADY_ATTACHED"
  | "ADDON_INTERVAL_UNSUPPORTED"
  | "ADDON_NOT_AVAILABLE"
  | "ADDON_PARENT_NOT_ELIGIBLE"
  | "ADDON_QUANTITY_INVALID"
  | "ADDON_REQUIRES_SUBSCRIPTION"
  | "ALREADY_CANCELED"
  | "ALREADY_ENDED"
  | "API_KEY_INVALID"
  | "API_KEY_IP_NOT_ALLOWED"
  | "API_KEY_SCOPE_MISSING"
  | "BAD_REQUEST"
  | "CHECKOUT_NOT_CONFIGURED"
  | "CHECKOUT_SESSION_NOT_FOUND"
  | "CHECKOUT_URL_INVALID"
  | "COUPON_DISABLED"
  | "COUPON_EXHAUSTED"
  | "COUPON_EXPIRED"
  | "COUPON_NOT_FOUND"
  | "COUPON_PRODUCT_SCOPE"
  | "CREDIT_CUSTOMER_REF_REQUIRED"
  | "CREDIT_DEBIT_ALREADY_CANCELLED"
  | "CREDIT_DEBIT_CONFIRMED"
  | "CREDIT_DEBIT_DISPUTED"
  | "CREDIT_DEBIT_DUPLICATE_REFERENCE"
  | "CREDIT_DEBIT_INVALID"
  | "CREDIT_DEBIT_NOT_FOUND"
  | "CREDIT_DISPUTE_AMOUNT_FIXED"
  | "CREDIT_DISPUTE_NOT_ALLOWED"
  | "CREDIT_FREE_INSUFFICIENT"
  | "CREDIT_GRANT_EXPIRY_INVALID"
  | "CREDIT_GRANT_INVALID"
  | "CREDIT_INSUFFICIENT"
  | "CREDIT_LIMIT_EXCEEDED"
  | "CREDIT_LOT_CLOSED"
  | "CREDIT_LOT_NOT_REFUNDABLE"
  | "CREDIT_NOTHING_TO_REFUND"
  | "CREDIT_PRICING_INVALID"
  | "CREDIT_PRODUCT_NOT_FOUND"
  | "CREDIT_REFUND_AMOUNT_MISMATCH"
  | "CUSTOMER_EMAIL_TAKEN"
  | "CUSTOMER_ID_AND_REF_CONFLICT"
  | "CUSTOMER_NOT_FOUND"
  | "CUSTOMER_PHONE_TAKEN"
  | "CUSTOMER_REF_IMMUTABLE"
  | "CUSTOMER_REF_TAKEN"
  | "CUSTOMER_SERVICE_REQUIRES_REF"
  | "DELIVERY_AUTO_TRACKED"
  | "DELIVERY_NOT_ALLOWED"
  | "ENDED"
  | "ENTITLEMENT_NOT_FOUND"
  | "IDEMPOTENCY_IN_PROGRESS"
  | "IDEMPOTENCY_KEY_CONFLICT"
  | "IDENTITY_NOT_APPROVED"
  | "IDENTITY_VERIFICATION_ATTEMPTS_EXHAUSTED"
  | "IDENTITY_VERIFICATION_ATTEMPT_ALREADY_COMPLETED"
  | "IDENTITY_VERIFICATION_ATTEMPT_NOT_FOUND"
  | "IDENTITY_VERIFICATION_CONSENT_REQUIRED"
  | "IDENTITY_VERIFICATION_EXPIRED"
  | "IDENTITY_VERIFICATION_FAILED"
  | "IDENTITY_VERIFICATION_FIELDS_INVALID"
  | "IDENTITY_VERIFICATION_NOT_FOUND"
  | "IDENTITY_VERIFICATION_NOT_PENDING"
  | "IDENTITY_VERIFICATION_RETURN_URL_INVALID"
  | "IDENTITY_VERIFICATION_UNAVAILABLE"
  | "IDENTITY_VERIFICATION_UNDERAGE"
  | "INTERNAL_ERROR"
  | "LICENSE_LOOKUP_BLOCKED"
  | "LICENSE_NOT_FOUND"
  | "LICENSE_RATE_LIMITED"
  | "METADATA_INVALID"
  | "NOT_CHANGEABLE"
  | "NOT_FOUND"
  | "NOT_STARTED"
  | "NO_PLAN"
  | "NO_SCHEDULED_CHANGE"
  | "ORDER_NOT_FOUND"
  | "PASS_CONTINUE_REQUIRED"
  | "PASS_CONTINUE_WINDOW_CLOSED"
  | "PASS_NOT_CONTINUABLE"
  | "PAYMENT_AMOUNT_LIMIT_EXCEEDED"
  | "PG_REFUND_AMBIGUOUS"
  | "PG_REFUND_FAILED"
  | "PHONE_NUMBER_INVALID"
  | "PHONE_VERIFICATION_CHANNEL_MISMATCH"
  | "PHONE_VERIFICATION_CODE_INVALID"
  | "PHONE_VERIFICATION_COUNTRY_UNSUPPORTED"
  | "PHONE_VERIFICATION_EXPIRED"
  | "PHONE_VERIFICATION_NOT_FOUND"
  | "PHONE_VERIFICATION_NOT_PENDING"
  | "PHONE_VERIFICATION_RATE_LIMITED"
  | "PHONE_VERIFICATION_SEND_FAILED"
  | "PHONE_VERIFICATION_UNAVAILABLE"
  | "POINT_INSUFFICIENT"
  | "PRODUCT_ARCHIVED"
  | "PRODUCT_NOT_FOUND"
  | "PROVIDER_NO_RECURRING"
  | "PUBLIC_CONTACT_VERIFICATION_REQUIRED"
  | "RATE_LIMITED"
  | "REFUND_AMOUNT_EXCEEDS"
  | "REFUND_AMOUNT_INVALID"
  | "REFUND_AMOUNT_MISMATCH"
  | "REFUND_EXCEEDS"
  | "REFUND_IN_PROGRESS"
  | "REFUND_NONE_LEFT"
  | "REFUND_NOT_PAID"
  | "REFUND_REASON_REQUIRED"
  | "REFUND_REQUEST_NOT_ACTIONABLE"
  | "REFUND_REQUEST_NOT_FOUND"
  | "REFUND_REQUEST_PENDING"
  | "REFUND_SETTLED"
  | "REFUND_STATUTORY_LOCKED"
  | "RETURN_URL_NOT_ALLOWED"
  | "SELLER_RESUME_NOT_ALLOWED"
  | "SOLD_OUT"
  | "STORE_BUSINESS_REVIEW_PENDING"
  | "SUBSCRIPTION_ALREADY_ACTIVE"
  | "SUBSCRIPTION_NOT_FOUND"
  | "SUBSCRIPTION_REFUND_AMOUNT_INVALID"
  | "SUBSCRIPTION_REFUND_NONE_LEFT"
  | "SUBSCRIPTION_REFUND_SETTLED"
  | "TRIAL_ALREADY_USED"
  | "TRIAL_COUPON_NOT_ALLOWED"
  | "TRIAL_DAYS_REQUIRED"
  | "TRIAL_SUBSCRIPTION_ONLY"
  | "TRIAL_VERIFICATION_INVALID"
  | "VALIDATION_FAILED"
  | "VERIFICATION_SERVICE_NOT_REGISTERED";

/** API 키에 부여할 수 있는 권한 scope입니다. */
export type ApiKeyScope =
  | "checkout:read"
  | "checkout:write"
  | "credits:read"
  | "credits:write"
  | "customers:read"
  | "customers:write"
  | "entitlements:read"
  | "entitlements:write"
  | "licenses:read"
  | "orders:read"
  | "products:read"
  | "refunds:read"
  | "refunds:write"
  | "subscriptions:read"
  | "subscriptions:write"
  | "verifications:read"
  | "verifications:write";

/** 오류 코드별 details 형태입니다. */
export interface PayriErrorDetailsByCode {
  /** 같은 reference로 이미 기록된 차감 정보를 알려줘요. */
  "CREDIT_DEBIT_DUPLICATE_REFERENCE": {
    /** 이미 기록된 차감 식별자예요. */
    debitId: string;
  };
  /** 올바르지 않은 차감 필드를 알려줘요. */
  "CREDIT_DEBIT_INVALID": {
    /** 검증에 실패한 차감 필드 이름이에요. */
    field: string;
  };
  /** 무료 크레딧이 부족할 때 현재 잔량을 알려줘요. */
  "CREDIT_FREE_INSUFFICIENT": {
    /** 현재 회수할 수 있는 무료 크레딧 수량이에요. */
    available: number;
  };
  /** 사용 가능한 크레딧이 부족할 때 현재 잔량을 알려줘요. */
  "CREDIT_INSUFFICIENT": {
    /** 현재 사용할 수 있는 크레딧 수량이에요. */
    available: number;
  };
  /** 초과한 크레딧 한도와 적용 범위를 알려줘요. */
  "CREDIT_LIMIT_EXCEEDED": {
    /** 한도를 넘기기 전 남아 있던 크레딧 한도예요. */
    available?: number;
    /** 해당 범위에 설정된 크레딧 한도예요. */
    limit?: number;
    /** 초과한 한도의 적용 범위예요. */
    scope: "customer" | "store" | "global";
  };
  /** 올바르지 않은 크레딧 가격 필드를 알려줘요. */
  "CREDIT_PRICING_INVALID": {
    /** 검증에 실패한 가격 필드 이름이에요. */
    field?: string;
  };
  /** 요청 금액과 다른 계산된 환불 가능 금액을 알려줘요. */
  "CREDIT_REFUND_AMOUNT_MISMATCH": {
    /** 현재 크레딧 주문에서 환불할 수 있는 금액이에요. */
    refundable: number;
  };
  /** 같은 값을 이미 쓰는 고객의 ID를 알려줘요. 동시에 들어온 요청끼리 충돌해 그 고객을 다시 찾지 못하면 빠질 수 있어요. */
  "CUSTOMER_EMAIL_TAKEN": {
    /** 같은 값을 이미 쓰는 고객의 식별자예요. */
    customerId?: string;
  };
  /** 같은 값을 이미 쓰는 고객의 ID를 알려줘요. 동시에 들어온 요청끼리 충돌해 그 고객을 다시 찾지 못하면 빠질 수 있어요. */
  "CUSTOMER_PHONE_TAKEN": {
    /** 같은 값을 이미 쓰는 고객의 식별자예요. */
    customerId?: string;
  };
  /** 같은 값을 이미 쓰는 고객의 ID를 알려줘요. 동시에 들어온 요청끼리 충돌해 그 고객을 다시 찾지 못하면 빠질 수 있어요. */
  "CUSTOMER_REF_TAKEN": {
    /** 같은 값을 이미 쓰는 고객의 식별자예요. */
    customerId?: string;
  };
  /** 한 번에 결제할 수 있는 금액 상한을 알려줘요. */
  "PAYMENT_AMOUNT_LIMIT_EXCEEDED": {
    /** 한 번에 결제할 수 있는 최대 금액이에요. */
    limit: number;
  };
  /** 인증번호가 틀렸을 때 남은 확인 횟수를 알려줘요. */
  "PHONE_VERIFICATION_CODE_INVALID": {
    /** 남은 확인 횟수예요. 0이면 인증이 실패 처리돼요. */
    attemptsLeft: number;
  };
  /** 전화번호 인증 요청 한도와 다시 요청할 수 있는 시각을 알려줘요. */
  "PHONE_VERIFICATION_RATE_LIMITED": {
    /** 초과한 전화번호 인증 요청 한도예요. */
    limit: "phone_10m" | "phone_24h" | "store_1m" | "store_24h";
    /** 다시 요청할 수 있을 때까지 남은 초예요. */
    retryAfter: number;
  };
  /** 문자 발송에 실패한 전화번호 인증 id를 알려줘요. */
  "PHONE_VERIFICATION_SEND_FAILED": {
    /** 실패한 전화번호 인증의 식별자예요. */
    id: string;
  };
}
