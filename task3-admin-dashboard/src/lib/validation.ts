export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MAX_QUANTITY = 100000;

export const parseAmount = (text: string): number | null => {
  const trimmed = text.trim();
  if (trimmed === '' || !/^\d+(\.\d+)?$/.test(trimmed)) return null;
  return Number(trimmed);
};

export const roundMoney = (value: number): number => Math.round(value * 100) / 100;

export function validatePrice(text: string): string | undefined {
  const value = parseAmount(text);
  if (value === null) return 'Enter a price like 2.00.';
  if (value < 0.01) return 'The price must be at least 0.01.';
  if (value > MAX_QUANTITY) return 'That price is too high.';
  return undefined;
}

export interface QuantityErrors {
  olives?: string;
  oil?: string;
}

export function validateQuantities(olivesText: string, oilText: string, minOlives: number): QuantityErrors {
  const errors: QuantityErrors = {};
  const olives = parseAmount(olivesText);
  const oil = parseAmount(oilText);
  if (olives === null) errors.olives = 'Enter the weight in kilograms.';
  else if (olives < minOlives) errors.olives = `The minimum is ${minOlives} kg.`;
  else if (olives > MAX_QUANTITY) errors.olives = `The maximum is ${MAX_QUANTITY.toLocaleString('en-US')} kg.`;
  if (oil === null) errors.oil = 'Enter the oil in liters.';
  else if (oil <= 0) errors.oil = 'The oil must be more than 0.';
  else if (olives !== null && oil > olives) errors.oil = 'Oil cannot be more than the olive weight.';
  return errors;
}

export function validatePayment(text: string, remaining: number): string | undefined {
  const value = parseAmount(text);
  if (value === null) return 'Enter the amount received.';
  if (value < 0.01) return 'The amount must be at least 0.01.';
  if (value > roundMoney(remaining)) return `The remaining balance is only ${remaining.toFixed(2)}.`;
  return undefined;
}
