export type Currency = 'NIS' | 'JOD' | 'USD';
export type Role = 'Customer' | 'Admin';
export type OrderStatus = 'Pending' | 'Accepted' | 'Rejected' | 'Processing' | 'Completed';
export type PaymentStatus = 'Unpaid' | 'PartiallyPaid' | 'Paid';

export interface User {
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  role: Role;
}

export interface AuthResponse {
  token: string;
  expiresAtUtc: string;
  user: User;
}

export interface Price {
  currency: Currency;
  pricePerKg: number;
  updatedAtUtc: string;
  equivalents: Partial<Record<Currency, number>> | null;
}

export interface ExchangeRates {
  baseCurrency: string;
  rates: Record<Currency, number>;
  lastUpdatedUtc: string;
  nextUpdateUtc: string | null;
  isStale: boolean;
  attribution: string;
  attributionUrl: string;
}

export interface Order {
  id: number;
  customerId: number;
  customerName: string;
  customerEmail: string;
  oliveQuantityKg: number;
  expectedOilLiters: number;
  currency: Currency;
  unitPricePerKg: number;
  exchangeRateUsed: number;
  estimatedCost: number;
  actualOliveKg: number | null;
  actualOilLiters: number | null;
  finalCost: number | null;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  amountPaid: number;
  notes: string | null;
  rejectionReason: string | null;
  createdAtUtc: string;
  updatedAtUtc: string;
}

export interface StatusEntry {
  status: OrderStatus;
  note: string | null;
  changedAtUtc: string;
}

export interface PaymentRecord {
  id: number;
  amount: number;
  currency: Currency;
  paidAtUtc: string;
}

export interface Customer {
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  createdAtUtc: string;
}

export interface OrderDetails {
  order: Order;
  customer: Customer;
  history: StatusEntry[];
  payments: PaymentRecord[];
}

export interface Paged<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface OrderQuery {
  page?: number;
  pageSize?: number;
  status?: OrderStatus;
  from?: string;
  to?: string;
  search?: string;
  sortBy?: 'createdAt' | 'status' | 'id';
  sortDir?: 'asc' | 'desc';
}

export type LoadStatus = 'loading' | 'ready' | 'error';

export type FieldErrors<K extends string> = Partial<Record<K, string>>;

export interface Notice {
  id: number;
  text: string;
  tone: 'success' | 'error';
}
