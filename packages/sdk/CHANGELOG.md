# @payri/sdk

## 1.2.0

### Minor Changes

- f0b400c: 체크아웃 세션 생성 요청과 응답에 추가 상품 연결용 `subscriptionId`와 `quantity`를 추가했습니다.

  추가 상품 오류 코드 `ADDON_NOT_AVAILABLE`, `ADDON_ALREADY_ATTACHED`, `ADDON_INTERVAL_UNSUPPORTED`, `ADDON_QUANTITY_INVALID`를 추가했습니다.

- f0b400c: 서버에서 무료 체험 구독을 시작하는 `subscriptions.startTrial()`과 포털의 바로가기 화면 `flow` 옵션을 추가했습니다.

  상품 응답의 체험·구독 크레딧 설정, 체험/쿠폰 1회권 이어가기 정보와 `subscription.pass_will_end` 웹훅 타입을 반영했습니다.

  체험 시작 요청의 문자열 `metadata`와 체험·크레딧 수량의 정수 범위를 명세에 맞췄습니다.

### Patch Changes

- 7af4ddd: `PayriLicensing`이 서명된 응답의 `action`·`productId`·`keyHash`를 요청과 대조하고, `activationId`를 보낸 요청은 응답의 `activation.id`도 대조합니다.

  값이 요청과 다르면 `PayriLicenseSignatureError`(`REQUEST_MISMATCH`)를 던지므로 다른 키나 다른 상품에 대해 서명된 응답을 받아들이지 않습니다.

  `PayriLicensing`을 사용하는 앱은 이 버전 이상으로 올려 주세요.

  `LicenseCheckStatus`에 해제된 기기를 검증했을 때의 상태 `deactivated`를 추가했습니다.

## 1.1.0

