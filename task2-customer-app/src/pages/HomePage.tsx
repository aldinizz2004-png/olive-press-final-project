import { Link } from 'react-router-dom';
import { AsyncView } from '../components/AsyncView';
import { OliveBranch } from '../components/OliveBranch';
import { PriceBoard } from '../components/PriceBoard';
import { RatesPanel } from '../components/RatesPanel';
import { useAsync } from '../hooks/useAsync';
import { useAuth } from '../hooks/useAuth';
import { catalogService } from '../services/catalogService';

const STEPS = [
  { title: 'Submit your order', text: 'Tell us how many kilograms of olives you have, your oil estimate and the currency you want to pay in.' },
  { title: 'The press reviews it', text: 'We confirm the quantities and accept the order, or tell you why we cannot take it.' },
  { title: 'Pressing', text: 'We weigh the olives you bring and record the exact amount of oil they produce.' },
  { title: 'Collect and pay', text: 'The final cost uses the actual olive weight. You get an email at every step.' },
];

export function HomePage() {
  const { user } = useAuth();
  const prices = useAsync((signal) => catalogService.prices(signal), []);
  const rates = useAsync((signal) => catalogService.rates(signal), []);

  return (
    <>
      <section className="hero-wrap mb-5">
        <div className="hero">
        <h1 className="display-5 mb-3 page-title hero-title">Your harvest, pressed with care.</h1>
        <p className="lead text-body-secondary mb-4 hero-text">
          Book a pressing slot, follow your order from the field to the bottle, and see exactly how much oil your harvest produced.
        </p>
        <div className="d-flex flex-wrap gap-2">
          <Link to={user === null ? '/register' : '/orders/new'} className="btn btn-light rounded-pill px-4">
            {user === null ? 'Create an account' : 'Start a pressing order'}
          </Link>
          {user !== null && (
            <Link to="/dashboard" className="btn btn-outline-light rounded-pill px-4">
              View my orders
            </Link>
          )}
        </div>
        </div>
        <OliveBranch />
      </section>

      <div className="row g-3 mb-5">
        <div className="col-lg-7">
          <section className="card glass h-100" aria-labelledby="price-title">
            <div className="card-body p-4">
              <h2 id="price-title" className="h6 text-body-secondary mb-3">Service price per kilogram</h2>
              <AsyncView status={prices.status} error={prices.error} onRetry={prices.reload} loadingLabel="Loading prices">
                <PriceBoard prices={prices.data ?? []} />
              </AsyncView>
            </div>
          </section>
        </div>
        <div className="col-lg-5">
          <section className="card glass h-100" aria-labelledby="rates-title">
            <div className="card-body p-4">
              <h2 id="rates-title" className="h6 text-body-secondary mb-3">Live exchange rates</h2>
              {rates.status === 'ready' && rates.data !== null ? (
                <RatesPanel rates={rates.data} />
              ) : rates.status === 'loading' ? (
                <p className="text-body-secondary mb-0" role="status">Loading rates</p>
              ) : (
                <p className="text-body-secondary mb-0 rates-error">Live rates are not available right now. Prices above are still valid.</p>
              )}
            </div>
          </section>
        </div>
      </div>

      <section aria-labelledby="how-title">
        <h2 id="how-title" className="h4 mb-3 page-title">How pressing works</h2>
        <ol className="row g-3 list-unstyled mb-0 how">
          {STEPS.map((step, index) => (
            <li key={step.title} className="col-sm-6 col-lg-3">
              <div className="card glass h-100">
                <div className="card-body p-4">
                  <span className="step-number">{index + 1}</span>
                  <h3 className="h6 mt-3 mb-2">{step.title}</h3>
                  <p className="small text-body-secondary mb-0">{step.text}</p>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
