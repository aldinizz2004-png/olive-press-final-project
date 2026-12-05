import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Field } from '../components/Field';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { validateRegister } from '../lib/validation';
import type { AuthField, RegisterDraft } from '../lib/validation';
import { ApiError, describeError } from '../services/http';
import type { FieldErrors } from '../types/api';

const EMPTY: RegisterDraft = { fullName: '', email: '', phone: '', password: '', confirmPassword: '' };

const FIELDS: { key: keyof RegisterDraft; label: string; type: string; autoComplete: string; hint?: string }[] = [
  { key: 'fullName', label: 'Full name', type: 'text', autoComplete: 'name' },
  { key: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  { key: 'phone', label: 'Phone', type: 'tel', autoComplete: 'tel', hint: 'Optional' },
  { key: 'password', label: 'Password', type: 'password', autoComplete: 'new-password', hint: 'At least 8 characters' },
  { key: 'confirmPassword', label: 'Confirm password', type: 'password', autoComplete: 'new-password' },
];

export function RegisterPage() {
  const { user, register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [draft, setDraft] = useState<RegisterDraft>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors<AuthField>>({});
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);

  if (user !== null && !busy) return <Navigate to="/dashboard" replace />;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const found = validateRegister(draft);
    setErrors(found);
    setFailure('');
    if (Object.keys(found).length > 0) return;
    setBusy(true);
    try {
      const created = await register({ fullName: draft.fullName.trim(), email: draft.email.trim(), phone: draft.phone, password: draft.password });
      toast.success(`Welcome, ${created.fullName}.`);
      navigate('/dashboard', { replace: true });
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 409) setErrors({ email: reason.message });
      else if (reason instanceof ApiError) setErrors(reason.fieldErrors);
      setFailure(describeError(reason));
      setBusy(false);
    }
  };

  return (
    <div className="auth-wrap">
      <section className="card glass">
        <div className="card-body p-4 p-md-5">
          <h1 className="h3 mb-1 page-title">Create your account</h1>
          <p className="text-body-secondary mb-4">You need an account to order pressing and follow your orders.</p>
          <form onSubmit={submit} noValidate>
            {FIELDS.map((field) => {
              const id = `register-${field.key}`;
              const error = errors[field.key];
              return (
                <Field key={field.key} id={id} label={field.label} hint={field.hint} error={error}>
                  <input
                    id={id}
                    type={field.type}
                    autoComplete={field.autoComplete}
                    className={`form-control${error ? ' is-invalid' : ''}`}
                    value={draft[field.key]}
                    disabled={busy}
                    onChange={(event) => setDraft({ ...draft, [field.key]: event.target.value })}
                  />
                </Field>
              );
            })}
            {failure !== '' && <div className="alert alert-danger py-2 form-failure" role="alert">{failure}</div>}
            <button type="submit" className="btn btn-light rounded-pill w-100 mt-2" disabled={busy}>
              {busy ? 'Creating account' : 'Create account'}
            </button>
          </form>
          <p className="small text-body-secondary text-center mt-4 mb-0">
            Already registered? <Link to="/login" className="link-light link-btn">Sign in</Link>
          </p>
        </div>
      </section>
    </div>
  );
}
