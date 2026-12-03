import type { components, operations } from '../generated/v1.js';
import type { CustomerSelector } from './common.js';

/** 크레딧 잔액 조회 옵션입니다. */
export type CreditBalanceParams = Omit<
  NonNullable<operations['CreditsV1Controller_balance']['parameters']['query']>,
  'customerId' | 'customerRef' | 'service'
> & CustomerSelector;

/** 크레딧 잔액입니다. */
export type CreditBalance = components['schemas']['V1CreditBalanceResponse'];

/** 크레딧 잔액 수량입니다. */
export type CreditBalanceAmounts = components['schemas']['V1CreditBalanceAmounts'];

/** 만료 예정 크레딧 항목입니다. */
export type CreditExpiringItem = components['schemas']['V1CreditExpiringItem'];

/** 크레딧 차감 요청입니다. */
export type CreateCreditDebitParams = Omit<
  components['schemas']['V1CreditDebitRequestDto'],
  'customerId' | 'customerRef' | 'service'
> & CustomerSelector;

/** 크레딧 차감 응답입니다. */
export type CreditDebit = components['schemas']['V1CreditDebitResponse'];

/** 크레딧 차감 상태입니다. */
export type CreditDebitStatus = CreditDebit['status'];

/** 취소로 복구한 크레딧 수량입니다. */
export type CreditRestoredAmounts = components['schemas']['V1CreditRestoredAmounts'];

/** 크레딧 차감 목록 조회 옵션입니다. */
export type CreditDebitListParams = Omit<
  NonNullable<operations['CreditsV1Controller_listDebits']['parameters']['query']>,
  'customerId' | 'customerRef' | 'service'
> & CustomerSelector;

/** 크레딧 차감 목록 응답입니다. */
export type CreditDebitListResponse = components['schemas']['V1CreditDebitPageResponse'];

/** 크레딧 차감 취소 요청입니다. */
export type CancelCreditDebitParams = components['schemas']['V1CreditCancelDebitRequestDto'];

/** 무료 크레딧 지급 요청입니다. */
export type CreateCreditGrantParams = Omit<
  components['schemas']['V1CreditGrantRequestDto'],
  'expiresAt' | 'customerId' | 'customerRef' | 'service'
> & {
  expiresAt: string | Date;
} & CustomerSelector;

/** 무료 크레딧 지급 응답입니다. */
export type CreditGrant = components['schemas']['V1CreditGrantResponse'];

/** 무료 크레딧 지급 사유입니다. */
export type CreditGrantReason = CreditGrant['reason'];

/** 무료 크레딧 회수 요청입니다. */
export type CreateCreditFreeDeductionParams = Omit<
  components['schemas']['V1CreditFreeDeductionRequestDto'],
  'customerId' | 'customerRef' | 'service'
> & CustomerSelector;

/** 무료 크레딧 회수 응답입니다. */
export type CreditFreeDeduction = components['schemas']['V1CreditFreeDeductionResponse'];

/** 크레딧 원장 조회 옵션입니다. */
export type CreditLedgerListParams = Omit<
  NonNullable<operations['CreditsV1Controller_listLedger']['parameters']['query']>,
  'customerId' | 'customerRef' | 'service'
> & CustomerSelector;

/** 크레딧 원장 항목입니다. */
export type CreditLedgerEntry = components['schemas']['V1CreditLedgerResponse'];

/** 크레딧 원장 항목 유형입니다. */
export type CreditLedgerEntryType = CreditLedgerEntry['type'];

/** 크레딧 원장 목록 응답입니다. */
export type CreditLedgerListResponse = components['schemas']['V1CreditLedgerPageResponse'];
