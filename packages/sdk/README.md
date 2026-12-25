# @payri/sdk

PayRi 결제 API, 앱 라이선스 확인, 웹훅 검증을 위한 JavaScript·TypeScript SDK입니다.

Node.js 20 이상과 브라우저·엣지 런타임에서 사용할 수 있으며 런타임 의존성이 없습니다.

## 설치

```sh
npm install @payri/sdk
```

## 구성

| 클라이언트 | 사용 위치 | 용도 |
| --- | --- | --- |
| `Payri` | 비밀 API 키를 보관하는 서버 | 상품·체크아웃·고객·주문·크레딧·구독·권한·환불 요청·라이선스 관리 |
| `PayriLicensing` | 브라우저·데스크톱 앱 | API 키 없이 제품 라이선스를 확인하고 활성화 |
| `Webhooks` | 웹훅을 받는 서버 | 원본 요청 서명 검증과 이벤트 처리 |

## 빠른 시작

서버에서 결제 세션을 만들고 응답의 `url`로 구매자를 이동시켜주세요.

```ts
import { Payri } from '@payri/sdk';

const PRODUCT_ID = 'prod_example_123';
const APP_URL = 'https://app.example.com';

export async function createCheckoutSession(userId: string) {
  const payri = new Payri({
    apiKey: process.env.PAYRI_API_KEY!,
  });

  const session = await payri.checkout.sessions.create({
    productId: PRODUCT_ID,
    customerRef: userId,
    successUrl: `${APP_URL}/checkout/success`,
    cancelUrl: `${APP_URL}/checkout/cancel`,
  });

  return { url: session.url };
}
```

API 키는 비밀 키이므로 서버 환경 변수에만 보관하고 브라우저나 앱에는 넣지 말아주세요.

상품 ID와 앱 주소는 환경 변수가 아니라 코드 상수로 둡니다.

앱 주소의 호스트는 스토어의 리디렉트 도메인에 등록해야 하며, 등록되지 않은 주소면 `RETURN_URL_NOT_ALLOWED` 오류가 발생합니다.

live 키는 HTTPS 주소만 허용하고 test 키는 `localhost`와 `127.0.0.1`의 HTTP 주소도 허용하며 사용자 정보(`user:pass@`)가 포함된 주소는 허용하지 않습니다.

`customerRef`에는 로그인한 사용자 ID를 넣어 주세요.

구독 상품이면 `planId`와 `interval`도 함께 지정해야 합니다.

## 요청 기본값

POST 요청은 `Idempotency-Key`를 자동으로 만들어 보냅니다.

재전송이 같은 요청으로 취급되어야 하는 호출(크레딧 차감, 환불 등)만 `{ idempotencyKey }`를 직접 지정해 주세요.

같은 키로 다시 보내면 24시간 동안 처음 받은 응답이 그대로 돌아오며, 4xx 오류 응답도 마찬가지입니다.

400 `VALIDATION_FAILED`, 환불이 처리 중이라는 409 오류, 5xx 오류는 저장하지 않지만 502 `PHONE_VERIFICATION_SEND_FAILED`는 저장합니다.

그래서 4xx 오류를 받고 원인을 고친 뒤(예: 크레딧 충전) 다시 보낼 때는 새 키를 사용해 주세요.

결제 세션은 30분 뒤 만료되므로 주문 ID 같은 고정 값을 결제 세션 생성의 키로 쓰지 마세요.

고정 키로 다시 만들면 만료된 세션 응답이 그대로 돌아옵니다.

`maxRetries` 기본값은 2이고 `timeoutMs` 기본값은 30000(30초)입니다.

네트워크 오류, 408·429·500·502·503·504 응답, 409 `IDEMPOTENCY_IN_PROGRESS`는 최대 `maxRetries`번 다시 보내며 `Retry-After`가 있으면 그 시간만큼 기다립니다.

POST 요청은 같은 멱등 키로 다시 보내므로 재시도 때문에 두 번 처리되지 않습니다.

한 호출에서 재시도 대기 시간의 합은 60초를 넘지 않으며, 넘게 되면 기다리지 않고 마지막 오류를 던집니다.

`timeoutMs`는 요청마다 따로 적용되므로 기본값에서는 한 호출이 최대 약 2분 30초 걸릴 수 있습니다.

웹 요청을 처리하는 중이라 오래 기다릴 수 없으면 `maxRetries: 0`으로 두고 `PayriRateLimitError`의 `retryAfterSeconds`를 보고 직접 처리해 주세요.

## 요금제와 옵션 선택

구독 상품은 `planId`와 `interval`을 함께 지정하고, 옵션 상품은 `planId`에 옵션 ID만 지정합니다.

