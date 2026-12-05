import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { AsyncView } from '../components/AsyncView';
import { Field } from '../components/Field';
import { PageHeader } from '../components/PageHeader';
import { useAsync } from '../hooks/useAsync';
import { useToast } from '../hooks/useToast';
import { formatMoney, formatUnitPrice } from '../lib/format';
import { CURRENCY_CODES, isCurrency } from '../lib/guards';
import { LIMITS, parseAmount, validateOrder } from '../lib/validation';
import type { OrderDraft, OrderField } from '../lib/validation';
import { catalogService } from '../services/catalogService';
import { ApiError, describeError } from '../services/http';
import { orderService } from '../services/orderService';
import type { FieldErrors } from '../types/api';

const EMPTY: OrderDraft = { oliveQuantityKg: '', expectedOilLiters: '', currency: 'NIS', notes: '' };

export function CreateOrderPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const prices = useAsync((signal) => catalogService.prices(signal), []);
  const [draft, setDraft] = useState<OrderDraft>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors<OrderField>>({});
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);

  const price = prices.data?.find((item) => item.currency === draft.currency);
  const kilograms = parseAmount(draft.oliveQuantityKg);
  const estimate = price !== undefined && kilograms !== null ? Math.round(kilograms * price.pricePerKg * 100) / 100 : null;

  const change = (field: keyof OrderDraft, value: string) => {
    setDraft((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => ({ ...previous, [field]: undefined }));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const found = validateOrder(draft);
    setErrors(found);
    setFailure('');
    const olives = parseAmount(draft.oliveQuantityKg);
    const oil = parseAmount(draft.expectedOilLiters);
    if (Object.keys(found).length > 0 || olives === null || oil === null || !isCurrency(draft.currency)) return;

    setBusy(true);
    try {
      const order = await orderService.create({ oliveQuantityKg: olives, expectedOilLiters: oil, currency: draft.currency, notes: draft.notes });
      toast.success(`Order #${order.id} was submitted.`);
      navigate(`/orders/${order.id}`);
    } catch (reason) {
      if (reason instanceof ApiError) setErrors(reason.fieldErrors);
      setFailure(describeError(reason));
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="New pressing order" text="Tell us about your olives. You will see the estimated cost before you submit." />
      <AsyncView status={prices.status} error={prices.error} onRetry={prices.reload} loadingLabel="Loading prices">
        <form className="row g-3" onSubmit={submit} noValidate>
          <div className="col-lg-7">
            <section className="card glass h-100">
              <div className="card-body p-4">
                <div className="row g-3">
                  <div className="col-sm-6">
                    <Field id="order-olives" label="Olive quantity (kg)" error={errors.oliveQuantityKg}>
                      <input id="order-olives" inputMode="decimal" className={`form-control${errors.oliveQuantityKg ? ' is-invalid' : ''}`} placeholder="e.g. 450" value={draft.oliveQuantityKg} disabled={busy} onChange={(event) => change('oliveQuantityKg', event.target.value)} />
                    </Field>
                  </div>
                  <div className="col-sm-6">
                    <Field id="order-oil" label="Expected oil (liters)" hint="Estimate" error={errors.expectedOilLiters}>
                      <input id="order-oil" inputMode="decimal" className={`form-control${errors.expectedOilLiters ? ' is-invalid' : ''}`} placeholder="e.g. 80" value={draft.expectedOilLiters} disabled={busy} onChange={(event) => change('expectedOilLiters', event.target.value)} />
                    </Field>
                  </div>
                </div>
                <p className="small text-body-secondary mt-n1 mb-3">The expected oil is only your estimate. The press records the actual amount after pressing.</p>
                <fieldset className="mb-3">
                  <legend className="form-label small text-body-secondary mb-2 fs-6">Payment currency</legend>
                  <div className="d-flex flex-wrap gap-2" role="radiogroup">
                    {CURRENCY_CODES.map((code) => (
                      <label key={code} className={`btn btn-sm rounded-pill px-3 ${draft.currency === code ? 'btn-light' : 'btn-outline-light'}`}>
                        <input type="radio" name="currency" value={code} className="visually-hidden" checked={draft.currency === code} disabled={busy} onChange={() => change('currency', code)} />
                        {code}
                      </label>
                    ))}
                  </div>
                  <div className="invalid-feedback d-block field-error">{errors.currency}</div>
                </fieldset>
                <Field id="order-notes" label="Notes" hint={`${draft.notes.length} / ${LIMITS.notes}`} error={errors.notes}>
                  <textarea id="order-notes" rows={3} className={`form-control${errors.notes ? ' is-invalid' : ''}`} placeholder="Olive variety, preferred day, anything we should know" value={draft.notes} disabled={busy} onChange={(event) => change('notes', event.target.value)} />
                </Field>
              </div>
            </section>
          </div>
          <div className="col-lg-5">
            <section className="card glass h-100 estimate-card" aria-live="polite">
              <div className="card-body p-4 d-flex flex-column">
                <h2 className="h6 text-body-secondary mb-3">Estimated service cost</h2>
                <p className="display-6 num mb-2 estimate-value">{estimate === null ? '–' : formatMoney(estimate, price?.currency ?? 'NIS')}</p>
                <p className="small text-body-secondary mb-4">
                  {price === undefined ? 'No price is set for this currency.' : `${formatUnitPrice(price.pricePerKg, price.currency)} times your olive weight.`} The final cost is calculated from the weight the press receives. The price and today's exchange rate are locked when you submit.
                </p>
                {failure !== '' && <div className="alert alert-danger py-2 form-failure" role="alert">{failure}</div>}
                <div className="d-flex gap-2 mt-auto">
                  <button type="button" className="btn btn-outline-light rounded-pill px-4" disabled={busy} onClick={() => navigate('/dashboard')}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-light rounded-pill px-4 flex-grow-1" disabled={busy || price === undefined}>
                    {busy ? 'Submitting' : 'Submit order'}
                  </button>
                </div>
              </div>
            </section>
          </div>
        </form>
      </AsyncView>
    </>
  );
}
