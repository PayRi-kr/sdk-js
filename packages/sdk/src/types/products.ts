import type { components, operations } from '../generated/v1.js';

/** 상품 응답입니다. */
export type Product = components['schemas']['V1ProductResponse'];

/** 상품의 추가 상품 설정입니다. */
export type ProductAddon = components['schemas']['V1ProductAddon'];

/** 구독 상품의 무료 체험 설정입니다. 기간은 1~30일, 크레딧은 0~10,000,000의 정수입니다. */
export type ProductTrial = components['schemas']['V1ProductTrial'];

/** 상품 가격 정보를 나타냅니다. */
export type Pricing = Product['pricing'];

/** 단건 옵션 상품의 선택 항목입니다. */
export type ProductOptionAxis = components['schemas']['V1ProductOptionAxis'];

/** 상품 요금제 또는 단건 옵션 정보를 나타냅니다. 월간 크레딧은 null 또는 0~10,000,000의 정수입니다. */
export type PricingPlan = NonNullable<Pricing['plans']>[number];

/** 상품 전달 정보를 나타냅니다. */
export type Deliverable = Product['deliverable'];

/** 상품 전달 유형입니다. */
export type DeliverableType = Deliverable['type'];

/** 상품에 포함된 콘텐츠 항목입니다. */
export type ContentItem = Product['contents'][number];

/** 상품 환불 정책입니다. */
export type ProductRefundPolicy = Product['refundPolicy'];

/** 전달 뒤 환불 처리 방식입니다. */
export type ProductRefundAfterDelivery = ProductRefundPolicy['afterDelivery'];

/** 상품의 구독 환불 조건입니다. */
export type ProductSubscriptionRefundTerms = NonNullable<ProductRefundPolicy['subscription']>;

/** 상품 환불 위약금 조건입니다. */
export type ProductPenalty = NonNullable<ProductSubscriptionRefundTerms['penalty']>;

/** 상품 상태입니다. */
export type ProductStatus = Product['status'];

/** 상품 목록 요청 옵션입니다. */
export type ProductListParams = NonNullable<operations['ProductsV1Controller_list']['parameters']['query']>;

/** 상품 목록 응답입니다. */
export type ProductListResponse = components['schemas']['V1ProductPageResponse'];
