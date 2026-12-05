import type { AuthResponse, Currency, ExchangeRates, Order, OrderDetails, OrderStatus, Paged, PaymentStatus, Price, User } from '../types/api';

export type Guard<T> = (value: unknown) => value is T;

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const isString = (value: unknown): value is string => typeof value === 'string';
const isNullableNumber = (value: unknown): boolean => value === null || isNumber(value);
const isNullableString = (value: unknown): boolean => value === null || value === undefined || isString(value);

export const CURRENCY_CODES: readonly Currency[] = ['NIS', 'JOD', 'USD'];
export const ORDER_STATUSES: readonly OrderStatus[] = ['Pending', 'Accepted', 'Rejected', 'Processing', 'Completed'];
const PAYMENT_STATUSES: readonly PaymentStatus[] = ['Unpaid', 'PartiallyPaid', 'Paid'];

export const isCurrency = (value: unknown): value is Currency => CURRENCY_CODES.includes(value as Currency);
export const isOrderStatus = (value: unknown): value is OrderStatus => ORDER_STATUSES.includes(value as OrderStatus);

export const isProblem = (value: unknown): value is { title?: string; detail?: string; errors?: Record<string, string[]> } =>
  isRecord(value) && (isString(value.title) || isString(value.detail));

export const isUser = (value: unknown): value is User =>
  isRecord(value) && isNumber(value.id) && isString(value.fullName) && isString(value.email) &&
  isNullableString(value.phone) && (value.role === 'Customer' || value.role === 'Admin');

export const isAuthResponse = (value: unknown): value is AuthResponse =>
  isRecord(value) && isString(value.token) && isString(value.expiresAtUtc) && isUser(value.user);

export const isPrice = (value: unknown): value is Price =>
  isRecord(value) && isCurrency(value.currency) && isNumber(value.pricePerKg) && isString(value.updatedAtUtc) &&
  (value.equivalents === null || isRecord(value.equivalents));

export const isExchangeRates = (value: unknown): value is ExchangeRates =>
  isRecord(value) && isRecord(value.rates) && CURRENCY_CODES.every((code) => isNumber((value.rates as Record<string, unknown>)[code])) &&
  isString(value.lastUpdatedUtc) && typeof value.isStale === 'boolean' && isString(value.attribution) && isString(value.attributionUrl);

export const isOrder = (value: unknown): value is Order =>
  isRecord(value) && isNumber(value.id) && isNumber(value.customerId) && isString(value.customerName) &&
  isNumber(value.oliveQuantityKg) && isNumber(value.expectedOilLiters) && isCurrency(value.currency) &&
  isNumber(value.unitPricePerKg) && isNumber(value.estimatedCost) && isNullableNumber(value.actualOliveKg) &&
  isNullableNumber(value.actualOilLiters) && isNullableNumber(value.finalCost) && isOrderStatus(value.status) &&
  PAYMENT_STATUSES.includes(value.paymentStatus as PaymentStatus) && isNumber(value.amountPaid) && isString(value.createdAtUtc);

export const isOrderDetails = (value: unknown): value is OrderDetails =>
  isRecord(value) && isOrder(value.order) && isRecord(value.customer) && Array.isArray(value.history) && Array.isArray(value.payments);

export const listOf = <T>(guard: Guard<T>): Guard<T[]> => (value: unknown): value is T[] =>
  Array.isArray(value) && value.every(guard);

export const pagedOf = <T>(guard: Guard<T>): Guard<Paged<T>> => (value: unknown): value is Paged<T> =>
  isRecord(value) && Array.isArray(value.items) && value.items.every(guard) && isNumber(value.page) &&
  isNumber(value.totalCount) && isNumber(value.totalPages);
