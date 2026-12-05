import { API_BASE_URL } from '../config';
import { isProblem } from '../lib/guards';
import type { Guard } from '../lib/guards';
import { sessionStore } from './session';

export class ApiError extends Error {
  readonly status: number;
  readonly fieldErrors: Record<string, string>;

  constructor(message: string, status: number, fieldErrors: Record<string, string> = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

let unauthorizedHandler: (() => void) | null = null;

export const setUnauthorizedHandler = (handler: (() => void) | null): void => {
  unauthorizedHandler = handler;
};

const lowerFirst = (text: string): string => text.charAt(0).toLowerCase() + text.slice(1);

const readFieldErrors = (errors: Record<string, string[]> | undefined): Record<string, string> => {
  const result: Record<string, string> = {};
  if (errors === undefined) return result;
  for (const [field, messages] of Object.entries(errors)) {
    const first = Array.isArray(messages) ? messages[0] : undefined;
    if (first !== undefined) result[lowerFirst(field.replace(/^\$\./, ''))] = first;
  }
  return result;
};

const toApiError = async (response: Response): Promise<ApiError> => {
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    body = undefined;
  }
  if (response.status === 403) return new ApiError('You do not have permission to do this.', 403);
  if (isProblem(body)) {
    const fieldErrors = readFieldErrors(body.errors);
    const message = Object.values(fieldErrors)[0] ?? body.detail ?? body.title ?? `Request failed with status ${response.status}.`;
    return new ApiError(message, response.status, fieldErrors);
  }
  return new ApiError(`Request failed with status ${response.status}.`, response.status);
};

export async function request(path: string, init: RequestInit = {}): Promise<unknown> {
  const session = sessionStore.read();
  const headers = new Headers(init.headers);
  if (session !== null) headers.set('Authorization', `Bearer ${session.token}`);

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });
  } catch (error) {
    if (isAbort(error)) throw error;
    throw new ApiError('Could not reach the server. Check that the API is running.', 0);
  }

  if (response.status === 401 && session !== null) {
    sessionStore.clear();
    unauthorizedHandler?.();
    throw new ApiError('Your session has ended. Please sign in again.', 401);
  }
  if (!response.ok) throw await toApiError(response);
  if (response.status === 204) return undefined;
  return response.json();
}

export async function requestAs<T>(guard: Guard<T>, path: string, init: RequestInit = {}): Promise<T> {
  const data = await request(path, init);
  if (!guard(data)) throw new ApiError('The server sent an unexpected response.', 500);
  return data;
}

export const jsonInit = (method: 'POST' | 'PUT', body: unknown, signal?: AbortSignal): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
  signal,
});

export const toQueryString = (params: Record<string, string | number | undefined>): string => {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') query.set(key, String(value));
  }
  const text = query.toString();
  return text === '' ? '' : `?${text}`;
};

export const isAbort = (error: unknown): boolean => error instanceof DOMException && error.name === 'AbortError';

export const describeError = (error: unknown): string =>
  error instanceof Error ? error.message : 'Something went wrong. Please try again.';
