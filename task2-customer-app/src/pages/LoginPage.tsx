import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Field } from '../components/Field';
import { useAuth } from '../hooks/useAuth';
import { validateLogin } from '../lib/validation';
import type { AuthField } from '../lib/validation';
import { describeError } from '../services/http';
import type { FieldErrors } from '../types/api';

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors<AuthField>>({});
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);

  if (user !== null && !busy) return <Navigate to="/dashboard" replace />;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const found = validateLogin(email, password);
    setErrors(found);
    setFailure('');
    if (Object.keys(found).length > 0) return;
    setBusy(true);
    try {
      await login(email.trim(), password);
      navigate('/dashboard', { replace: true });
    } catch (reason) {
      setFailure(describeError(reason));
      setBusy(false);
    }
  };

  return (
    <div className="auth-wrap">
      <section className="card glass">
        <div className="card-body p-4 p-md-5">
          <h1 className="h3 mb-1 page-title">Sign in</h1>
          <p className="text-body-secondary mb-4">Follow your pressing orders and payments.</p>
          <form onSubmit={submit} noValidate>
            <Field id="login-email" label="Email" error={errors.email}>
              <input id="login-email" type="email" autoComplete="email" className={`form-control${errors.email ? ' is-invalid' : ''}`} value={email} disabled={busy} onChange={(event) => setEmail(event.target.value)} />
            </Field>
            <Field id="login-password" label="Password" error={errors.password}>
              <input id="login-password" type="password" autoComplete="current-password" className={`form-control${errors.password ? ' is-invalid' : ''}`} value={password} disabled={busy} onChange={(event) => setPassword(event.target.value)} />
            </Field>
            {failure !== '' && <div className="alert alert-danger py-2 form-failure" role="alert">{failure}</div>}
            <button type="submit" className="btn btn-light rounded-pill w-100 mt-2" disabled={busy}>
              {busy ? 'Signing in' : 'Sign in'}
            </button>
          </form>
          <p className="small text-body-secondary text-center mt-4 mb-0">
            New here? <Link to="/register" className="link-light link-btn">Create an account</Link>
          </p>
        </div>
      </section>
    </div>
  );
}
