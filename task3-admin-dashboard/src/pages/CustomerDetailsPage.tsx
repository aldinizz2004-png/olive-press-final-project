import { Link, useParams } from 'react-router-dom';
import { AdminOrdersTable } from '../components/AdminOrdersTable';
import { AsyncView } from '../components/AsyncView';
import { EmptyState } from '../components/EmptyState';
import { useAsync } from '../hooks/useAsync';
import { formatDate, formatKg, formatLiters } from '../lib/format';
import { customerService } from '../services/adminService';

export function CustomerDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const customerId = id !== undefined && /^\d+$/.test(id) ? Number(id) : null;
  const details = useAsync(
    (signal) => (customerId === null ? Promise.reject(new Error('missing')) : customerService.get(customerId, signal)),
    [customerId],
  );

  if (customerId === null || details.errorCode === 404) {
    return <EmptyState title="Customer not found" text="This customer does not exist." action={<Link to="/customers" className="btn btn-light rounded-pill px-4">Back to customers</Link>} />;
  }

  return (
    <AsyncView status={details.status} error={details.error} onRetry={details.reload} loadingLabel="Loading customer">
      {details.data !== null && (() => {
        const { customer, orders } = details.data;
        const pressed = orders.filter((order) => order.actualOliveKg !== null);
        const olives = pressed.reduce((sum, order) => sum + (order.actualOliveKg ?? 0), 0);
        const oil = pressed.reduce((sum, order) => sum + (order.actualOilLiters ?? 0), 0);
        return (
          <>
            <Link to="/customers" className="d-inline-block mb-3 text-body-secondary back-link">Back to customers</Link>
            <section className="card glass mb-4">
              <div className="card-body p-4">
                <h1 className="h3 mb-3 page-title">{customer.fullName}</h1>
                <dl className="facts">
                  <div><dt>Email</dt><dd><a className="link-light" href={`mailto:${customer.email}`}>{customer.email}</a></dd></div>
                  <div><dt>Phone</dt><dd>{customer.phone ?? '–'}</dd></div>
                  <div><dt>Customer since</dt><dd>{formatDate(customer.createdAtUtc)}</dd></div>
                  <div><dt>Orders</dt><dd>{orders.length}</dd></div>
                  <div><dt>Olives pressed</dt><dd>{formatKg(olives)}</dd></div>
                  <div><dt>Oil produced</dt><dd>{formatLiters(oil)}</dd></div>
                </dl>
              </div>
            </section>
            <h2 className="h5 mb-3">Order history</h2>
            {orders.length === 0 ? (
              <EmptyState title="No orders" text="This customer has not ordered yet." />
            ) : (
              <AdminOrdersTable orders={orders} showCustomer={false} />
            )}
          </>
        );
      })()}
    </AsyncView>
  );
}
