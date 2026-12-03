import {
  clearAccessToken,
  getAccessToken,
  notifyAuthSessionExpired,
  setAccessToken,
} from '@/lib/auth-token';
import { copy } from '@/lib/copy/id';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? '';
const AUTH_REQUEST_TIMEOUT_MS = 15_000;

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  created_at: string;
}

export interface AuthSessionResponse {
  access_token: string;
  token_type: 'Bearer';
  expires_in: number;
  user: AuthUser;
}

export interface RegisterCredentials {
  name: string;
  email: string;
  password: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterVerificationResponse {
  verification_required: true;
  email: string;
  message: string;
}

export class AuthApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'AuthApiError';
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isAuthUser(value: unknown): value is AuthUser {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    value.id.length > 0 &&
    typeof value.name === 'string' &&
    typeof value.email === 'string' &&
    typeof value.created_at === 'string' &&
    Number.isFinite(Date.parse(value.created_at))
  );
}

function isAuthSessionResponse(value: unknown): value is AuthSessionResponse {
  return (
    isRecord(value) &&
    typeof value.access_token === 'string' &&
    value.access_token.length > 0 &&
    value.token_type === 'Bearer' &&
    typeof value.expires_in === 'number' &&
    Number.isSafeInteger(value.expires_in) &&
    value.expires_in > 0 &&
    isAuthUser(value.user)
  );
}

function toApiError(status: number, payload: unknown): AuthApiError {
  if (
    isRecord(payload) &&
    isRecord(payload.error) &&
    typeof payload.error.code === 'string' &&
    typeof payload.error.message === 'string'
  ) {
    return new AuthApiError(status, payload.error.code, payload.error.message);
  }

  return new AuthApiError(status, 'AUTH_REQUEST_FAILED', copy.auth.submitError);
}

function isRegisterVerificationResponse(value: unknown): value is RegisterVerificationResponse {
  return (
    isRecord(value) &&
    value.verification_required === true &&
    typeof value.email === 'string' &&
    typeof value.message === 'string'
  );
}

async function postAuthJson(
  endpoint: string,
  body?: unknown,
): Promise<{ status: number; payload: unknown }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), AUTH_REQUEST_TIMEOUT_MS);
  const headers = new Headers({
    Accept: 'application/json',
    'X-CSRF-Protection': '1',
  });
  if (body !== undefined) headers.set('Content-Type', 'application/json');

  try {
    const response = await fetch(`${API_BASE_URL}/api/v1/auth/${endpoint}`, {
      method: 'POST',
      credentials: 'include',
      cache: 'no-store',
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    let payload: unknown = null;
    try {
      payload = await response.json();
    } catch (error) {
      if (controller.signal.aborted) throw error;
      if (response.ok) {
        throw new AuthApiError(response.status, 'INVALID_AUTH_RESPONSE', copy.auth.submitError);
      }
    }

    if (!response.ok) throw toApiError(response.status, payload);
    return { status: response.status, payload };
  } catch (error) {
    if (controller.signal.aborted) {
      throw new AuthApiError(408, 'AUTH_REQUEST_TIMEOUT', copy.auth.submitError);
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

async function requestSession(
  endpoint: 'login' | 'refresh' | 'verify-email',
  body?: unknown,
): Promise<AuthSessionResponse> {
  const { status, payload } = await postAuthJson(endpoint, body);
  if (!isAuthSessionResponse(payload)) {
    throw new AuthApiError(status, 'INVALID_AUTH_RESPONSE', copy.auth.submitError);
  }
  setAccessToken(payload.access_token);
  return payload;
}

export async function register(
  credentials: RegisterCredentials,
): Promise<AuthSessionResponse | RegisterVerificationResponse> {
  const { status, payload } = await postAuthJson('register', credentials);
  if (isRegisterVerificationResponse(payload)) {
    return payload;
  }
  if (!isAuthSessionResponse(payload)) {
    throw new AuthApiError(status, 'INVALID_AUTH_RESPONSE', copy.auth.submitError);
  }
  setAccessToken(payload.access_token);
  return payload;
}

export function verifyEmail(email: string, code: string): Promise<AuthSessionResponse> {
  return requestSession('verify-email', { email, code });
}

export async function resendVerification(email: string): Promise<void> {
  await postAuthJson('resend-verification', { email });
}

export async function forgotPassword(email: string): Promise<void> {
  await postAuthJson('forgot-password', { email });
}

export async function resetPassword(email: string, code: string, newPassword: string): Promise<void> {
  await postAuthJson('reset-password', { email, code, new_password: newPassword });
}

export function login(credentials: LoginCredentials): Promise<AuthSessionResponse> {
  return requestSession('login', credentials);
}

let refreshInFlight: Promise<AuthSessionResponse> | null = null;

export function refreshSession(): Promise<AuthSessionResponse> {
  if (!refreshInFlight) {
    refreshInFlight = requestSession('refresh').finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

function waitForSignal<T>(promise: Promise<T>, signal?: AbortSignal): Promise<T> {
  if (!signal) return promise;
  if (signal.aborted) {
    return Promise.reject(
      signal.reason instanceof Error ? signal.reason : new DOMException('Aborted', 'AbortError'),
    );
  }
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => {
      reject(signal.reason instanceof Error ? signal.reason : new DOMException('Aborted', 'AbortError'));
    };
    signal.addEventListener('abort', onAbort, { once: true });
    promise.then(
      (value) => {
        signal.removeEventListener('abort', onAbort);
        resolve(value);
      },
      (error: unknown) => {
        signal.removeEventListener('abort', onAbort);
        reject(error);
      },
    );
  });
}

async function refreshForProtectedRequest(signal?: AbortSignal): Promise<string> {
  try {
    return (await waitForSignal(refreshSession(), signal)).access_token;
  } catch (error) {
    if (error instanceof AuthApiError && error.status === 401) {
      clearAccessToken();
      notifyAuthSessionExpired();
      throw new Error('UNAUTHORIZED');
    }
    throw error;
  }
}

export async function fetchWithAuth(path: string, init: RequestInit = {}): Promise<Response> {
  let token = getAccessToken();
  if (!token) token = await refreshForProtectedRequest(init.signal ?? undefined);

  const send = (accessToken: string) => {
    const headers = new Headers(init.headers);
    headers.set('Accept', headers.get('Accept') ?? 'application/json');
    headers.set('Authorization', `Bearer ${accessToken}`);
    return fetch(`${API_BASE_URL}${path}`, {
      ...init,
      cache: init.cache ?? 'no-store',
      credentials: 'include',
      headers,
    });
  };

  let response = await send(token);
  if (response.status !== 401) return response;

  token = await refreshForProtectedRequest(init.signal ?? undefined);
  response = await send(token);
  if (response.status === 401) {
    clearAccessToken();
    notifyAuthSessionExpired();
    throw new Error('UNAUTHORIZED');
  }
  return response;
}

export async function logout(): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/v1/auth/logout`, {
    method: 'POST',
    credentials: 'include',
    cache: 'no-store',
    headers: {
      Accept: 'application/json',
      'X-CSRF-Protection': '1',
    },
  });

  if (response.status !== 204) {
    let payload: unknown = null;
    try {
      payload = await response.json();
    } catch {
      if (response.ok) {
        throw new AuthApiError(response.status, 'INVALID_AUTH_RESPONSE', copy.auth.submitError);
      }
    }
    throw toApiError(response.status, payload);
  }

  clearAccessToken();
}
