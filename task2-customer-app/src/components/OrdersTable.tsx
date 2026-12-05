import { Link } from 'react-router-dom';
import { formatDate, formatKg, formatLiters, formatMoney } from '../lib/format';
import type { Order } from '../types/api';
import { PaymentBadge, StatusBadge } from './StatusBadge';

export function OrdersTable({ orders }: { orders: Order[] }) {
  return (
    <div className="card glass overflow-hidden">
      <div className="table-responsive">
        <table className="table table-glass table-hover orders-table">
          <thead>
            <tr>
              <th scope="col">Order</th>
              <th scope="col">Submitted</th>
              <th scope="col" className="text-end">Olives</th>
              <th scope="col" className="text-end">Oil</th>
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
                <td className="text-body-secondary">{formatDate(order.createdAtUtc)}</td>
                <td className="text-end num">{formatKg(order.actualOliveKg ?? order.oliveQuantityKg)}</td>
                <td className="text-end num">
                  {order.actualOilLiters !== null ? formatLiters(order.actualOilLiters) : <span className="text-body-secondary">~{formatLiters(order.expectedOilLiters)}</span>}
                </td>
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
