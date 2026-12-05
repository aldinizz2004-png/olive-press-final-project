import type { OrderStatus } from '../types/api';

const STEPS: OrderStatus[] = ['Pending', 'Accepted', 'Processing', 'Completed'];
const LABELS: Record<OrderStatus, string> = {
  Pending: 'Submitted',
  Accepted: 'Accepted',
  Processing: 'Pressing',
  Completed: 'Completed',
  Rejected: 'Rejected',
};

export function OrderProgress({ status }: { status: OrderStatus }) {
  if (status === 'Rejected') {
    return (
      <ol className="steps" aria-label="Order progress">
        <li className="step done">{LABELS.Pending}</li>
        <li className="step rejected" aria-current="step">{LABELS.Rejected}</li>
      </ol>
    );
  }

  const current = STEPS.indexOf(status);
  return (
    <ol className="steps" aria-label="Order progress">
      {STEPS.map((step, index) => (
        <li
          key={step}
          className={`step${index < current || status === 'Completed' ? ' done' : ''}${index === current ? ' current' : ''}`}
          aria-current={index === current ? 'step' : undefined}
        >
          {LABELS[step]}
        </li>
      ))}
    </ol>
  );
}
