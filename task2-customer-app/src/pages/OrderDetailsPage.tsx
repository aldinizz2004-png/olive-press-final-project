import { Link, useParams } from 'react-router-dom';
import { AsyncView } from '../components/AsyncView';
import { EmptyState } from '../components/EmptyState';
import { OrderProgress } from '../components/OrderProgress';
import { PaymentBadge, StatusBadge } from '../components/StatusBadge';
import { REFRESH_MS } from '../config';
import { useAsync } from '../hooks/useAsync';
import { STATUS_HINT, formatDateTime, formatKg, formatLiters, formatMoney, formatNumber, formatUnitPrice } from '../lib/format';
import { orderService } from '../services/orderService';

export function OrderDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const orderId = id !== undefined && /^\d+$/.test(id) ? Number(id) : null;
  const details = useAsync(
    (signal) => (orderId === null ? Promise.reject(new Error('missing')) : orderService.get(orderId, signal)),
    [orderId],
    REFRESH_MS,
  );

  if (orderId === null || details.errorCode === 404) {
    return (
      <EmptyState
        title="Order not found"
        text="This order does not exist or belongs to another account."
        action={<Link to="/dashboard" className="btn btn-light rounded-pill px-4">Back to my orders</Link>}
      />
    );
  }

  return (
    <AsyncView status={details.status} error={details.error} onRetry={details.reload} loadingLabel="Loading order">
      {details.data !== null && (() => {
        const { order, history, payments } = details.data;
        const remaining = order.finalCost === null ? null : Math.max(0, order.finalCost - order.amountPaid);
        return (
          <>
            <Link to="/dashboard" className="d-inline-block mb-3 text-body-secondary back-link">Back to my orders</Link>
            <div className="d-flex flex-wrap align-items-center gap-3 mb-2">
              <h1 className="h2 mb-0 page-title">Order #{order.id}</h1>
              <StatusBadge status={order.status} />
              <PaymentBadge status={order.paymentStatus} />
            </div>
            <p className="text-body-secondary mb-4">{STATUS_HINT[order.status]}. Submitted {formatDateTime(order.createdAtUtc)}.</p>

            <section className="card glass mb-3">
              <div className="card-body p-4">
                <OrderProgress status={order.status} />
                {order.status === 'Rejected' && (
                  <p className="mb-0 mt-3 text-danger-emphasis rejection">Reason: {order.rejectionReason ?? 'No reason was given.'}</p>
                )}
              </div>
            </section>

            <div className="row g-3">
              <div className="col-lg-7 d-grid gap-3 align-content-start">
                <section className="card glass">
                  <div className="card-body p-0">
                    <h2 className="h6 text-body-secondary px-4 pt-4 mb-2">Estimated and actual quantities</h2>
                    <div className="table-responsive">
                      <table className="table table-glass quantities">
                        <thead>
                          <tr>
                            <th scope="col" />
                            <th scope="col" className="text-end">Requested</th>
                            <th scope="col" className="text-end">Actual</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr>
                            <th scope="row">Olives</th>
                            <td className="text-end num">{formatKg(order.oliveQuantityKg)}</td>
                            <td className="text-end num">{order.actualOliveKg === null ? <span className="text-body-secondary">After weighing</span> : formatKg(order.actualOliveKg)}</td>
                          </tr>
                          <tr>
                            <th scope="row">Oil</th>
                            <td className="text-end num">{formatLiters(order.expectedOilLiters)} <span className="text-body-secondary small">estimate</span></td>
                            <td className="text-end num">{order.actualOilLiters === null ? <span className="text-body-secondary">After pressing</span> : formatLiters(order.actualOilLiters)}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                </section>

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

                {order.notes !== null && (
                  <section className="card glass">
                    <div className="card-body p-4">
                      <h2 className="h6 text-body-secondary mb-2">Your notes</h2>
                      <p className="mb-0 notes">{order.notes}</p>
                    </div>
                  </section>
                )}
              </div>

              <div className="col-lg-5 d-grid gap-3 align-content-start">
                <section className="card glass">
                  <div className="card-body p-4">
                    <h2 className="h6 text-body-secondary mb-3">Cost</h2>
                    <dl className="facts cost-facts">
                      <div><dt>Price, locked</dt><dd>{formatUnitPrice(order.unitPricePerKg, order.currency)}</dd></div>
                      <div><dt>Rate, locked</dt><dd>1 USD = {formatNumber(order.exchangeRateUsed, 4)} {order.currency}</dd></div>
                      <div><dt>Estimated cost</dt><dd>{formatMoney(order.estimatedCost, order.currency)}</dd></div>
                      <div><dt>Final cost</dt><dd className="final-cost">{order.finalCost === null ? <span className="text-body-secondary">After weighing</span> : formatMoney(order.finalCost, order.currency)}</dd></div>
                      <div><dt>Paid</dt><dd>{formatMoney(order.amountPaid, order.currency)}</dd></div>
                      <div><dt>Remaining</dt><dd>{remaining === null ? '–' : formatMoney(remaining, order.currency)}</dd></div>
                    </dl>
                  </div>
                </section>

                <section className="card glass">
                  <div className="card-body p-4">
                    <h2 className="h6 text-body-secondary mb-3">Payments</h2>
                    {payments.length === 0 ? (
                      <p className="text-body-secondary small mb-0">No payments recorded yet.</p>
                    ) : (
                      <ul className="list-unstyled mb-0 d-grid gap-2 payments">
                        {payments.map((payment) => (
                          <li key={payment.id} className="d-flex justify-content-between gap-3">
                            <span className="text-body-secondary small">{formatDateTime(payment.paidAtUtc)}</span>
                            <span className="num">{formatMoney(payment.amount, payment.currency)}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </section>
              </div>
            </div>
          </>
        );
      })()}
    </AsyncView>
  );
}
