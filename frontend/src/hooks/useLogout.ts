'use client';

import { useCallback, useState } from 'react';
import { logout as requestLogout } from '@/services/auth';
import { useAuth } from '@/components/auth/AuthProvider';

export interface UseLogoutResult {
  logout: () => Promise<void>;
  pending: boolean;
  error: boolean;
}

/** Satu-satunya logika keluar; dipakai menu profil dan sidebar. */
export function useLogout(onSuccess?: () => void): UseLogoutResult {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  const { setUser } = useAuth();

  const logout = useCallback(async () => {
    setPending(true);
    setError(false);
    try {
      await requestLogout();
      setUser(null);
      onSuccess?.();
    } catch {
      setError(true);
    } finally {
      setPending(false);
    }
  }, [onSuccess, setUser]);

  return { logout, pending, error };
}
