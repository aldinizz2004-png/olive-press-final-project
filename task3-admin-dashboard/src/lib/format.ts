import type { Currency, OrderStatus, PaymentStatus } from '../types/api';

const toDate = (iso: string): Date => new Date(/[zZ]|[+-]\d{2}:\d{2}$/.test(iso) ? iso : `${iso}Z`);

export const formatMoney = (amount: number, currency: Currency): string =>
  `${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;

export const formatUnitPrice = (amount: number, currency: Currency): string =>
  `${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 })} ${currency}/kg`;

export const formatNumber = (value: number, digits = 2): string =>
  value.toLocaleString('en-US', { maximumFractionDigits: digits });

export const formatKg = (value: number): string => `${formatNumber(value)} kg`;

export const formatLiters = (value: number): string => `${formatNumber(value)} L`;

export const formatDate = (iso: string): string =>
  toDate(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

export const formatDateTime = (iso: string): string =>
  toDate(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export const PAYMENT_LABEL: Record<PaymentStatus, string> = {
  Unpaid: 'Unpaid',
  PartiallyPaid: 'Partially paid',
  Paid: 'Paid',
};

export const STATUS_HINT: Record<OrderStatus, string> = {
  Pending: 'Waiting for the press to review',
  Accepted: 'Accepted, bring the olives to the press',
  Rejected: 'Not accepted by the press',
  Processing: 'Olives are being pressed',
  Completed: 'Pressing finished',
};
