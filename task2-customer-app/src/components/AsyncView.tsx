import type { ReactNode } from 'react';
import type { LoadStatus } from '../types/api';

interface AsyncViewProps {
  status: LoadStatus;
  error: string;
  onRetry: () => void;
  loadingLabel: string;
  children: ReactNode;
}

export function AsyncView({ status, error, onRetry, loadingLabel, children }: AsyncViewProps) {
  if (status === 'loading') {
    return (
      <div className="card glass state-box" role="status">
        <div className="card-body d-flex align-items-center justify-content-center gap-3 py-5 text-body-secondary">
          <span className="spinner-border spinner-border-sm" aria-hidden="true" />
          {loadingLabel}
        </div>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="alert alert-danger glass d-flex flex-column align-items-center gap-3 py-5 state-box state-error" role="alert">
        <p className="mb-0 state-text">{error}</p>
        <button type="button" className="btn btn-outline-light rounded-pill px-3" onClick={onRetry}>
          Try again
        </button>
      </div>
    );
  }

  return <>{children}</>;
}
