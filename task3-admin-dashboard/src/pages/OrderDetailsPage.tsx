import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AsyncView } from '../components/AsyncView';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { Field } from '../components/Field';
import { PaymentForm } from '../components/PaymentForm';
import { PressingForm } from '../components/PressingForm';
import { PaymentBadge, StatusBadge } from '../components/StatusBadge';
import { useAsync } from '../hooks/useAsync';
import { useToast } from '../hooks/useToast';
import { formatDateTime, formatKg, formatLiters, formatMoney, formatNumber, formatUnitPrice } from '../lib/format';
import { parseAmount, validateQuantities } from '../lib/validation';
import type { QuantityErrors } from '../lib/validation';
import { adminOrderService } from '../services/adminService';
import { describeError } from '../services/http';
import type { Order } from '../types/api';

type Action = 'accept' | 'reject' | 'start' | 'complete';

export function OrderDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const orderId = id !== undefined && /^\d+$/.test(id) ? Number(id) : null;
  const toast = useToast();
  const details = useAsync(
    (signal) => (orderId === null ? Promise.reject(new Error('missing')) : adminOrderService.get(orderId, signal)),
    [orderId],
  );
  const [action, setAction] = useState<Action | null>(null);
  const [busy, setBusy] = useState(false);
  const [reason, setReason] = useState('');
  const [olives, setOlives] = useState('');
  const [oil, setOil] = useState('');
  const [acceptErrors, setAcceptErrors] = useState<QuantityErrors>({});

  if (orderId === null || details.errorCode === 404) {
    return (
      <EmptyState
        title="Order not found"
        text="This order does not exist."
        action={<Link to="/orders" className="btn btn-light rounded-pill px-4">Back to orders</Link>}
      />
    );
  }

  const open = (next: Action, order: Order) => {
    setReason('');
    setOlives(String(order.oliveQuantityKg));
    setOil(String(order.expectedOilLiters));
    setAcceptErrors({});
    setAction(next);
  };

  const saved = (order: Order) => {
    details.reload();
    return order;
  };

  const run = async (order: Order) => {
    if (action === null) return;
    let input: { oliveQuantityKg: number; expectedOilLiters: number } | null = null;
    if (action === 'accept') {
      const found = validateQuantities(olives, oil, 1);
      setAcceptErrors(found);
      const kg = parseAmount(olives);
      const liters = parseAmount(oil);
      if (found.olives !== undefined || found.oil !== undefined || kg === null || liters === null) return;
      input = { oliveQuantityKg: kg, expectedOilLiters: liters };
    }
    setBusy(true);
    try {
      if (action === 'accept' && input !== null) saved(await adminOrderService.accept(order.id, input));
      if (action === 'reject') saved(await adminOrderService.reject(order.id, reason));
      if (action === 'start') saved(await adminOrderService.start(order.id));
      if (action === 'complete') saved(await adminOrderService.complete(order.id));
      const done: Record<Action, string> = { accept: 'accepted', reject: 'rejected', start: 'moved to pressing', complete: 'completed' };
      toast.success(`Order #${order.id} ${done[action]}. The customer gets an email.`);
      setAction(null);
    } catch (error) {
      toast.error(describeError(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AsyncView status={details.status} error={details.error} onRetry={details.reload} loadingLabel="Loading order">
      {details.data !== null && (() => {
        const { order, customer, history, payments } = details.data;
        const canPress = order.status === 'Accepted' || order.status === 'Processing';
        const canPay = order.finalCost !== null && order.amountPaid < order.finalCost;
        const dialogs: Record<Action, { title: string; message: string; label: string; tone: 'danger' | 'primary' }> = {
          accept: { title: `Accept order #${order.id}?`, message: 'Confirm the olive quantity and the expected oil. The estimate is recalculated with the locked price.', label: 'Accept order', tone: 'primary' },
          reject: { title: `Reject order #${order.id}?`, message: 'The customer is told by email. This cannot be undone.', label: 'Reject order', tone: 'danger' },
          start: { title: 'Start pressing?', message: 'The order moves to Processing and the customer is notified.', label: 'Start pressing', tone: 'primary' },
          complete: { title: `Complete order #${order.id}?`, message: 'The final quantities and cost are sent to the customer.', label: 'Complete order', tone: 'primary' },
        };
        const current = action === null ? null : dialogs[action];

        return (
          <>
            <Link to="/orders" className="d-inline-block mb-3 text-body-secondary back-link">Back to orders</Link>
            <div className="d-flex flex-wrap align-items-center gap-3 mb-1">
              <h1 className="h2 mb-0 page-title">Order #{order.id}</h1>
              <StatusBadge status={order.status} />
              <PaymentBadge status={order.paymentStatus} />
            </div>
            <p className="text-body-secondary mb-4">Submitted {formatDateTime(order.createdAtUtc)}, last change {formatDateTime(order.updatedAtUtc)}</p>

            <div className="d-flex flex-wrap gap-2 mb-4 order-actions">
              {order.status === 'Pending' && (
                <>
                  <button type="button" className="btn btn-light rounded-pill px-4" onClick={() => open('accept', order)}>Accept</button>
                  <button type="button" className="btn btn-outline-danger rounded-pill px-4" onClick={() => open('reject', order)}>Reject</button>
                </>
              )}
              {order.status === 'Accepted' && (
                <>
                  <button type="button" className="btn btn-light rounded-pill px-4" onClick={() => open('start', order)}>Start pressing</button>
                  <button type="button" className="btn btn-outline-danger rounded-pill px-4" onClick={() => open('reject', order)}>Reject</button>
                </>
              )}
              {order.status === 'Processing' && (
                <button type="button" className="btn btn-light rounded-pill px-4" disabled={order.actualOliveKg === null} title={order.actualOliveKg === null ? 'Save the pressing record first' : undefined} onClick={() => open('complete', order)}>
                  Complete order
                </button>
              )}
              {order.status === 'Processing' && order.actualOliveKg === null && <span className="small text-body-secondary align-self-center">Save the pressing record before completing.</span>}
            </div>

            <div className="row g-3">
              <div className="col-xl-7 d-grid gap-3 align-content-start">
                <section className="card glass">
                  <div className="card-body p-4">
                    <h2 className="h6 text-body-secondary mb-3">Quantities and cost</h2>
                    <dl className="facts">
                      <div><dt>Requested olives</dt><dd>{formatKg(order.oliveQuantityKg)}</dd></div>
                      <div><dt>Actual olives</dt><dd>{order.actualOliveKg === null ? '–' : formatKg(order.actualOliveKg)}</dd></div>
                      <div><dt>Expected oil</dt><dd>{formatLiters(order.expectedOilLiters)}</dd></div>
                      <div><dt>Actual oil</dt><dd>{order.actualOilLiters === null ? '–' : formatLiters(order.actualOilLiters)}</dd></div>
                      <div><dt>Locked price</dt><dd>{formatUnitPrice(order.unitPricePerKg, order.currency)}</dd></div>
                      <div><dt>Locked rate</dt><dd>1 USD = {formatNumber(order.exchangeRateUsed, 4)} {order.currency}</dd></div>
                      <div><dt>Estimated cost</dt><dd>{formatMoney(order.estimatedCost, order.currency)}</dd></div>
                      <div><dt>Final cost</dt><dd className="final-cost">{order.finalCost === null ? '–' : formatMoney(order.finalCost, order.currency)}</dd></div>
                    </dl>
                    {order.notes !== null && <p className="small mt-3 mb-0 notes"><span className="text-body-secondary">Customer notes: </span>{order.notes}</p>}
                    {order.rejectionReason !== null && <p className="small mt-2 mb-0 text-danger-emphasis notes">Rejection reason: {order.rejectionReason}</p>}
                  </div>
                </section>

                {canPress && (
                  <section className="card glass">
                    <div className="card-body p-4">
                      <h2 className="h6 text-body-secondary mb-3">Pressing record</h2>
                      <PressingForm key={`${order.id}-${order.updatedAtUtc}`} order={order} onSaved={saved} />
                    </div>
                  </section>
                )}

                <section className="card glass">
                  <div className="card-body p-4">
                    <h2 className="h6 text-body-secondary mb-3">Status history</h2>
                    <ol className="timeline">
                      {history.map((entry, index) => (
                        <li key={`${entry.status}-${index}`}>
                          <div className="d-flex flex-wrap gap-2 align-items-center">
                            <StatusBadge status={entry.status} />
                            <span className="small text-body-secondary">{formatDateTime(entry.changedAtUtc)}</span>
                          </div>
                          {entry.note !== null && <p className="small mb-0 mt-1">{entry.note}</p>}
                        </li>
                      ))}
                    </ol>
                  </div>
                </section>
              </div>

              <div className="col-xl-5 d-grid gap-3 align-content-start">
                <section className="card glass">
                  <div className="card-body p-4">
                    <h2 className="h6 text-body-secondary mb-3">Customer</h2>
                    <p className="mb-1 fw-medium">{customer.fullName}</p>
                    <p className="small mb-1"><a className="link-light" href={`mailto:${customer.email}`}>{customer.email}</a></p>
                    <p className="small text-body-secondary mb-3">{customer.phone ?? 'No phone number'}</p>
                    <Link to={`/customers/${customer.id}`} className="btn btn-outline-light btn-sm rounded-pill px-3">Order history</Link>
                  </div>
                </section>

                <section className="card glass">
                  <div className="card-body p-4">
                    <h2 className="h6 text-body-secondary mb-3">Payments</h2>
                    {payments.length === 0 ? (
                      <p className="small text-body-secondary">No payments yet.</p>
                    ) : (
                      <ul className="list-unstyled d-grid gap-2 mb-3 payments">
                        {payments.map((payment) => (
                          <li key={payment.id} className="d-flex justify-content-between gap-3">
                            <span className="small text-body-secondary">{formatDateTime(payment.paidAtUtc)}</span>
                            <span className="num">{formatMoney(payment.amount, payment.currency)}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                    {order.finalCost === null ? (
                      <p className="small text-body-secondary mb-0">Payments can be recorded after the pressing record is saved.</p>
                    ) : canPay ? (
                      <PaymentForm key={`${order.id}-${order.amountPaid}`} order={order} onSaved={saved} />
                    ) : (
                      <p className="small mb-0 paid-note">Fully paid: {formatMoney(order.amountPaid, order.currency)}</p>
                    )}
                  </div>
                </section>
              </div>
            </div>

            <ConfirmDialog
              open={current !== null}
              title={current?.title ?? ''}
              message={current?.message ?? ''}
              confirmLabel={current?.label ?? ''}
              tone={current?.tone ?? 'primary'}
              busy={busy}
              busyLabel="Saving"
              onConfirm={() => void run(order)}
              onCancel={() => setAction(null)}
            >
              {action === 'accept' && (
                <div className="row g-2">
                  <div className="col-6">
                    <Field id="accept-olives" label="Olives (kg)" error={acceptErrors.olives}>
                      <input id="accept-olives" inputMode="decimal" className={`form-control${acceptErrors.olives ? ' is-invalid' : ''}`} value={olives} disabled={busy} onChange={(event) => setOlives(event.target.value)} />
                    </Field>
                  </div>
                  <div className="col-6">
                    <Field id="accept-oil" label="Expected oil (L)" error={acceptErrors.oil}>
                      <input id="accept-oil" inputMode="decimal" className={`form-control${acceptErrors.oil ? ' is-invalid' : ''}`} value={oil} disabled={busy} onChange={(event) => setOil(event.target.value)} />
                    </Field>
                  </div>
                </div>
              )}
              {action === 'reject' && (
                <Field id="reject-reason" label="Reason for the customer" hint="Optional">
                  <textarea id="reject-reason" rows={2} maxLength={300} className="form-control" value={reason} disabled={busy} onChange={(event) => setReason(event.target.value)} />
                </Field>
              )}
            </ConfirmDialog>
          </>
        );
      })()}
    </AsyncView>
  );
}
