import type { components } from '../generated/v1.js';

/** 포털 세션을 열 화면입니다. */
export type PortalSessionFlow = NonNullable<components['schemas']['CreatePortalSessionV1Dto']['flow']>;

type PortalSessionParamsBase = Omit<
  components['schemas']['CreatePortalSessionV1Dto'],
  'subscriptionId' | 'buyerEmail' | 'flow'
>;

type PortalSessionSelector =
  | { subscriptionId: string; buyerEmail?: string | undefined }
  | { subscriptionId?: string | undefined; buyerEmail: string };

/** 구매자 포털 세션 생성 요청입니다. flow를 지정하면 subscriptionId가 필요합니다. */
export type CreatePortalSessionParams = PortalSessionParamsBase & (
  | (PortalSessionSelector & { flow?: undefined })
  | { flow: PortalSessionFlow; subscriptionId: string; buyerEmail?: string | undefined }
);

/** 구매자 포털 세션 응답입니다. */
export type PortalSession = components['schemas']['V1PortalSessionResponse'];
