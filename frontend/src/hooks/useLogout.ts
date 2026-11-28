'use client';

import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import { routes } from '@/config/routes';
import { logout as requestLogout } from '@/services/auth';

export interface UseLogoutResult {
  logout: () => Promise<void>;
  pending: boolean;
  error: boolean;
}

/** Satu-satunya logika keluar; dipakai menu profil dan sidebar. */
export function useLogout(onSuccess?: () => void): UseLogoutResult {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  const router = useRouter();

  const logout = useCallback(async () => {
    setPending(true);
    setError(false);
    try {
      await requestLogout();
      onSuccess?.();
      router.push(routes.login);
    } catch {
      setError(true);
    } finally {
      setPending(false);
    }
  }, [onSuccess, router]);

  return { logout, pending, error };
}
