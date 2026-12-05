import { AsyncView } from '../components/AsyncView';
import { PageHeader } from '../components/PageHeader';
import { PriceEditor } from '../components/PriceEditor';
import { RatesPanel } from '../components/RatesPanel';
import { useAsync } from '../hooks/useAsync';
import { formatUnitPrice } from '../lib/format';
import { CURRENCY_CODES } from '../lib/guards';
import { catalogService } from '../services/catalogService';

export function PricesPage() {
  const prices = useAsync((signal) => catalogService.prices(signal), []);
  const rates = useAsync((signal) => catalogService.rates(signal), []);

  return (
    <>
      <PageHeader title="Price management" text="Set the pressing fee per kilogram for each currency. Live rates are for reference and never change these prices." />
      <AsyncView status={prices.status} error={prices.error} onRetry={prices.reload} loadingLabel="Loading prices">
        <div className="row g-3 mb-4">
          {(prices.data ?? []).map((price) => (
            <div key={`${price.currency}-${price.updatedAtUtc}`} className="col-md-4">
              <PriceEditor price={price} onSaved={prices.reload} />
            </div>
          ))}
        </div>
      </AsyncView>

      <section className="card glass" aria-labelledby="rates-title">
        <div className="card-body p-4">
          <h2 id="rates-title" className="h6 text-body-secondary mb-3">Live exchange rates</h2>
          <AsyncView status={rates.status} error={rates.error} onRetry={rates.reload} loadingLabel="Loading rates">
            {rates.data !== null && <RatesPanel rates={rates.data} />}
          </AsyncView>
          {prices.data !== null && prices.data.some((price) => price.equivalents !== null) && (
            <div className="table-responsive mt-4">
              <table className="table table-glass reference-table">
                <caption className="small text-body-secondary">Each admin price converted at the live rate, for comparison only</caption>
                <thead>
                  <tr>
                    <th scope="col">Admin price</th>
                    {CURRENCY_CODES.map((code) => (
                      <th key={code} scope="col" className="text-end">In {code}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {prices.data.map((price) => (
                    <tr key={price.currency}>
                      <th scope="row" className="num">{formatUnitPrice(price.pricePerKg, price.currency)}</th>
                      {CURRENCY_CODES.map((code) => {
                        const value = price.equivalents?.[code];
                        return <td key={code} className="text-end num">{value === undefined ? '–' : formatUnitPrice(value, code)}</td>;
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
