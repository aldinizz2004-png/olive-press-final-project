import { Link } from 'react-router-dom';
import { formatDate, formatKg, formatMoney } from '../lib/format';
import type { Order } from '../types/api';
import { PaymentBadge, StatusBadge } from './StatusBadge';

interface AdminOrdersTableProps {
  orders: Order[];
  showCustomer?: boolean;
}

export function AdminOrdersTable({ orders, showCustomer = true }: AdminOrdersTableProps) {
  return (
    <div className="card glass overflow-hidden">
      <div className="table-responsive">
        <table className="table table-glass table-hover orders-table">
          <thead>
            <tr>
              <th scope="col">Order</th>
              {showCustomer && <th scope="col">Customer</th>}
              <th scope="col">Submitted</th>
              <th scope="col" className="text-end">Olives</th>
              <th scope="col" className="text-end">Cost</th>
              <th scope="col">Status</th>
              <th scope="col">Payment</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id}>
                <td>
                  <Link to={`/orders/${order.id}`} className="row-link">#{order.id}</Link>
                </td>
                {showCustomer && (
                  <td>
                    <span className="d-block">{order.customerName}</span>
                    <span className="d-block small text-body-secondary">{order.customerEmail}</span>
                  </td>
                )}
                <td className="text-body-secondary">{formatDate(order.createdAtUtc)}</td>
                <td className="text-end num">{formatKg(order.actualOliveKg ?? order.oliveQuantityKg)}</td>
                <td className="text-end num">{formatMoney(order.finalCost ?? order.estimatedCost, order.currency)}</td>
                <td><StatusBadge status={order.status} /></td>
                <td><PaymentBadge status={order.paymentStatus} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
