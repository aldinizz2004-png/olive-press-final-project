import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

const navClass = ({ isActive }: { isActive: boolean }): string => (isActive ? 'nav-link active' : 'nav-link');

export function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <>
      <div className="scene" aria-hidden="true">
        <i className="orb o1" />
        <i className="orb o2" />
        <i className="orb o3" />
      </div>
      <header className="sticky-top pt-3 topbar">
        <div className="container">
          <nav className="navbar glass rounded-4 px-3 py-2 flex-nowrap gap-2" aria-label="Main">
            <Link to="/" className="navbar-brand d-flex align-items-center gap-2 m-0 brand">
              <span className="brand-mark" aria-hidden="true">
                <svg viewBox="0 0 20 20">
                  <ellipse cx="10" cy="11" rx="4.2" ry="5.6" />
                  <path d="M10 5.4c.6-1.8 2-2.9 3.8-3" />
                </svg>
              </span>
              <span className="fs-6 d-none d-sm-inline">Olive Press</span>
            </Link>
            <div className="d-flex align-items-center gap-1 gap-sm-2 ms-auto">
              <NavLink to="/" end className={navClass}>
                Home
              </NavLink>
              {user !== null ? (
                <>
                  <NavLink to="/dashboard" className={navClass}>
                    My orders
                  </NavLink>
                  <Link to="/orders/new" className="btn btn-light btn-sm rounded-pill px-3">
                    New order
                  </Link>
                  <button
                    type="button"
                    className="btn btn-link btn-sm text-body-secondary text-decoration-none px-2 sign-out"
                    onClick={() => {
                      logout();
                      navigate('/');
                    }}
                  >
                    Sign out
                  </button>
                </>
              ) : (
                <>
                  <NavLink to="/login" className={navClass}>
                    Sign in
                  </NavLink>
                  <Link to="/register" className="btn btn-light btn-sm rounded-pill px-3">
                    Register
                  </Link>
                </>
              )}
            </div>
          </nav>
        </div>
      </header>
      <main className="container py-4 py-md-5">
        <Outlet />
      </main>
    </>
  );
}
