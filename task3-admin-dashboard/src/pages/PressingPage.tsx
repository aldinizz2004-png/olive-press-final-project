import { Link } from 'react-router-dom';
import { AsyncView } from '../components/AsyncView';
import { EmptyState } from '../components/EmptyState';
import { PageHeader } from '../components/PageHeader';
import { PressingForm } from '../components/PressingForm';
import { StatusBadge } from '../components/StatusBadge';
import { useAsync } from '../hooks/useAsync';
import { formatDate } from '../lib/format';
import { adminOrderService } from '../services/adminService';
import type { Order } from '../types/api';

export function PressingPage() {
  const queue = useAsync(async (signal) => {
    const [accepted, processing] = await Promise.all([
      adminOrderService.list({ status: 'Accepted', pageSize: 50, sortDir: 'asc' }, signal),
      adminOrderService.list({ status: 'Processing', pageSize: 50, sortDir: 'asc' }, signal),
    ]);
    return [...processing.items, ...accepted.items];
  }, []);

  const onSaved = (_order: Order) => queue.reload();

  return (
    <>
      <PageHeader title="Pressing records" text="Enter the olive weight received and the oil produced. The final cost uses the actual weight and the price locked on the order." />
      <AsyncView status={queue.status} error={queue.error} onRetry={queue.reload} loadingLabel="Loading orders to press">
        {queue.data === null || queue.data.length === 0 ? (
          <EmptyState title="Nothing to press" text="Accepted orders appear here, ready for their pressing record." />
        ) : (
          <div className="d-grid gap-3 pressing-list">
            {queue.data.map((order) => (
              <section key={`${order.id}-${order.updatedAtUtc}`} className="card glass pressing-card">
                <div className="card-body p-4">
                  <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
                    <Link to={`/orders/${order.id}`} className="h5 mb-0 row-link">Order #{order.id}</Link>
                    <StatusBadge status={order.status} />
                    <span className="small text-body-secondary ms-auto">{order.customerName}, submitted {formatDate(order.createdAtUtc)}</span>
                  </div>
                  <PressingForm order={order} onSaved={onSaved} />
                </div>
              </section>
            ))}
          </div>
        )}
      </AsyncView>
    </>
  );
}