판매 중인 옵션이 하나면 `planId`를 생략해 해당 옵션을 선택할 수 있습니다.

옵션 목록과 선택 항목은 `payri.products.retrieve()` 응답의 `pricing.plans`와 `pricing.optionAxes`에서 확인하며, 주문 당시 이름은 주문의 `planName`에서 확인합니다.

옵션 ID를 지정해 체크아웃 세션을 생성할 수 있습니다.

```ts
const session = await payri.checkout.sessions.create({
  productId: 'prod_options_123',
  planId: 'option_20gb',
});
```

체크아웃 세션 생성 요청에 `couponCode`를 지정하면 결제 화면에 쿠폰이 미리 적용되며, 구매자는 다른 쿠폰으로 바꿀 수 없습니다.

구독 상품에 쿠폰을 적용하면 자동 갱신 없이 1회권으로 결제됩니다.

`trialDays`와 `couponCode`는 함께 지정할 수 없습니다.

쿠폰이 없거나 사용할 수 없으면 세션 생성 시 `COUPON_NOT_FOUND`, `COUPON_EXPIRED` 등의 오류가 발생합니다.

```ts
await payri.checkout.sessions.create({ productId, couponCode: 'SUMMER20' });
```

## 권한 확인

서버에서 `payri.entitlements.list()`를 호출해 고객 권한을 확인해주세요.

```ts
import { Payri } from '@payri/sdk';

const payri = new Payri({ apiKey: process.env.PAYRI_API_KEY! });
const result = await payri.entitlements.list({ customerRef: 'user_123' });
const entitlements = result.data;
```

`validUntil`이 `null`이거나 현재 시각보다 뒤에 있으면 이용 가능한 것으로 판단할 수 있습니다.

권한 변경은 `entitlement.updated` 웹훅으로도 받을 수 있습니다.

## 전달 완료 기록

방금 조회한 권한(`entitlement`)에서 단건(`source.type`이 `order`)은 `deliveredAt`, 구독(`source.type`이 `subscription`)은 `usagePeriod.recordedAt`이 `null`일 때만 서버에서 `payri.entitlements.deliver()`를 호출해 주세요.

```ts
const entitlement = await payri.entitlements.retrieve('ent_sub_123');

if (entitlement.source.type === 'order') {
  if (entitlement.deliveredAt === null) {
    await payri.entitlements.deliver(entitlement.id, { note: '계정에 이용 권한을 추가했어요.' });
  }
} else if (entitlement.usagePeriod !== null && entitlement.usagePeriod.recordedAt === null) {
  await payri.entitlements.deliver(
    entitlement.id,
    { note: '계정에 이용 권한을 추가했어요.' },
    { idempotencyKey: `usage:${entitlement.id}:${entitlement.usagePeriod.start}` },
  );
}
```

만료되거나 종료된 구독 권한은 `usagePeriod`가 `null`이며, 이때 호출하면 409 `DELIVERY_NOT_ALLOWED` 오류가 발생합니다.

멱등 키는 스토어와 결제 환경(`mode`)마다 키 값으로만 구분되므로, 권한 ID 없이 이용 달 시작 시각만 쓰면 기본 구독과 추가 상품처럼 시작 시각이 같은 권한끼리 409 `IDEMPOTENCY_KEY_CONFLICT` 오류가 발생해 기록이 빠집니다.

실제 이용이 있을 때만 기록하고, 로그인이나 결제 웹훅 직후에는 기록하지 말고 이용이 시작된 달에만 호출해 주세요.

API 키에 `entitlements:write` 권한이 필요합니다.

파일·링크·라이선스 키 상품은 구매자가 받을 때 자동으로 기록되므로 이 메서드를 호출하지 마세요.

단건 상품은 처음 기록만 남기고, 구독 상품은 이용 달마다 한 번 기록합니다.

이미 기록한 단건이나 이용 달에 다시 호출하면 현재 권한을 돌려드립니다.

권한과 구독 응답의 `usagePeriod`에서 지금 이용 달의 시작(`start`)과 끝(`end`), 이 달의 기록 시각(`recordedAt`)을 확인할 수 있습니다.

상품의 환불 정책(`refundPolicy.subscription.noRefundForUsedMonths`)이 켜져 있으면 해지할 때 기록한 이용 달의 몫은 환불되지 않습니다.

연 결제 구독도 결제 금액 전체가 아니라 기록한 이용 달의 몫만 빠지며, 남은 달은 환불 정책에 따라 일할 계산해 환불됩니다.

