import type { HttpClient, PostRequestOptions } from '../internal/http-client.js';
import type {
  CreateCustomerParams,
  Customer,
  CustomerListParams,
  CustomerListResponse,
  UpdateCustomerParams,
} from '../types/customers.js';

/** 고객 목록과 정보를 관리합니다. */
export class Customers {
  constructor(private readonly http: HttpClient) {}

  /** 고객 목록을 조회합니다. */
  list(params: CustomerListParams = {}): Promise<CustomerListResponse> {
    return this.http.request({ method: 'GET', path: '/v1/customers', query: { ...params } });
  }

  /** 고객을 생성합니다. */
  create(params: CreateCustomerParams = {}, options?: PostRequestOptions): Promise<Customer> {
    return this.http.request({
      method: 'POST',
      path: '/v1/customers',
      body: params,
      idempotencyKey: options?.idempotencyKey,
    });
  }

  /** 고객을 조회합니다. */
  retrieve(id: string): Promise<Customer> {
    return this.http.request({ method: 'GET', path: `/v1/customers/${encodeURIComponent(id)}` });
  }

  /** 고객 정보를 수정합니다. */
  update(id: string, params: UpdateCustomerParams): Promise<Customer> {
    return this.http.request({
      method: 'PATCH',
      path: `/v1/customers/${encodeURIComponent(id)}`,
      body: params,
    });
  }
}
