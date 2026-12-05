import type { ReactNode } from 'react';

interface EmptyStateProps {
  title: string;
  text: string;
  action?: ReactNode;
}

export function EmptyState({ title, text, action }: EmptyStateProps) {
  return (
    <div className="card glass text-center empty">
      <div className="card-body py-5 d-flex flex-column align-items-center gap-2">
        <h2 className="h5 mb-0">{title}</h2>
        <p className="text-body-secondary mb-2">{text}</p>
        {action}
      </div>
    </div>
  );
}