기록 시점과 단건·구독 권한의 처리 규칙은 [권한과 이용 기록 안내](https://docs.payri.kr/developers/entitlements)를 참고해 주세요.

## 추가 상품 구독

기본 구독에 추가 상품을 연결할 수 있으며, 상품의 `addon` 설정에서 연결 대상과 최대 수량을 확인할 수 있습니다.

기본 구독에 연결된 추가 상품 구독은 `subscriptions.list({ parentSubscriptionId })`로 조회하고, 권한의 `addons`와 `quantity`로 적용된 추가 상품과 수량을 확인해 주세요.

서버에서는 `checkout.sessions.create()`에 기본 구독의 `subscriptionId`와 `quantity`를 함께 지정해 추가 상품 체크아웃을 만들 수 있으며, 이때 요금제·결제 주기·체험·쿠폰·고객 필드는 보낼 수 없습니다.

```ts
await payri.checkout.sessions.create({
  productId: 'prod_addon_123',
  subscriptionId: 'sub_123',
  quantity: 2,
  successUrl: `${APP_URL}/checkout/success`,
  cancelUrl: `${APP_URL}/checkout/cancel`,
});
```

`subscriptionId` 없이 추가 상품 체크아웃을 만들면 `ADDON_REQUIRES_SUBSCRIPTION` 오류가 발생하며, 수량 변경은 구매자 포털에서 해 주세요.

기본 구독 권한의 `addons`에는 끝난 추가 상품도 `status`와 함께 남으므로, 이용 한도를 합산할 때는 `status`가 `active`나 `past_due`인 항목의 `quantity`만 더해 주세요.

`entitlement.updated` 웹훅에도 `addons`가 담기며, 추가 상품이 바뀌면 기본 구독 권한도 다시 전송됩니다.

기본 구독 권한의 `updatedAt`은 추가 상품이 바뀐 시각도 반영하므로, 같은 권한 ID로 저장해 둔 값보다 이전이면 반영하지 마세요.

```ts
const entitlement = await payri.entitlements.retrieve('ent_sub_123');
const addonQuantity = entitlement.addons
  .filter((addon) => addon.status === 'active' || addon.status === 'past_due')
  .reduce((total, addon) => total + addon.quantity, 0);
```

## 고객

`payri.customers.create({ customerRef: userId, email })`로 고객을 만든 뒤 응답의 `id`(`cus_…`)를 저장해 체크아웃·크레딧 요청의 `customerId`로 사용해 주세요.

외부 ID 없이 고객을 만들면 PayRi 고객 ID로 관리하며, 한 숍에서 여러 서비스의 사용자 ID가 겹칠 때는 `service`를 구분자로 사용하고 반드시 `customerRef`와 함께 전달해 주세요.

체크아웃과 크레딧 요청에는 `customerId`와 `customerRef` 중 하나만 지정해야 하며, 둘 다 보내면 `CUSTOMER_ID_AND_REF_CONFLICT` 오류가 발생합니다.

`payri.customers.update()`는 수정 가능한 값을 `null`로 보내 지울 수 있고, `customerRef`는 비어 있을 때 한 번만 설정할 수 있으며 `service`는 변경할 수 없습니다(`CUSTOMER_REF_IMMUTABLE`).

이메일·전화번호·외부 ID가 이미 사용 중이면 409 `CUSTOMER_EMAIL_TAKEN`, `CUSTOMER_PHONE_TAKEN`, `CUSTOMER_REF_TAKEN` 오류가 발생합니다.

이 오류의 `details.customerId`에는 이미 해당 값을 사용하는 고객 ID가 담기며, 동시에 요청이 들어와 충돌한 경우에는 값이 포함되지 않을 수 있습니다.

주문·구독·권한의 `customerLink`는 고객 연결 방식을 `assigned`(직접 지정), `verified_email`(인증된 이메일), `email`(입력한 이메일)로 구분하며 연결 정보가 없으면 `null`입니다.

주문·구독·권한 목록은 `customerId` 필터로 조회할 수 있습니다.

API 키에는 `customers:read`와 `customers:write` 권한이 필요하며 기존 키에 이 권한이 자동으로 추가되지는 않습니다.

```ts
import { Payri } from '@payri/sdk';

const USER_ID = 'user_123';
const EMAIL = 'buyer@example.com';
const PRODUCT_ID = 'prod_example_123';
const APP_URL = 'https://app.example.com';
const payri = new Payri({ apiKey: process.env.PAYRI_API_KEY! });
const customer = await payri.customers.create({ customerRef: USER_ID, email: EMAIL });
const session = await payri.checkout.sessions.create({
  productId: PRODUCT_ID,
  customerId: customer.id,
  successUrl: `${APP_URL}/checkout/success`,
  cancelUrl: `${APP_URL}/checkout/cancel`,
});
```

## 크레딧

크레딧 상품은 `customerId` 또는 `customerRef`를 지정한 체크아웃 세션으로 판매하며, 결제한 수량은 주문의 `creditQuantity`에서 확인해 주세요.

고객을 지정하지 않으면 `CREDIT_CUSTOMER_REF_REQUIRED` 오류가 발생합니다.

크레딧 한도 오류는 `CREDIT_LIMIT_EXCEEDED`이며 한도 기준은 [크레딧 안내](https://docs.payri.kr/developers/credits)를 참고해 주세요.

고객이 크레딧을 사용할 때는 서버에서 `payri.credits.debits.create()`를 호출해 차감해 주세요.

```ts
// 작업 시작 시 작업 기록에 저장해 둔 시도 ID입니다. 재전송에는 같은 값을 씁니다.
const attemptId = `${generation.id}:${generation.attempt}`;

await payri.credits.debits.create({
  productId: 'prod_credits_123',
  customerRef: 'user_123',
  credits: 10,
  description: '이미지 생성',
  reference: attemptId,
}, { idempotencyKey: attemptId });
```

크레딧 사용 순서와 한도 규칙은 [크레딧 안내](https://docs.payri.kr/developers/credits)를 참고해 주세요.

차감 요청이 네트워크 오류나 타임아웃으로 실패하면 같은 시도 ID로 다시 보내 주세요.

새 ID를 쓰면 이중 차감될 수 있습니다.

`generation`은 이미지 생성 서비스의 작업 기록이며, `attempt`는 작업을 다시 하거나 4xx 오류를 받은 뒤 다시 보낼 때만 늘립니다.

차감은 됐는데 서비스 작업(예: 이미지 생성)이 실패해 `payri.credits.debits.cancel()`한 뒤 작업을 다시 할 때와, 4xx 오류(예: 402 `CREDIT_INSUFFICIENT`)를 받고 원인을 고친 뒤(충전 등) 다시 보낼 때만 새 시도 ID를 사용해 주세요.

같은 시도 ID로 다시 보내면 24시간 동안 처음 받은 오류가 그대로 돌아옵니다.

취소된 차감도 같은 `reference`를 사용하면 409 `CREDIT_DEBIT_DUPLICATE_REFERENCE` 오류가 발생합니다.

409 오류에서는 `error.details.debitId`로 `payri.credits.debits.retrieve()`를 호출해 상태가 `cancelled`인지 확인해 주세요.

409 `IDEMPOTENCY_IN_PROGRESS` 오류가 계속 오면 처리는 끝났지만 응답 저장이 실패해 같은 키가 24시간 동안 이 상태로 남은 것입니다.

이때는 아래 코드로 차감이 기록됐는지 확인해 그 결과를 사용해 주세요.

```ts
const { data } = await payri.credits.debits.list({ productId, customerRef, reference: attemptId });
```

잔액이 부족하면 잔액을 변경하지 않고 402 `CREDIT_INSUFFICIENT` 오류가 발생하며, `details.available`에 현재 사용할 수 있는 수량이 담깁니다.

충전한 뒤 다시 차감할 때는 `attempt`를 늘린 새 시도 ID를 사용해 주세요.

```ts
import { PayriApiError, type CreditInsufficientErrorDetails } from '@payri/sdk';

// 작업 시작 시 작업 기록에 저장해 둔 시도 ID입니다. 재전송에는 같은 값을 씁니다.
const attemptId = `${generation.id}:${generation.attempt}`;

try {
  await payri.credits.debits.create({
    productId,
    customerRef,
    credits: 10,
    reference: attemptId,
  }, { idempotencyKey: attemptId });
} catch (error) {
  if (error instanceof PayriApiError && error.code === 'CREDIT_INSUFFICIENT') {
    const { available } = error.details as CreditInsufficientErrorDetails;
    console.log(available);
  }
  if (error instanceof PayriApiError) console.error(error.code, error.requestId);
}
```

오류 코드별 `details` 형태는 `PayriErrorDetailsByCode` 타입에서 확인할 수 있습니다.

PayRi에 문의할 때는 `error.requestId` 값을 함께 알려 주세요.

잔액은 `payri.credits.balance.retrieve({ productId, customerId })` 또는 `payri.credits.balance.retrieve({ productId, customerRef, service })`로 조회해 주세요.

차감 확정과 취소 규칙은 [크레딧 안내](https://docs.payri.kr/developers/credits)를 참고해 주세요.

무료 크레딧은 `payri.credits.grants.create()`로 지급해 주세요.

무료 크레딧의 만료와 사유 코드 규칙은 [크레딧 안내](https://docs.payri.kr/developers/credits)를 참고해 주세요.

무료 크레딧 회수에는 `payri.credits.freeDeductions.create()`를 사용하고 원장은 `payri.credits.ledger.list({ productId, customerId })` 또는 `payri.credits.ledger.list({ productId, customerRef, service })`로 조회해 주세요.

API 키에는 조회를 위한 `credits:read` 권한과 차감·취소·지급·회수를 위한 `credits:write` 권한이 필요합니다.

## 체험 구독

상품에 설정된 체험은 `products.retrieve()` 응답의 `trial`에서 확인할 수 있습니다. 서버에서 고객 이메일과 `customerRef` 또는 `customerId`를 지정해 체험을 시작해 주세요. `trialDays`를 직접 지정하면 1~30일 정수로 설정하고, `metadata`에는 문자열 값만 넣을 수 있습니다.

```ts
const trialSubscription = await payri.subscriptions.startTrial({
  productId,
  planId: 'plan_basic',
  interval: 'monthly',
  customerRef,
  customer: { email: 'buyer@example.com', name: '홍길동' },
  metadata: { campaign: 'fall' },
}, { idempotencyKey: `trial:${customerRef}:${productId}` });
```

체험을 유료 구독으로 이어갈 때는 해당 구독으로 `continue` 포털 세션을 만들고 응답의 `url`로 이동시켜 주세요.

```ts
export async function createTrialContinuePortalUrl(trialSubscriptionId: string) {
  const portal = await payri.portalSessions.create({
    subscriptionId: trialSubscriptionId,
    flow: 'continue',
    returnUrl: `${APP_URL}/account`,
  });
  return portal.url;
}
```

`flow`는 `plan`, `continue`, `payment_method` 중 하나이며, 지정할 때는 `subscriptionId`가 필요합니다. `continue`는 이어가기 가능한 체험 또는 쿠폰 1회권에서 사용할 수 있습니다.

## 구독 관리와 환불

구매자가 플랜·결제 수단을 바꾸거나 해지하도록 하려면 서버에서 포털 세션을 만들고 응답의 `url`로 이동시켜 주세요.

```ts
export async function createPortalUrl(subscriptionId: string) {
  const portal = await payri.portalSessions.create({
    subscriptionId,
    returnUrl: `${APP_URL}/account`,
  });
  return portal.url;
}
```

`buyerEmail`로 만든 포털에서는 그 이메일의 구독을 모두 관리할 수 있으므로, 가능하면 `subscriptionId`를 사용하고 `buyerEmail`에는 서비스에서 인증한 이메일만 넣어 주세요.

셀러가 직접 해지할 때는 `subscriptions.cancelPreview()`로 환불 예정 금액을 확인한 뒤 `subscriptions.cancel()`을 호출해 주세요.

```ts
const preview = await payri.subscriptions.cancelPreview(subscriptionId);

if (preview.immediate.blockedReason === null) {
  console.log(preview.immediate.refundAmount, preview.periodEnd.effectiveAt);
}

const canceled = await payri.subscriptions.cancel(subscriptionId, { timing: 'period_end' });
```

`timing`이 `period_end`이면 이번 결제 주기가 끝날 때 해지하고, `immediate`이면 바로 해지하면서 환불 정책에 따라 환불합니다.

즉시 해지할 수 없으면 `preview.immediate.blockedReason`에 이유가 담깁니다.

기간 종료 해지를 예약했다가 취소하려면 `subscriptions.resume()`을 호출해 주세요.

```ts
await payri.subscriptions.resume(subscriptionId, { idempotencyKey: `resume:${subscriptionId}` });
```

API나 콘솔에서 셀러가 예약한 해지만 취소할 수 있습니다.

구매자가 직접 예약한 해지, 체험과 1회권의 자동 종료, 기본 구독을 따라 예약된 추가 상품 해지, 결제가 밀린 구독은 취소할 수 없으며 `SELLER_RESUME_NOT_ALLOWED` 오류가 발생합니다.

해지를 취소하면 구매자에게 재개 메일이 가고 `subscription.updated` 웹훅의 `change.kind`가 `cancel_resumed`로 옵니다.

환불하기 전에 `orders.refundPreview()`로 환불할 수 있는지와 최대 금액을 확인할 수 있습니다.

```ts
const refundPreview = await payri.orders.refundPreview(orderId);
if (refundPreview.refundable) {
  console.log(refundPreview.maxRefundAmount);
} else {
  console.log(refundPreview.errorCode);
}
```

환불할 수 없으면 `errorCode`에 `orders.refund()`가 낼 오류 코드가 담깁니다.

크레딧 주문은 `partialAllowed`가 `false`이므로 계산된 금액 그대로만 환불되며, 계산 내역은 `credit`에서 확인할 수 있습니다.

주문 환불은 `orders.refund()`로 요청하며 `amount`를 생략하면 전액을 환불합니다.

```ts
await payri.orders.refund(
  orderId,
  { amount: 5000, reason: '일부 기능 미제공' },
  { idempotencyKey: `refund:${refundId}` },
);
```

`refundId`는 서비스에서 환불 건마다 만든 ID이며, 재전송으로 두 번 환불되지 않도록 멱등 키에 사용합니다.

구매자의 환불 요청은 `refundRequests.list()`와 `retrieve()`로 확인하고 `approve()`, `reject()`, `hold()`로 처리해 주세요.

```ts
const refundRequest = await payri.refundRequests.retrieve(refundRequestId);

if (shouldApprove(refundRequest)) {
  await payri.refundRequests.approve(refundRequest.id);
} else {
  await payri.refundRequests.reject(refundRequest.id, { reason: '이미 제공을 마친 상품이에요.' });
}
```

API 키에는 해지 미리보기에 `subscriptions:read`, 해지와 포털 세션에 `subscriptions:write`, 환불 요청 조회에 `refunds:read`, 주문 환불과 환불 요청 처리에 `refunds:write` 권한이 필요합니다.

즉시 해지로 추가 상품을 포함한 환불이 발생하면 `refunds:write` 권한도 필요합니다.

해지·환불 계산 규칙은 [구독 API 안내](https://docs.payri.kr/developers/rest-api/subscriptions)와 [환불 API 안내](https://docs.payri.kr/developers/rest-api/refunds), 포털은 [포털 세션 안내](https://docs.payri.kr/developers/rest-api/portal-sessions)를 참고해 주세요.

## 웹훅 받기

Next.js App Router에서 `Webhooks.createHandler()`로 서명을 확인하고 이벤트를 처리해 주세요.

`app/api/payri/webhook/route.ts`에 다음 코드를 추가해 주세요.

```ts
import { Webhooks, type PayriWebhookEvent } from '@payri/sdk';

const apiKey = process.env.PAYRI_API_KEY!;
const expectedMode = apiKey.startsWith('pyr_live_')
  ? 'live'
  : apiKey.startsWith('pyr_test_')
    ? 'test'
    : undefined;

const onEvent = async (event: PayriWebhookEvent) => {
  if (expectedMode === undefined || event.mode !== expectedMode) {
    throw new Error('Webhook mode does not match API key.');
  }
  // event.id로 중복을 거르고 event.type별로 처리합니다.
};

const handler = Webhooks.createHandler({
  secret: process.env.PAYRI_WEBHOOK_SECRET!,
  onEvent,
});

export async function POST(request: Request) {
  try {
    return await handler(request);
  } catch (error) {
    console.error('PayRi webhook handler failed', error);
    return new Response(null, { status: 500 });
  }
}
```

모드가 다른 이벤트를 처리하면 테스트 이벤트로 운영 데이터가 바뀔 수 있으므로 500으로 거절합니다.

요청 본문은 SDK가 `request.text()`로 읽으므로 직접 읽지 마세요.

`Webhooks.constructEvent()`나 `Webhooks.handle()`을 직접 호출할 때는 `payload`에 JSON으로 파싱하기 전의 요청 본문 원문(문자열 또는 `Uint8Array`)을 넘겨 주세요.

파싱한 객체를 넘기면 `PayriWebhookError`(`INVALID_PAYLOAD`)가 발생합니다.

시크릿을 교체할 때는 `secret`에 `[process.env.PAYRI_WEBHOOK_SECRET!, process.env.PAYRI_WEBHOOK_SECRET_PREVIOUS]` 배열을 전달해 주세요.

배열의 빈 값(`undefined`, `null`, 빈 문자열)은 건너뛰며, 사용할 수 있는 시크릿이 하나도 없으면 `PayriWebhookError`(`INVALID_SECRET`)가 발생합니다.

교체가 끝나면 `PAYRI_WEBHOOK_SECRET_PREVIOUS`를 지워 주세요.

## 전화번호 인증과 본인확인

전화번호 인증은 SMS 인증번호를 발송한 뒤 `check()`로 확인해 주세요.

Firebase 채널은 `check()`로 확인할 수 없습니다.

전화번호 인증과 본인확인의 `service`에는 콘솔의 인증 그룹에서 만든 키를 넣어 주세요.

등록하지 않은 값을 보내면 400 `VERIFICATION_SERVICE_NOT_REGISTERED` 오류가 발생하며, `service`를 생략하면 스토어 전체 범위로 처리합니다.

```ts
import { PayriApiError, type PayriErrorDetailsByCode } from '@payri/sdk';

const phone = await payri.phoneVerifications.create({
  phone: '01012345678',
  service: 'course',
});

try {
  // test 키의 인증번호는 항상 000000이며, live 키에서는 사용자가 입력한 인증번호를 넣어 주세요.
  const result = await payri.phoneVerifications.check(phone.id, { code: '000000' });
  if (result.status === 'verified') {
    // result.phone이 가입 세션에서 요청한 번호와 같은지 비교한 뒤 가입을 완료합니다.
  }
} catch (error) {
  if (error instanceof PayriApiError && error.code === 'PHONE_VERIFICATION_CODE_INVALID') {
    const { attemptsLeft } = error.details as PayriErrorDetailsByCode['PHONE_VERIFICATION_CODE_INVALID'];
    console.log(attemptsLeft > 0 ? `인증번호가 틀렸어요. ${attemptsLeft}번 더 입력할 수 있어요.` : '인증을 새로 시작해 주세요.');
  } else {
    throw error;
  }
}
```

인증번호가 틀리면 400 `PHONE_VERIFICATION_CODE_INVALID` 오류가 발생하며, 남은 확인 횟수는 `details.attemptsLeft`에 담깁니다.

`attemptsLeft`가 0이면 인증이 실패 처리되므로 인증을 새로 시작해 주세요.

서버에서 가입 세션과 인증 ID(`phone.id`)를 묶어 두고, `check()` 응답의 `status`가 `verified`이며 `phone`(E.164 형식)이 세션에서 요청한 번호를 같은 형식으로 바꾼 값과 같을 때만 가입을 완료해 주세요.

해외 번호는 `returnUrl`을 전달하고 응답의 `url`로 이동시켜 주세요.

```ts
export async function startOverseasPhoneVerification(phoneNumber: string) {
  const overseas = await payri.phoneVerifications.create({
    phone: phoneNumber,
    returnUrl: `${APP_URL}/phone-verification/return`,
    service: 'course',
  });
  return overseas.url;
}
```

인증을 마치면 `returnUrl`에 `verificationId`와 `status` 쿼리가 붙어 돌아오며, 쿼리 값을 그대로 믿지 말고 서버에서 `payri.phoneVerifications.retrieve()`로 `status`가 `verified`인지 확인해 주세요.

`returnUrl`은 스토어에 등록한 리디렉트 호스트(하위 도메인 포함)의 주소만 사용할 수 있으며 live 키는 HTTPS 주소만 허용합니다.

test 키는 `localhost`와 `127.0.0.1`의 http 주소도 사용할 수 있습니다.

`returnUrl`에 사용자 정보(`user:pass@`)를 포함할 수 없습니다.

본인확인은 `identityVerifications.create()`로 시작해 응답의 `url`로 이동시키고, 돌아온 뒤 `retrieve()`로 결과를 확인해 주세요.

필요한 항목만 `fields`에 지정해 주세요.

```ts
export async function startIdentityVerification(session: LoginSession) {
  const verification = await payri.identityVerifications.create({
    returnUrl: `${APP_URL}/identity-verification/return`,
    fields: ['isAdult'],
    service: 'course',
  });
  session.identityVerificationId = verification.id;
  return verification.url;
}

export async function finishIdentityVerification(session: LoginSession, returnedUrl: URL) {
  const verificationId = returnedUrl.searchParams.get('verificationId');
  if (verificationId === null || verificationId !== session.identityVerificationId) return null;

  const identity = await payri.identityVerifications.retrieve(verificationId);
  return identity.status === 'verified' ? identity.result : null;
}
```

`returnUrl`로 돌아올 때 `verificationId`와 `status` 쿼리가 붙으며, `status`는 사용자가 바꿀 수 있으므로 세션에 저장한 ID와 `verificationId`가 같은지 확인하고 조회 응답의 `status`가 `verified`일 때만 결과를 사용해 주세요.

`returnUrl`은 스토어에 등록한 리디렉트 호스트와 그 하위 도메인의 주소만 사용할 수 있으며 live 키는 HTTPS 주소만 허용합니다.

test 키는 `localhost`와 `127.0.0.1`의 http 주소도 사용할 수 있습니다.

주소 형식·프로토콜이 잘못되거나 사용자 정보가 들어 있으면 `IDENTITY_VERIFICATION_RETURN_URL_INVALID`, 등록되지 않은 호스트면 `RETURN_URL_NOT_ALLOWED` 오류가 발생합니다.

`fields`를 생략해도 동일인 확인값인 `subjectId`는 받을 수 있습니다.

본인확인 상태가 `verified`가 아니면 `result`, `subjectId`, `firstSeen`은 모두 `null`입니다.

만 14세 미만은 본인확인에 실패하며 조회 응답과 웹훅의 `failedReason`이 `underage`입니다.

`Webhooks.constructEvent()`에서 `verification.completed`와 `verification.failed` 이벤트를 확인하고, `event.data.kind` 값으로 전화번호 인증과 본인확인 데이터를 구분해 주세요.

```ts
import { Webhooks } from '@payri/sdk';

const event = await Webhooks.constructEvent({
  payload: rawBody,
  headers: request.headers,
  secret: process.env.PAYRI_WEBHOOK_SECRET!,
});

if (event.type === 'verification.completed' || event.type === 'verification.failed') {
  const subject = event.data.kind === 'phone' ? event.data.phone : event.data.subjectId;
  console.log(subject);
}
```

인증 이벤트는 전체 상품 웹훅과, `service` 인증 그룹에 연결된 상품을 하나라도 고른 웹훅으로 전달되며 `service`가 없는 인증은 전체 상품 웹훅으로만 전달됩니다.

## 앱 라이선스 확인

브라우저와 데스크톱 앱에서는 API 키 없이 `PayriLicensing`으로 라이선스를 활성화하고 확인해 주세요.

```ts
import { PayriLicensing, type LicenseAppActivation, type LicenseCheckResult } from '@payri/sdk';

const licensing = new PayriLicensing({ productId: 'prod_app_123' });

function isLicensed(
  result: LicenseCheckResult,
): result is LicenseCheckResult & { activation: LicenseAppActivation } {
  return result.status === 'active'
    && result.mode === 'live'
    && result.activation !== null
    && result.activation.deactivatedAt === null;
}

// 처음 실행할 때 입력받은 키로 활성화하고 activation.id를 저장합니다.
const activated = await licensing.activate({ key: licenseKey, label: deviceName });

if (isLicensed(activated)) {
  await saveActivationId(activated.activation.id);
}

// 다음 실행부터는 저장한 activation.id를 함께 보내 확인합니다.
const verified = await licensing.verify({ key: licenseKey, activationId: savedActivationId });
const allowed = isLicensed(verified);
```

`status`가 `active`이고 `mode`가 `live`이며 `activation`이 있고 `activation.deactivatedAt`이 `null`일 때만 기능을 허용해 주세요.

test 키로 발급한 라이선스는 `mode`가 `test`이므로 배포한 앱에서는 허용하지 마세요.

구독으로 발급한 라이선스의 `expiresAt`은 구독 권한의 유효 종료 시각을 따르며, 결제 실패 유예 시간(상품 설정, 기본 72시간)을 포함합니다.

유예 중 라이선스의 `status`는 `active`이며, 셀러가 만료를 더 늦췄으면 `expiresAt`은 그 시각입니다.

활성화 한도가 차면 `activate()`가 `status: 'active'`와 `activation: null`을 돌려주므로, 다른 기기에서 `deactivate()`로 해제한 뒤 다시 활성화하도록 안내해 주세요.

`activate()`는 호출할 때마다 활성화를 새로 만들므로 타임아웃 뒤 다시 호출하면 활성화 한도를 하나 더 쓸 수 있으며, SDK는 `activate()`를 자동으로 다시 보내지 않습니다.

`verify()`에 저장한 `activationId`를 함께 보내야 응답의 `activation`이 채워집니다.

해제된 기기의 `activationId`로 `verify()`를 호출하면 `status`가 `deactivated`이고 `activation.deactivatedAt`에 해제 시각이 담깁니다.

SDK는 응답 서명과 함께 응답이 보낸 요청의 동작·상품·키·기기에 대한 것인지도 확인합니다.

검증에 실패하면 `PayriLicenseSignatureError`가 발생하며 이때는 기능을 허용하지 마세요.

응답이 요청과 일치하지 않으면 오류의 `reason`은 `REQUEST_MISMATCH`입니다.

자세한 내용은 [라이선스 안내](https://docs.payri.kr/developers/licensing)를 참고해 주세요.

## 문서

자세한 사용법은 [JavaScript SDK 안내](https://docs.payri.kr/developers/sdk/js)와 [PayRi 개발자 문서](https://docs.payri.kr)를 참고해주세요.

## 라이선스

Apache-2.0
