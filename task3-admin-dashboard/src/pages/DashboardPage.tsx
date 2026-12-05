import { Link } from 'react-router-dom';
import { AdminOrdersTable } from '../components/AdminOrdersTable';
import { AsyncView } from '../components/AsyncView';
import { EmptyState } from '../components/EmptyState';
import { PageHeader } from '../components/PageHeader';
import { StatCard } from '../components/StatCard';
import { REFRESH_MS } from '../config';
import { useAsync } from '../hooks/useAsync';
import { formatKg, formatLiters, formatNumber } from '../lib/format';
import { adminOrderService, dashboardService } from '../services/adminService';

export function DashboardPage() {
  const summary = useAsync((signal) => dashboardService.summary(signal), [], REFRESH_MS);
  const queue = useAsync((signal) => adminOrderService.list({ status: 'Pending', pageSize: 5, sortDir: 'asc' }, signal), [], REFRESH_MS);
  const data = summary.data;
  const oilYield = data !== null && data.totalOliveKgProcessed > 0 ? (data.totalOilLitersProduced / data.totalOliveKgProcessed) * 100 : null;

  return (
    <>
      <PageHeader title="Dashboard" text="Press activity at a glance. Numbers refresh automatically." />
      <AsyncView status={summary.status} error={summary.error} onRetry={summary.reload} loadingLabel="Loading statistics">
        {data !== null && (
          <>
            <div className="row g-3 mb-3">
              <div className="col-sm-6 col-xl-3">
                <StatCard label="Total orders" value={formatNumber(data.totalOrders, 0)} detail={`${data.completedOrders} completed, ${data.rejectedOrders} rejected`} />
              </div>
              <div className="col-sm-6 col-xl-3">
                <StatCard label="Pending orders" value={formatNumber(data.pendingOrders, 0)} detail={`${data.acceptedOrders} accepted, ${data.processingOrders} pressing`} />
              </div>
              <div className="col-sm-6 col-xl-3">
                <StatCard label="Olives processed" value={formatKg(data.totalOliveKgProcessed)} detail="Actual weight received" />
              </div>
              <div className="col-sm-6 col-xl-3">
                <StatCard label="Oil produced" value={formatLiters(data.totalOilLitersProduced)} detail={oilYield === null ? 'No pressing yet' : `${formatNumber(oilYield, 1)} L per 100 kg`} />
              </div>
            </div>
            <section className="card glass mb-4" aria-label="Orders by status">
              <div className="card-body p-4">
                <h2 className="h6 text-body-secondary mb-3">Orders by status</h2>
                <div className="status-bar mb-3" role="img" aria-label="Share of orders by status">
                  {(['Pending', 'Accepted', 'Processing', 'Completed', 'Rejected'] as const).map((status) => {
                    const count = { Pending: data.pendingOrders, Accepted: data.acceptedOrders, Processing: data.processingOrders, Completed: data.completedOrders, Rejected: data.rejectedOrders }[status];
                    return count === 0 ? null : <span key={status} className={`bar-${status.toLowerCase()}`} style={{ flexGrow: count }} />;
                  })}
                </div>
                <ul className="list-inline small mb-0 status-legend">
                  {[
                    ['Pending', data.pendingOrders],
                    ['Accepted', data.acceptedOrders],
                    ['Processing', data.processingOrders],
                    ['Completed', data.completedOrders],
                    ['Rejected', data.rejectedOrders],
                  ].map(([label, count]) => (
                    <li key={label} className="list-inline-item me-3">
                      <span className={`dot bar-${String(label).toLowerCase()}`} aria-hidden="true" /> {label} <span className="text-body-secondary">{count}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          </>
        )}
      </AsyncView>

      <div className="d-flex align-items-center justify-content-between mb-3">
        <h2 className="h5 mb-0">Waiting for review</h2>
        <Link to="/orders" className="small text-body-secondary link-btn">All orders</Link>
      </div>
      <AsyncView status={queue.status} error={queue.error} onRetry={queue.reload} loadingLabel="Loading pending orders">
        {queue.data === null || queue.data.items.length === 0 ? (
          <EmptyState title="Nothing to review" text="New customer orders will appear here." />
        ) : (
          <AdminOrdersTable orders={queue.data.items} />
        )}
      </AsyncView>
    </>
  );
}
