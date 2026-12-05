import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

const LINKS = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/orders', label: 'Orders', end: false },
  { to: '/pressing', label: 'Pressing records', end: false },
  { to: '/prices', label: 'Prices', end: false },
  { to: '/customers', label: 'Customers', end: false },
];

const navClass = ({ isActive }: { isActive: boolean }): string => (isActive ? 'side-link active' : 'side-link');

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
      <div className="admin-shell">
        <aside className="glass sidebar">
          <div className="d-flex align-items-center gap-2 mb-lg-4 brand">
            <span className="brand-mark" aria-hidden="true">
              <svg viewBox="0 0 20 20">
                <ellipse cx="10" cy="11" rx="4.2" ry="5.6" />
                <path d="M10 5.4c.6-1.8 2-2.9 3.8-3" />
              </svg>
            </span>
            <span>
              <span className="d-block fw-medium">Olive Press</span>
              <span className="d-block small text-body-secondary">Admin</span>
            </span>
          </div>
          <nav className="side-nav" aria-label="Admin">
            {LINKS.map((link) => (
              <NavLink key={link.to} to={link.to} end={link.end} className={navClass}>
                {link.label}
              </NavLink>
            ))}
          </nav>
          <div className="side-user mt-lg-auto">
            <p className="small mb-0 text-truncate">{user?.fullName}</p>
            <p className="small text-body-secondary mb-2 text-truncate">{user?.email}</p>
            <button
              type="button"
              className="btn btn-outline-light btn-sm rounded-pill px-3 sign-out"
              onClick={() => {
                logout();
                navigate('/login');
              }}
            >
              Sign out
            </button>
          </div>
        </aside>
        <main className="admin-main">
          <Outlet />
        </main>
      </div>
    </>
  );
}
