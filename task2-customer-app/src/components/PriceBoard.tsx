import { useState } from 'react';
import { formatDateTime, formatUnitPrice } from '../lib/format';
import { CURRENCY_CODES } from '../lib/guards';
import type { Currency, Price } from '../types/api';

export function PriceBoard({ prices }: { prices: Price[] }) {
  const [currency, setCurrency] = useState<Currency>('NIS');
  const selected = prices.find((price) => price.currency === currency);

  return (
    <div>
      <div className="btn-group mb-3 currency-switch" role="group" aria-label="Show prices in">
        {CURRENCY_CODES.map((code) => (
          <button
            key={code}
            type="button"
            className={`btn btn-sm px-3 ${code === currency ? 'btn-light' : 'btn-outline-light'}`}
            aria-pressed={code === currency}
            onClick={() => setCurrency(code)}
          >
            {code}
          </button>
        ))}
      </div>
      {selected === undefined ? (
        <p className="text-body-secondary mb-0">No price is set for {currency} yet.</p>
      ) : (
        <>
          <p className="display-6 mb-1 num price-now">{formatUnitPrice(selected.pricePerKg, selected.currency)}</p>
          <p className="small text-body-secondary mb-3">Pressing service fee, set by the press. Updated {formatDateTime(selected.updatedAtUtc)}.</p>
          {selected.equivalents !== null && (
            <p className="small mb-0 equivalents">
              <span className="text-body-secondary">At today's rates this equals </span>
              {CURRENCY_CODES.filter((code) => code !== selected.currency).map((code, index) => {
                const value = selected.equivalents?.[code];
                return value === undefined ? null : (
                  <span key={code}>
                    {index > 0 && <span className="text-body-secondary"> or </span>}
                    <span className="num">{formatUnitPrice(value, code)}</span>
                  </span>
                );
              })}
            </p>
          )}
        </>
      )}
    </div>
  );
}
