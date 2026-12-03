import type { HttpClient, PostRequestOptions } from '../internal/http-client.js';
import type {
  CancelCreditDebitParams,
  CreateCreditDebitParams,
  CreateCreditFreeDeductionParams,
  CreateCreditGrantParams,
  CreditBalance,
  CreditBalanceParams,
  CreditDebit,
  CreditDebitListParams,
  CreditDebitListResponse,
  CreditFreeDeduction,
  CreditGrant,
  CreditLedgerListParams,
  CreditLedgerListResponse,
} from '../types/credits.js';

/** 크레딧 잔액 조회를 제공합니다. */
export class CreditBalances {
  constructor(private readonly http: HttpClient) {}

  /** 고객의 크레딧 잔액을 조회합니다. */
  retrieve(params: CreditBalanceParams): Promise<CreditBalance> {
    return this.http.request({ method: 'GET', path: '/v1/credits/balance', query: { ...params } });
  }
}

/** 크레딧 차감 조회와 취소를 제공합니다. */
export class CreditDebits {
  constructor(private readonly http: HttpClient) {}

  /** 고객의 크레딧을 차감합니다. 잔액이 부족하면 402 CREDIT_INSUFFICIENT 오류가 발생합니다. */
  create(params: CreateCreditDebitParams, options?: PostRequestOptions): Promise<CreditDebit> {
    return this.http.request({
      method: 'POST',
      path: '/v1/credits/debits',
      body: params,
      idempotencyKey: options?.idempotencyKey,
    });
  }

  /** 크레딧 차감 목록을 조회합니다. */
  list(params: CreditDebitListParams): Promise<CreditDebitListResponse> {
    return this.http.request({ method: 'GET', path: '/v1/credits/debits', query: { ...params } });
  }

  /** 크레딧 차감을 조회합니다. */
  retrieve(id: string): Promise<CreditDebit> {
    return this.http.request({ method: 'GET', path: `/v1/credits/debits/${encodeURIComponent(id)}` });
  }

  /** 기록한 크레딧 차감을 취소합니다. */
  cancel(id: string, params: CancelCreditDebitParams = {}, options?: PostRequestOptions): Promise<CreditDebit> {
    return this.http.request({
      method: 'POST',
      path: `/v1/credits/debits/${encodeURIComponent(id)}/cancel`,
      body: params,
      idempotencyKey: options?.idempotencyKey,
    });
  }
}

/** 무료 크레딧 지급을 제공합니다. */
export class CreditGrants {
  constructor(private readonly http: HttpClient) {}

  /** 고객에게 무료 크레딧을 지급합니다. */
  create(params: CreateCreditGrantParams, options?: PostRequestOptions): Promise<CreditGrant> {
    return this.http.request({
      method: 'POST',
      path: '/v1/credits/grants',
      body: params,
      idempotencyKey: options?.idempotencyKey,
    });
  }
}

/** 무료 크레딧 회수를 제공합니다. */
export class CreditFreeDeductions {
  constructor(private readonly http: HttpClient) {}

  /** 고객에게 지급한 무료 크레딧을 회수합니다. */
  create(params: CreateCreditFreeDeductionParams, options?: PostRequestOptions): Promise<CreditFreeDeduction> {
    return this.http.request({
      method: 'POST',
      path: '/v1/credits/free-deductions',
      body: params,
      idempotencyKey: options?.idempotencyKey,
    });
  }
}

/** 크레딧 원장 조회를 제공합니다. */
export class CreditLedger {
  constructor(private readonly http: HttpClient) {}

  /** 크레딧 원장 목록을 조회합니다. */
  list(params: CreditLedgerListParams): Promise<CreditLedgerListResponse> {
    return this.http.request({ method: 'GET', path: '/v1/credits/ledger', query: { ...params } });
  }
}

/** 크레딧 리소스를 묶어 제공합니다. */
export class Credits {
  /** 크레딧 잔액을 조회합니다. */
  readonly balance: CreditBalances;
  /** 크레딧을 차감하고 조회·취소합니다. */
  readonly debits: CreditDebits;
  /** 무료 크레딧을 지급합니다. */
  readonly grants: CreditGrants;
  /** 무료 크레딧을 회수합니다. */
  readonly freeDeductions: CreditFreeDeductions;
  /** 크레딧 원장을 조회합니다. */
  readonly ledger: CreditLedger;

  constructor(http: HttpClient) {
    this.balance = new CreditBalances(http);
    this.debits = new CreditDebits(http);
    this.grants = new CreditGrants(http);
    this.freeDeductions = new CreditFreeDeductions(http);
    this.ledger = new CreditLedger(http);
  }
}
