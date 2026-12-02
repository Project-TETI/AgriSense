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

async function requestSession(
  endpoint: 'register' | 'login' | 'refresh',
  body?: RegisterCredentials | LoginCredentials,
): Promise<AuthSessionResponse> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), AUTH_REQUEST_TIMEOUT_MS);
  const headers = new Headers({
    Accept: 'application/json',
    'X-CSRF-Protection': '1',
  });
  if (body) headers.set('Content-Type', 'application/json');

  try {
    const response = await fetch(`${API_BASE_URL}/api/v1/auth/${endpoint}`, {
      method: 'POST',
      credentials: 'include',
      cache: 'no-store',
      headers,
      body: body ? JSON.stringify(body) : undefined,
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
    if (!isAuthSessionResponse(payload)) {
      throw new AuthApiError(response.status, 'INVALID_AUTH_RESPONSE', copy.auth.submitError);
    }
    setAccessToken(payload.access_token);
    return payload;
  } catch (error) {
    if (controller.signal.aborted) {
      throw new AuthApiError(408, 'AUTH_REQUEST_TIMEOUT', copy.auth.submitError);
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

export function register(credentials: RegisterCredentials): Promise<AuthSessionResponse> {
  return requestSession('register', credentials);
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
