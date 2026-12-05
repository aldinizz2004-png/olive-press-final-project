import { useState } from 'react';
import type { FormEvent } from 'react';
import { useToast } from '../hooks/useToast';
import { formatMoney, formatUnitPrice } from '../lib/format';
import { parseAmount, roundMoney, validateQuantities } from '../lib/validation';
import type { QuantityErrors } from '../lib/validation';
import { adminOrderService } from '../services/adminService';
import { ApiError, describeError } from '../services/http';
import type { Order } from '../types/api';
import { Field } from './Field';

interface PressingFormProps {
  order: Order;
  onSaved: (order: Order) => void;
}

export function PressingForm({ order, onSaved }: PressingFormProps) {
  const toast = useToast();
  const [olives, setOlives] = useState(order.actualOliveKg?.toString() ?? '');
  const [oil, setOil] = useState(order.actualOilLiters?.toString() ?? '');
  const [errors, setErrors] = useState<QuantityErrors>({});
  const [busy, setBusy] = useState(false);
  const prefix = `pressing-${order.id}`;

  const kilograms = parseAmount(olives);
  const preview = kilograms === null ? null : roundMoney(kilograms * order.unitPricePerKg);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const found = validateQuantities(olives, oil, 0.1);
    setErrors(found);
    const kg = parseAmount(olives);
    const liters = parseAmount(oil);
    if (found.olives !== undefined || found.oil !== undefined || kg === null || liters === null) return;
    setBusy(true);
    try {
      const saved = await adminOrderService.recordPressing(order.id, kg, liters);
      toast.success(`Pressing saved for order #${order.id}.`);
      onSaved(saved);
    } catch (reason) {
      if (reason instanceof ApiError && reason.fieldErrors.actualOilLiters !== undefined) setErrors({ oil: reason.fieldErrors.actualOilLiters });
      else toast.error(describeError(reason));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="pressing-form">
      <div className="row g-2">
        <div className="col-sm-6">
          <Field id={`${prefix}-olives`} label="Actual olives received (kg)" hint={`Requested ${order.oliveQuantityKg}`} error={errors.olives}>
            <input id={`${prefix}-olives`} inputMode="decimal" className={`form-control${errors.olives ? ' is-invalid' : ''}`} value={olives} disabled={busy} onChange={(event) => { setOlives(event.target.value); setErrors({ ...errors, olives: undefined }); }} />
          </Field>
        </div>
        <div className="col-sm-6">
          <Field id={`${prefix}-oil`} label="Actual oil produced (L)" hint={`Estimate ${order.expectedOilLiters}`} error={errors.oil}>
            <input id={`${prefix}-oil`} inputMode="decimal" className={`form-control${errors.oil ? ' is-invalid' : ''}`} value={oil} disabled={busy} onChange={(event) => { setOil(event.target.value); setErrors({ ...errors, oil: undefined }); }} />
          </Field>
        </div>
      </div>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
        <p className="small mb-0 final-preview" aria-live="polite">
          <span className="text-body-secondary">Final cost at {formatUnitPrice(order.unitPricePerKg, order.currency)}: </span>
          <strong className="num">{preview === null ? '–' : formatMoney(preview, order.currency)}</strong>
        </p>
        <button type="submit" className="btn btn-light rounded-pill px-4" disabled={busy}>
          {busy ? 'Saving' : order.actualOliveKg === null ? 'Save pressing record' : 'Update pressing record'}
        </button>
      </div>
    </form>
  );
}
