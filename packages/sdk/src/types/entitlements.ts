import type { components, operations } from '../generated/v1.js';

/** 권한 응답입니다. */
export type Entitlement = components['schemas']['V1EntitlementResponse'];

/** 부모 구독 권한에 포함된 추가 상품 요약입니다. */
export type EntitlementAddonSummary = components['schemas']['V1EntitlementAddonSummary'];

/** 권한 상태입니다. */
export type EntitlementStatus = Entitlement['status'];

/** 권한의 원본 정보입니다. */
export type EntitlementSource = components['schemas']['V1EntitlementSource'];

/** 권한 원본 유형입니다. */
export type EntitlementSourceType = EntitlementSource['type'];

/** 권한에 적용되는 이용 범위입니다. */
export type EntitlementAccess = Entitlement['access'];

/** 권한 전달 완료 기록 요청입니다. */
export type EntitlementDeliverParams = components['schemas']['V1RecordDeliveryDto'];

/** 권한 전달 출처입니다. */
export type EntitlementDeliverySource = Entitlement['deliverySource'];

/** 권한 목록 요청 옵션입니다. */
export type EntitlementListParams = NonNullable<operations['EntitlementsV1Controller_list']['parameters']['query']>;

/** 권한 목록 응답입니다. */
export type EntitlementListResponse = components['schemas']['V1EntitlementPageResponse'];
