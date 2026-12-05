export const API_BASE_URL: string = (import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5001').replace(/\/$/, '');
export const SESSION_KEY = 'olive-press-admin-session';
export const REFRESH_MS = 20000;
export const SEARCH_DELAY_MS = 300;
