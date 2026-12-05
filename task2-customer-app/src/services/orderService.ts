import { isOrder, isOrderDetails, pagedOf } from '../lib/guards';
import type { Currency, Order, OrderDetails, OrderQuery, Paged } from '../types/api';
import { jsonInit, requestAs, toQueryString } from './http';

export interface CreateOrderInput {
  oliveQuantityKg: number;
  expectedOilLiters: number;
  currency: Currency;
  notes: string;
}

export const orderService = {
  list: (query: OrderQuery, signal?: AbortSignal): Promise<Paged<Order>> =>
    requestAs(pagedOf(isOrder), `/api/orders${toQueryString({ ...query })}`, { signal }),
  get: (id: number, signal?: AbortSignal): Promise<OrderDetails> =>
    requestAs(isOrderDetails, `/api/orders/${id}`, { signal }),
  create: (input: CreateOrderInput): Promise<Order> =>
    requestAs(isOrder, '/api/orders', jsonInit('POST', { ...input, notes: input.notes.trim() === '' ? null : input.notes.trim() })),
};
