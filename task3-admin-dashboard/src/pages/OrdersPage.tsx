import { useState } from 'react';
import { AdminOrdersTable } from '../components/AdminOrdersTable';
import { AsyncView } from '../components/AsyncView';
import { EmptyState } from '../components/EmptyState';
import { PageHeader } from '../components/PageHeader';
import { Pagination } from '../components/Pagination';
import { REFRESH_MS, SEARCH_DELAY_MS } from '../config';
import { useAsync } from '../hooks/useAsync';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { ORDER_STATUSES } from '../lib/guards';
import { adminOrderService } from '../services/adminService';
import type { OrderStatus } from '../types/api';

export function OrdersPage() {
  const [searchInput, setSearchInput] = useState('');
  const search = useDebouncedValue(searchInput.trim(), SEARCH_DELAY_MS);
  const [status, setStatus] = useState<OrderStatus | ''>('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);

  const orders = useAsync(
    (signal) =>
      adminOrderService.list(
        { page, pageSize: 10, search, status: status === '' ? undefined : status, from, to, sortBy: 'createdAt', sortDir },
        signal,
      ),
    [page, search, status, from, to, sortDir],
    REFRESH_MS,
  );

  const filtered = search !== '' || status !== '' || from !== '' || to !== '';
  const resetPage = () => setPage(1);

  return (
    <>
      <PageHeader title="Order management" text="Search, filter and open any customer order." />
      <section className="card glass mb-3" aria-label="Filters">
        <div className="card-body p-3 row g-2 align-items-end mx-0">
          <div className="col-12 col-lg-4">
            <label htmlFor="order-search" className="form-label small text-body-secondary mb-1">Search</label>
            <input id="order-search" type="search" className="form-control" placeholder="Customer name, email or order number" value={searchInput} onChange={(event) => { setSearchInput(event.target.value); resetPage(); }} />
          </div>
          <div className="col-6 col-lg-2">
            <label htmlFor="order-status" className="form-label small text-body-secondary mb-1">Status</label>
            <select id="order-status" className="form-select" value={status} onChange={(event) => { setStatus(event.target.value as OrderStatus | ''); resetPage(); }}>
              <option value="">All</option>
              {ORDER_STATUSES.map((value) => (
                <option key={value} value={value}>{value}</option>
              ))}
            </select>
          </div>
          <div className="col-6 col-lg-2">
            <label htmlFor="order-from" className="form-label small text-body-secondary mb-1">From</label>
            <input id="order-from" type="date" className="form-control" value={from} max={to || undefined} onChange={(event) => { setFrom(event.target.value); resetPage(); }} />
          </div>
          <div className="col-6 col-lg-2">
            <label htmlFor="order-to" className="form-label small text-body-secondary mb-1">To</label>
            <input id="order-to" type="date" className="form-control" value={to} min={from || undefined} onChange={(event) => { setTo(event.target.value); resetPage(); }} />
          </div>
          <div className="col-6 col-lg-2">
            <label htmlFor="order-sort" className="form-label small text-body-secondary mb-1">Sort</label>
            <select id="order-sort" className="form-select" value={sortDir} onChange={(event) => setSortDir(event.target.value === 'asc' ? 'asc' : 'desc')}>
              <option value="desc">Newest first</option>
              <option value="asc">Oldest first</option>
            </select>
          </div>
        </div>
      </section>

      <AsyncView status={orders.status} error={orders.error} onRetry={orders.reload} loadingLabel="Loading orders">
        {orders.data === null || orders.data.items.length === 0 ? (
          <EmptyState
            title={filtered ? 'No matching orders' : 'No orders yet'}
            text={filtered ? 'Change the search or filters.' : 'Customer orders will appear here.'}
            action={
              filtered ? (
                <button type="button" className="btn btn-outline-light rounded-pill px-4" onClick={() => { setSearchInput(''); setStatus(''); setFrom(''); setTo(''); resetPage(); }}>
                  Clear filters
                </button>
              ) : undefined
            }
          />
        ) : (
          <>
            <p className="small text-body-secondary mb-2 px-1 result-count">{orders.data.totalCount} {orders.data.totalCount === 1 ? 'order' : 'orders'}</p>
            <AdminOrdersTable orders={orders.data.items} />
            <Pagination page={orders.data.page} totalPages={orders.data.totalPages} onChange={setPage} />
          </>
        )}
      </AsyncView>
    </>
  );
}
