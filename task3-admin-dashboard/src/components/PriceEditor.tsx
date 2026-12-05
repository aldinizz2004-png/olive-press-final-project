import { useState } from 'react';
import type { FormEvent } from 'react';
import { useToast } from '../hooks/useToast';
import { formatDateTime, formatUnitPrice } from '../lib/format';
import { parseAmount, validatePrice } from '../lib/validation';
import { priceService } from '../services/adminService';
import { describeError } from '../services/http';
import type { Price } from '../types/api';
import { Field } from './Field';

interface PriceEditorProps {
  price: Price;
  onSaved: () => void;
}

export function PriceEditor({ price, onSaved }: PriceEditorProps) {
  const toast = useToast();
  const [text, setText] = useState(price.pricePerKg.toFixed(2));
  const [error, setError] = useState<string | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const id = `price-${price.currency}`;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const problem = validatePrice(text);
    setError(problem);
    const value = parseAmount(text);
    if (problem !== undefined || value === null || busy) return;
    setBusy(true);
    try {
      const saved = await priceService.set(price.currency, value);
      toast.success(`${saved.currency} price saved: ${formatUnitPrice(saved.pricePerKg, saved.currency)}.`);
      onSaved();
    } catch (reason) {
      setError(describeError(reason));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="card glass h-100 price-editor" onSubmit={submit} noValidate>
      <div className="card-body p-4">
        <div className="d-flex align-items-baseline justify-content-between mb-3">
          <h2 className="h4 mb-0">{price.currency}</h2>
          <span className="small text-body-secondary">Updated {formatDateTime(price.updatedAtUtc)}</span>
        </div>
        <p className="num mb-3 text-body-secondary">Current: {formatUnitPrice(price.pricePerKg, price.currency)}</p>
        <Field id={id} label={`New price per kg (${price.currency})`} error={error}>
          <input id={id} inputMode="decimal" className={`form-control${error ? ' is-invalid' : ''}`} value={text} disabled={busy} onChange={(event) => { setText(event.target.value); setError(undefined); }} />
        </Field>
        <button type="submit" className="btn btn-light rounded-pill px-4 w-100" disabled={busy}>
          {busy ? 'Saving' : `Save ${price.currency} price`}
        </button>
      </div>
    </form>
  );
}
