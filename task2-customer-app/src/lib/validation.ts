export type OrderField = 'oliveQuantityKg' | 'expectedOilLiters' | 'currency' | 'notes';
export type AuthField = 'fullName' | 'email' | 'phone' | 'password' | 'confirmPassword';

export const LIMITS = {
  maxKg: 100000,
  notes: 500,
  password: 8,
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const parseAmount = (text: string): number | null => {
  const trimmed = text.trim();
  if (trimmed === '' || !/^\d+(\.\d+)?$/.test(trimmed)) return null;
  return Number(trimmed);
};

export interface OrderDraft {
  oliveQuantityKg: string;
  expectedOilLiters: string;
  currency: string;
  notes: string;
}

export function validateOrder(draft: OrderDraft): Partial<Record<OrderField, string>> {
  const errors: Partial<Record<OrderField, string>> = {};
  const olives = parseAmount(draft.oliveQuantityKg);
  const oil = parseAmount(draft.expectedOilLiters);

  if (olives === null) errors.oliveQuantityKg = 'Enter the olive weight in kilograms.';
  else if (olives < 1) errors.oliveQuantityKg = 'The minimum is 1 kg.';
  else if (olives > LIMITS.maxKg) errors.oliveQuantityKg = `The maximum is ${LIMITS.maxKg.toLocaleString('en-US')} kg.`;

  if (oil === null) errors.expectedOilLiters = 'Enter your estimate in liters.';
  else if (oil < 0.1) errors.expectedOilLiters = 'The estimate must be at least 0.1 L.';
  else if (olives !== null && oil > olives) errors.expectedOilLiters = 'Oil cannot be more than the olive weight.';

  if (draft.currency === '') errors.currency = 'Choose a currency.';
  if (draft.notes.length > LIMITS.notes) errors.notes = `Keep notes under ${LIMITS.notes} characters.`;
  return errors;
}

export interface RegisterDraft {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
}

export function validateRegister(draft: RegisterDraft): Partial<Record<AuthField, string>> {
  const errors: Partial<Record<AuthField, string>> = {};
  const name = draft.fullName.trim();
  if (name.length < 2 || name.length > 100) errors.fullName = 'Enter your full name (2 to 100 characters).';
  if (!EMAIL.test(draft.email.trim())) errors.email = 'Enter a valid email address.';
  if (draft.phone.trim() !== '' && !/^[+\d][\d\s-]{6,29}$/.test(draft.phone.trim())) errors.phone = 'Enter a valid phone number.';
  if (draft.password.length < LIMITS.password) errors.password = `Use at least ${LIMITS.password} characters.`;
  if (draft.confirmPassword !== draft.password) errors.confirmPassword = 'The passwords do not match.';
  return errors;
}

export function validateLogin(email: string, password: string): Partial<Record<AuthField, string>> {
  const errors: Partial<Record<AuthField, string>> = {};
  if (!EMAIL.test(email.trim())) errors.email = 'Enter a valid email address.';
  if (password === '') errors.password = 'Enter your password.';
  return errors;
}
