import { PAYMENT_LABEL } from '../lib/format';
import type { OrderStatus, PaymentStatus } from '../types/api';

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`badge rounded-pill status-badge status-${status.toLowerCase()}`}>{status}</span>;
}

export function PaymentBadge({ status }: { status: PaymentStatus }) {
  return <span className={`badge rounded-pill pay-badge pay-${status.toLowerCase()}`}>{PAYMENT_LABEL[status]}</span>;
}
