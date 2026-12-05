import { useState } from 'react';
import type { FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Field } from '../components/Field';
import { useAuth } from '../hooks/useAuth';
import { EMAIL } from '../lib/validation';
import { describeError } from '../services/http';

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);

  if (user !== null && !busy) return <Navigate to="/" replace />;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const found: { email?: string; password?: string } = {};
    if (!EMAIL.test(email.trim())) found.email = 'Enter a valid email address.';
    if (password === '') found.password = 'Enter your password.';
    setErrors(found);
    setFailure('');
    if (Object.keys(found).length > 0) return;
    setBusy(true);
    try {
      await login(email.trim(), password);
      navigate('/', { replace: true });
    } catch (reason) {
      setFailure(describeError(reason));
      setBusy(false);
    }
  };

  return (
    <>
      <div className="scene" aria-hidden="true">
        <i className="orb o1" />
        <i className="orb o2" />
        <i className="orb o3" />
      </div>
      <main className="login-wrap">
        <section className="card glass">
          <div className="card-body p-4 p-md-5">
            <p className="small text-body-secondary mb-1">Olive Press</p>
            <h1 className="h3 mb-4 page-title">Admin sign in</h1>
            <form onSubmit={submit} noValidate>
              <Field id="admin-email" label="Email" error={errors.email}>
                <input id="admin-email" type="email" autoComplete="username" className={`form-control${errors.email ? ' is-invalid' : ''}`} value={email} disabled={busy} onChange={(event) => setEmail(event.target.value)} />
              </Field>
              <Field id="admin-password" label="Password" error={errors.password}>
                <input id="admin-password" type="password" autoComplete="current-password" className={`form-control${errors.password ? ' is-invalid' : ''}`} value={password} disabled={busy} onChange={(event) => setPassword(event.target.value)} />
              </Field>
              {failure !== '' && <div className="alert alert-danger py-2 form-failure" role="alert">{failure}</div>}
              <button type="submit" className="btn btn-light rounded-pill w-100 mt-2" disabled={busy}>
                {busy ? 'Signing in' : 'Sign in'}
              </button>
            </form>
          </div>
        </section>
      </main>
    </>
  );
}
