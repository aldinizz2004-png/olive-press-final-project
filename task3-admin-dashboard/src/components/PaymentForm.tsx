import { useState } from 'react';
import type { FormEvent } from 'react';
import { useToast } from '../hooks/useToast';
import { formatMoney } from '../lib/format';
import { CURRENCY_CODES } from '../lib/guards';
import { parseAmount, roundMoney, validatePayment } from '../lib/validation';
import { adminOrderService } from '../services/adminService';
import { ApiError, describeError } from '../services/http';
import type { Currency, Order } from '../types/api';
import { Field } from './Field';

interface PaymentFormProps {
  order: Order;
  onSaved: (order: Order) => void;
}

export function PaymentForm({ order, onSaved }: PaymentFormProps) {
  const toast = useToast();
  const remaining = roundMoney((order.finalCost ?? 0) - order.amountPaid);
  const [amount, setAmount] = useState(remaining.toFixed(2));
  const [currency, setCurrency] = useState<Currency>(order.currency);
  const [error, setError] = useState<string | undefined>(undefined);
  const [currencyError, setCurrencyError] = useState<string | undefined>(undefined);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const problem = validatePayment(amount, remaining);
    const currencyProblem = currency === order.currency ? undefined : `This order is paid in ${order.currency}.`;
    setError(problem);
    setCurrencyError(currencyProblem);
    const value = parseAmount(amount);
    if (problem !== undefined || currencyProblem !== undefined || value === null) return;
    setBusy(true);
    try {
      const saved = await adminOrderService.addPayment(order.id, value, currency);
      toast.success(`Payment of ${formatMoney(value, currency)} recorded.`);
      setAmount(roundMoney((saved.finalCost ?? 0) - saved.amountPaid).toFixed(2));
      onSaved(saved);
    } catch (reason) {
      if (reason instanceof ApiError && reason.fieldErrors.amount !== undefined) setError(reason.fieldErrors.amount);
      else if (reason instanceof ApiError && reason.fieldErrors.currency !== undefined) setCurrencyError(reason.fieldErrors.currency);
      else toast.error(describeError(reason));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="payment-form">
      <p className="small text-body-secondary mb-3">Remaining balance: <strong className="text-body num">{formatMoney(remaining, order.currency)}</strong></p>
      <div className="row g-2">
        <div className="col-7">
          <Field id="payment-amount" label="Amount" error={error}>
            <input id="payment-amount" inputMode="decimal" className={`form-control${error ? ' is-invalid' : ''}`} value={amount} disabled={busy} onChange={(event) => { setAmount(event.target.value); setError(undefined); }} />
          </Field>
        </div>
        <div className="col-5">
          <Field id="payment-currency" label="Currency" error={currencyError}>
            <select id="payment-currency" className={`form-select${currencyError ? ' is-invalid' : ''}`} value={currency} disabled={busy} onChange={(event) => { setCurrency(event.target.value as Currency); setCurrencyError(undefined); }}>
              {CURRENCY_CODES.map((code) => (
                <option key={code} value={code}>{code}</option>
              ))}
            </select>
          </Field>
        </div>
      </div>
      <button type="submit" className="btn btn-light rounded-pill px-4 w-100" disabled={busy}>
        {busy ? 'Recording' : 'Record payment'}
      </button>
    </form>
  );
}
