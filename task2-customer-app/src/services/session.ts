import { SESSION_KEY } from '../config';
import { isAuthResponse } from '../lib/guards';
import type { AuthResponse } from '../types/api';

const storage = (): Storage | null => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};

export const sessionStore = {
  read(): AuthResponse | null {
    const raw = storage()?.getItem(SESSION_KEY);
    if (raw === null || raw === undefined) return null;
    try {
      const parsed: unknown = JSON.parse(raw);
      if (!isAuthResponse(parsed) || Date.parse(parsed.expiresAtUtc) <= Date.now()) {
        storage()?.removeItem(SESSION_KEY);
        return null;
      }
      return parsed;
    } catch {
      storage()?.removeItem(SESSION_KEY);
      return null;
    }
  },
  write(session: AuthResponse): void {
    storage()?.setItem(SESSION_KEY, JSON.stringify(session));
  },
  clear(): void {
    storage()?.removeItem(SESSION_KEY);
  },
};
