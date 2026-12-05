import type { ReactNode } from 'react';

interface FieldProps {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}

export function Field({ id, label, error, hint, children }: FieldProps) {
  return (
    <div className="mb-2">
      <div className="d-flex align-items-baseline justify-content-between mb-1">
        <label htmlFor={id} className="form-label small text-body-secondary mb-0">{label}</label>
        {hint !== undefined && <span className="form-text mt-0 hint">{hint}</span>}
      </div>
      {children}
      <div id={`${id}-error`} className="invalid-feedback d-block field-error" role="alert">
        {error}
      </div>
    </div>
  );
}