- 서비스 이용 상품의 전달 완료와 구독의 이용 달별 이용을 기록하는 `entitlements.deliver()`를 추가했습니다.
- 권한·주문·구독 응답에 전달 기록 필드(`deliveredAt`, `deliverySource`, `deliveryNote`, 주문 `firstDownloadAt`)를 추가했습니다.
- 상품 환불 정책의 `afterDelivery`와 받기 전 환불 `refundDays`를 반영했습니다.
- 구독의 이용 달과 기록 시각을 나타내는 `UsagePeriod` 타입과 권한·구독·구독 해지 미리보기 및 관련 웹훅의 `usagePeriod` 필드를 추가했습니다.
- 구독 환불 조건과 상품 구독 환불 정책에 이용을 기록한 달의 환불 제외 여부인 `noRefundForUsedMonths`를 추가했습니다.
- 구독 해지 미리보기의 즉시 해지 `reason`에 `usage_recorded`를 추가했습니다.
- 추가 상품(애드온) 상품 설정과 권한 요약 타입, 구독·권한 수량과 기본 구독 연결 정보, 예약 수량 변경을 반영했습니다.
- 기본 구독 기준 구독 조회와 구독 수량 변경 웹훅 타입을 지원합니다.
- 단건 옵션 상품의 `pricing.optionAxes`와 판매 중 옵션 `pricing.plans`, `ProductOptionAxis` 타입을 추가했습니다.
- 요금제 객체에 옵션 필드(`amount`, `stockLimit`, `soldOut`, `attributes`)를 추가하고 `monthlyAmount`를 nullable로 바꿨습니다.
- 주문과 주문 웹훅에 주문 당시 요금제·옵션 이름인 `planName`을 추가했습니다.
- 옵션 상품의 체크아웃 세션을 옵션 ID인 `planId`만으로 생성할 수 있도록 반영했습니다.
- `subscription.updated` 웹훅의 `change.kind`에 `pass_continued`를 허용했습니다.
- 셀러가 예약한 기간 종료 해지를 취소하는 `subscriptions.resume()`을 추가했습니다.
- 주문의 환불 가능 여부와 최대 금액을 확인하는 `orders.refundPreview()`와 `OrderRefundPreview` 타입을 추가했습니다.
- 체크아웃 세션 생성 요청과 응답에 `couponCode`를 추가하고, `trialDays`와 함께 지정할 수 없도록 타입을 고쳤습니다.
- 체크아웃 세션과 주문 응답, 주문 웹훅의 `metadata`를 문자열 값 객체 타입으로 바로잡았습니다.
- 전화번호 인증 `phoneVerifications`와 본인확인 `identityVerifications` 리소스, `verification.completed`·`verification.failed` 웹훅 이벤트 타입을 추가했습니다.
- 전화번호 인증 `check()`는 인증번호가 틀리면 400 `PHONE_VERIFICATION_CODE_INVALID` 오류를 던지며, 남은 확인 횟수는 `details.attemptsLeft`에 담깁니다.
- 전화번호 인증과 본인확인 시작 요청의 `service`에는 콘솔의 인증 그룹에서 만든 키만 쓸 수 있으며, 등록하지 않은 값은 400 `VERIFICATION_SERVICE_NOT_REGISTERED` 오류입니다.
- 인증 웹훅은 전체 상품 웹훅과 `service` 인증 그룹에 연결된 상품을 고른 웹훅으로 전달된다는 설명을 반영했습니다.
- 크레딧 잔액·차감·차감 목록·상세·취소·무료 지급·회수·원장 조회를 위한 `credits` 리소스를 추가했습니다.
- 상품 전달 유형 `credit`, `pricing.credits`와 옵션별 `credits`, 주문과 주문 웹훅의 `creditQuantity`를 추가했습니다.
- 환불 요청 종류 `credit_dispute`와 차감별 `debits`(`RefundRequestCreditBreakdownDebit`)를 담은 `breakdown.credit` 타입을 추가했습니다.
- 크레딧 요청·조회는 `customerId` 또는 `customerRef`(선택 `service`)로 고객을 지정하며, `CustomerSelector` 타입이 둘 중 하나만 받습니다.
- 고객 목록·생성·조회·수정을 위한 `customers` 리소스를 추가했습니다.
- 체크아웃 생성 요청의 `customerId`·`service`와 응답의 `customerId`, 주문·구독·권한 및 웹훅의 `customerId`·`customerLink`, 목록의 `customerId`·`service` 필터를 추가했습니다.
- 상품 응답에 읽기 전용 `linkCustomerService`를 추가했습니다.
- `entitlements:write`, `verifications:read`·`verifications:write`, `credits:read`·`credits:write`, `customers:read`·`customers:write` 권한을 추가했습니다.
- 전달·추가 상품·쿠폰·구독 변경·결제 금액 한도·전화번호 인증·본인확인·크레딧·고객 관련 오류 코드를 `PayriKnownErrorCode`에 추가했습니다.
- 오류 코드별 `details` 형태를 담은 `PayriErrorDetailsByCode` 타입과 크레딧 오류 details 별칭(`CreditInsufficientErrorDetails` 등)을 추가했습니다.
- 체크아웃 세션 생성 요청에 값이 `undefined`일 수 있는 `planId`·`interval`·`customerId`·`customerRef`·`service`를 그대로 넘길 수 있도록 타입을 고쳤습니다.
- 클라이언트·웹훅·요청 옵션의 선택 속성이 `exactOptionalPropertyTypes` 설정에서도 `undefined`를 받도록 했습니다.
- 웹훅 `secret` 배열의 빈 값(`undefined`·`null`·빈 문자열)을 건너뛰고, 사용할 시크릿이 없으면 `TypeError` 대신 `PayriWebhookError`(`INVALID_SECRET`)를 던지도록 했습니다.
- 웹훅 `payload`에 파싱한 객체를 넘기면 원문을 넘기라는 `PayriWebhookError`(`INVALID_PAYLOAD`)를 던지도록 했습니다.
- 한 호출의 재시도 대기 시간 합계를 60초로 제한했습니다.
- `PayriApiError.requestId` 설명을 PayRi API가 보내는 `X-Request-Id` 기준으로 고쳤습니다.
- 클라이언트 옵션·웹훅 옵션·오류 필드 등 공개 타입에 설명을 추가했습니다.
- 복귀 URL(`successUrl`·`cancelUrl`·`returnUrl`)은 live 키에서 결제·포털 세션도 https만 허용하고 사용자 정보가 든 주소를 거부한다는 설명을 반영했습니다.
- README에 크레딧·고객·전화번호 인증·본인확인·앱 라이선스 확인·구독 해지·환불·포털·Next.js App Router 웹훅 예제를 추가하고, 추가 상품 합산 기준·권한 재전송·구독 라이선스 유예·멱등 키 재사용·문의 시 `requestId` 안내를 넣었습니다.

## 1.0.1

- 고객별 권한을 조회하는 `entitlements` 리소스를 추가했습니다.
- `entitlement.updated`와 `plan.updated` 웹훅 이벤트 타입을 추가했습니다.
- 체크아웃 `trialDays`·`customerRef`, 구독 `passSource`·`continuableFrom` 등 최신 API 필드를 반영했습니다.
- PayRi API에서 더 이상 보내지 않는 `license.issue` 웹훅 처리(`onLicenseIssue`)와 관련 타입을 제거했습니다.

## 1.0.0

- 첫 릴리스입니다.
