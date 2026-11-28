let accessToken: string | null = null;

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function clearAccessToken(): void {
  accessToken = null;
}

/** Di development, token dari env dipakai sebagai cadangan agar mudah diuji. */
export function getAccessToken(): string | null {
  if (accessToken) return accessToken;
  if (process.env.NODE_ENV !== 'production') {
    return process.env.NEXT_PUBLIC_DEV_ACCESS_TOKEN || null;
  }
  return null;
}
