import type { components } from '../generated/v1.js';

/** 전화번호 인증 시작 요청입니다. */
export type CreatePhoneVerificationParams = components['schemas']['CreatePhoneVerificationV1Dto'];

/** 전화번호 인증 확인 요청입니다. */
export type CheckPhoneVerificationParams = components['schemas']['CheckPhoneVerificationV1Dto'];

/** 전화번호 인증 상태입니다. */
export type PhoneVerification = components['schemas']['V1PhoneVerificationResponse'];
