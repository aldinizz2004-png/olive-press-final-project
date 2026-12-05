import type { Customer, Order } from '../types/api';
import type { CustomerSummary, Dashboard } from '../types/admin';
import { isOrder, isRecord } from './guards';

const numbers = (value: Record<string, unknown>, keys: string[]): boolean => keys.every((key) => typeof value[key] === 'number');

export const isDashboard = (value: unknown): value is Dashboard =>
  isRecord(value) &&
  numbers(value, ['totalOrders', 'pendingOrders', 'acceptedOrders', 'processingOrders', 'completedOrders', 'rejectedOrders', 'totalOliveKgProcessed', 'totalOilLitersProduced']);

export const isCustomerSummary = (value: unknown): value is CustomerSummary =>
  isRecord(value) && typeof value.id === 'number' && typeof value.fullName === 'string' && typeof value.email === 'string' && typeof value.ordersCount === 'number';

export const isCustomerDetails = (value: unknown): value is { customer: Customer; orders: Order[] } =>
  isRecord(value) && isRecord(value.customer) && typeof value.customer.fullName === 'string' &&
  Array.isArray(value.orders) && value.orders.every(isOrder);
