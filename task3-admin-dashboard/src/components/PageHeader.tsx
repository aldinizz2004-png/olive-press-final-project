import type { ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  text?: string;
  action?: ReactNode;
}

export function PageHeader({ title, text, action }: PageHeaderProps) {
  return (
    <div className="d-flex flex-wrap align-items-end justify-content-between gap-3 mb-4">
      <div>
        <h1 className="h2 mb-1 page-title">{title}</h1>
        {text !== undefined && <p className="text-body-secondary mb-0">{text}</p>}
      </div>
      {action}
    </div>
  );
}
