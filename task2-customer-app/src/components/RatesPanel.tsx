import { formatDateTime, formatNumber } from '../lib/format';
import { CURRENCY_CODES } from '../lib/guards';
import type { ExchangeRates } from '../types/api';

export function RatesPanel({ rates }: { rates: ExchangeRates }) {
  return (
    <div className="rates">
      <div className="d-flex flex-wrap gap-2">
        {CURRENCY_CODES.map((code) => (
          <div key={code} className="rate-chip">
            <span className="text-body-secondary small">1 USD =</span>
            <strong className="ms-1">{formatNumber(rates.rates[code], 4)} {code}</strong>
          </div>
        ))}
      </div>
      <p className="small text-body-secondary mt-2 mb-0 rates-meta">
        Updated {formatDateTime(rates.lastUpdatedUtc)}
        {rates.isStale && <span className="text-warning ms-2">The live source is unreachable, showing the last known rates.</span>}
        <span className="d-block mt-1">
          <a href={rates.attributionUrl} target="_blank" rel="noreferrer" className="link-light">
            {rates.attribution}
          </a>
        </span>
      </p>
    </div>
  );
}
