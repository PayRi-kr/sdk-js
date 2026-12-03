import type { components } from '../generated/v1.js';

type GeneratedCreateIdentityVerificationParams = components['schemas']['CreateIdentityVerificationV1Dto'];

// openapi-typescript가 @default [] 속성을 필수로 만들지만 명세에서 fields는 선택입니다.
/** 본인확인 시작 요청입니다. */
export type CreateIdentityVerificationParams = Omit<GeneratedCreateIdentityVerificationParams, 'fields'>
  & Partial<Pick<GeneratedCreateIdentityVerificationParams, 'fields'>>;

/** 본인확인에서 선택할 수 있는 결과 필드입니다. */
export type IdentityVerificationField = NonNullable<CreateIdentityVerificationParams['fields']>[number];

/** 본인확인 생성 응답입니다. */
export type IdentityVerification = components['schemas']['CreateIdentityVerificationV1Response'];

/** 본인확인 조회 응답입니다. */
export type IdentityVerificationResult = components['schemas']['GetIdentityVerificationV1Response'];
