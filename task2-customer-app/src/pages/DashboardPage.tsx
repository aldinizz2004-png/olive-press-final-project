import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AsyncView } from '../components/AsyncView';
import { EmptyState } from '../components/EmptyState';
import { OrdersTable } from '../components/OrdersTable';
import { PageHeader } from '../components/PageHeader';
import { Pagination } from '../components/Pagination';
import { REFRESH_MS } from '../config';
import { useAsync } from '../hooks/useAsync';
import { useAuth } from '../hooks/useAuth';
import { ORDER_STATUSES } from '../lib/guards';
import { orderService } from '../services/orderService';
import type { OrderStatus } from '../types/api';

export function DashboardPage() {
  const { user } = useAuth();
  const [status, setStatus] = useState<OrderStatus | ''>('');
  const [page, setPage] = useState(1);
  const orders = useAsync(
    (signal) => orderService.list({ page, pageSize: 10, status: status === '' ? undefined : status }, signal),
    [page, status],
    REFRESH_MS,
  );
  const active = useAsync((signal) => orderService.list({ page: 1, pageSize: 1, status: 'Processing' }, signal), [], REFRESH_MS);
  const pending = useAsync((signal) => orderService.list({ page: 1, pageSize: 1, status: 'Pending' }, signal), [], REFRESH_MS);

  const firstName = user?.fullName.split(' ')[0] ?? '';

  return (
    <>
      <PageHeader
        title={`Hello, ${firstName}`}
        text="Your pressing orders. Statuses refresh automatically."
        action={
          <Link to="/orders/new" className="btn btn-light rounded-pill px-4">
            New pressing order
          </Link>
        }
      />

      <div className="row g-3 mb-4">
        {[
          { label: 'Waiting for review', value: pending.data?.totalCount },
          { label: 'Being pressed now', value: active.data?.totalCount },
          { label: 'All orders', value: status === '' ? orders.data?.totalCount : undefined },
        ].map((item) => (
          <div key={item.label} className="col-sm-4">
            <div className="card glass h-100">
              <div className="card-body p-4">
                <p className="muted-label mb-1">{item.label}</p>
                <p className="h3 mb-0 num stat-value">{item.value ?? '–'}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
        <label htmlFor="status-filter" className="small text-body-secondary">Show</label>
        <select
          id="status-filter"
          className="form-select form-select-sm w-auto rounded-pill"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value as OrderStatus | '');
            setPage(1);
          }}
        >
          <option value="">All statuses</option>
          {ORDER_STATUSES.map((value) => (
            <option key={value} value={value}>{value}</option>
          ))}
        </select>
      </div>

      <AsyncView status={orders.status} error={orders.error} onRetry={orders.reload} loadingLabel="Loading your orders">
        {orders.data === null || orders.data.items.length === 0 ? (
          status === '' ? (
            <EmptyState
              title="No orders yet"
              text="Submit your first pressing order to see it here."
              action={<Link to="/orders/new" className="btn btn-light rounded-pill px-4">Create order</Link>}
            />
          ) : (
            <EmptyState title={`No ${status.toLowerCase()} orders`} text="Try another status." />
          )
        ) : (
          <>
            <OrdersTable orders={orders.data.items} />
            <Pagination page={orders.data.page} totalPages={orders.data.totalPages} onChange={setPage} />
          </>
        )}
      </AsyncView>
    </>
  );
}
