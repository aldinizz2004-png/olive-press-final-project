import { isCustomerDetails, isCustomerSummary, isDashboard } from '../lib/adminGuards';
import { isOrder, isOrderDetails, isPrice, pagedOf } from '../lib/guards';
import type { CustomerSummary, Dashboard } from '../types/admin';
import type { Currency, Customer, Order, OrderDetails, OrderQuery, Paged, Price } from '../types/api';
import { jsonInit, requestAs, toQueryString } from './http';

export interface AcceptInput {
  oliveQuantityKg?: number;
  expectedOilLiters?: number;
  note?: string;
}

export const dashboardService = {
  summary: (signal?: AbortSignal): Promise<Dashboard> => requestAs(isDashboard, '/api/admin/dashboard', { signal }),
};

export const customerService = {
  list: (search: string, page: number, signal?: AbortSignal): Promise<Paged<CustomerSummary>> =>
    requestAs(pagedOf(isCustomerSummary), `/api/admin/customers${toQueryString({ search, page, pageSize: 10 })}`, { signal }),
  get: (id: number, signal?: AbortSignal): Promise<{ customer: Customer; orders: Order[] }> =>
    requestAs(isCustomerDetails, `/api/admin/customers/${id}`, { signal }),
};

export const priceService = {
  set: (currency: Currency, pricePerKg: number): Promise<Price> =>
    requestAs(isPrice, `/api/prices/${currency}`, jsonInit('PUT', { pricePerKg })),
};

export const adminOrderService = {
  list: (query: OrderQuery, signal?: AbortSignal): Promise<Paged<Order>> =>
    requestAs(pagedOf(isOrder), `/api/orders${toQueryString({ ...query })}`, { signal }),
  get: (id: number, signal?: AbortSignal): Promise<OrderDetails> =>
    requestAs(isOrderDetails, `/api/orders/${id}`, { signal }),
  accept: (id: number, input: AcceptInput): Promise<Order> =>
    requestAs(isOrder, `/api/orders/${id}/accept`, jsonInit('POST', input)),
  reject: (id: number, reason: string): Promise<Order> =>
    requestAs(isOrder, `/api/orders/${id}/reject`, jsonInit('POST', { reason: reason.trim() === '' ? null : reason.trim() })),
  start: (id: number): Promise<Order> => requestAs(isOrder, `/api/orders/${id}/start`, jsonInit('POST', {})),
  recordPressing: (id: number, actualOliveKg: number, actualOilLiters: number): Promise<Order> =>
    requestAs(isOrder, `/api/orders/${id}/pressing`, jsonInit('PUT', { actualOliveKg, actualOilLiters })),
  complete: (id: number): Promise<Order> => requestAs(isOrder, `/api/orders/${id}/complete`, jsonInit('POST', {})),
  addPayment: (id: number, amount: number, currency: Currency): Promise<Order> =>
    requestAs(isOrder, `/api/orders/${id}/payments`, jsonInit('POST', { amount, currency })),
};
