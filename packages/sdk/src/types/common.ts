import type { components } from '../generated/v1.js';

/** 라이브 또는 테스트 모드입니다. */
export type Mode = components['schemas']['V1ProductResponse']['mode'];

/** API 키에 부여할 수 있는 권한 scope입니다. */
export type { ApiKeyScope } from '../generated/spec-extensions.js';

/** 지원하는 통화입니다. */
export type Currency = components['schemas']['V1OrderResponse']['currency'];

/** 요청에 지정할 고객 식별 방식입니다. */
export type CustomerSelector =
  | { customerId: string; customerRef?: undefined; service?: undefined }
  | { customerRef: string; service?: string | undefined; customerId?: undefined };

/** 구독 결제 주기입니다. */
export type BillingInterval = components['schemas']['V1PlanInterval']['billingInterval'];

/** 페이지 단위 목록 응답입니다. */
export interface Paginated<T> {
  /** 이 페이지의 항목입니다. */
  data: T[];
  /** 전체 항목 수입니다. */
  total: number;
  /** 1부터 시작하는 페이지 번호입니다. */
  page: number;
  /** 페이지 크기입니다. */
  limit: number;
}

/** 페이지 단위 목록 요청 옵션입니다. */
export interface PaginationParams {
  /** 1부터 시작하는 페이지 번호이며 기본값은 1입니다. */
  page?: number | undefined;
  /** 기본 20, 최대 100입니다. */
  limit?: number | undefined;
}

/** HTTP 쿼리 문자열에 직렬화할 수 있는 값입니다. */
export type QueryValue = string | number | boolean | Date | undefined;
