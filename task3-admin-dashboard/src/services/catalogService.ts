import { isExchangeRates, isPrice, listOf } from '../lib/guards';
import type { ExchangeRates, Price } from '../types/api';
import { requestAs } from './http';

export const catalogService = {
  prices: (signal?: AbortSignal): Promise<Price[]> => requestAs(listOf(isPrice), '/api/prices', { signal }),
  rates: (signal?: AbortSignal): Promise<ExchangeRates> => requestAs(isExchangeRates, '/api/exchange-rates', { signal }),
};
