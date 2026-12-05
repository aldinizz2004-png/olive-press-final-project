import { isAuthResponse, isUser } from '../lib/guards';
import type { AuthResponse, User } from '../types/api';
import { jsonInit, requestAs } from './http';

export interface RegisterInput {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}

export const authService = {
  login: (email: string, password: string): Promise<AuthResponse> =>
    requestAs(isAuthResponse, '/api/auth/login', jsonInit('POST', { email, password })),
  register: (input: RegisterInput): Promise<AuthResponse> =>
    requestAs(isAuthResponse, '/api/auth/register', jsonInit('POST', { ...input, phone: input.phone.trim() === '' ? null : input.phone })),
  me: (signal?: AbortSignal): Promise<User> => requestAs(isUser, '/api/auth/me', { signal }),
};
