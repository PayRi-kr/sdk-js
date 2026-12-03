import type { components, operations } from '../generated/v1.js';
import type { Order } from './orders.js';

/** 고객 응답입니다. */
export type Customer = components['schemas']['V1CustomerResponse'];

/** 고객 결제 환경입니다. */
export type CustomerMode = Customer['mode'];

/** 고객 생성 요청입니다. */
export type CreateCustomerParams = components['schemas']['V1CreateCustomerRequestDto'];

/** 고객 수정 요청입니다. */
export type UpdateCustomerParams = components['schemas']['V1UpdateCustomerRequestDto'];

/** 고객 목록 조회 옵션입니다. */
export type CustomerListParams = NonNullable<operations['CustomersV1Controller_list']['parameters']['query']>;

/** 고객 목록 응답입니다. */
export type CustomerListResponse = components['schemas']['V1CustomerPageResponse'];

/** 고객이 주문·구독·권한과 연결된 방식입니다. */
export type CustomerLink = NonNullable<Order['customerLink']>;
