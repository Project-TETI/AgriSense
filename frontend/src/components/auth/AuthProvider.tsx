'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { routes } from '@/config/routes';
import { copy } from '@/lib/copy/id';
import {
  AUTH_SESSION_EXPIRED_EVENT,
  clearAccessToken,
  getAccessToken,
} from '@/lib/auth-token';
import { AuthApiError, refreshSession, type AuthUser } from '@/services/auth';

type AuthStatus = 'checking' | 'authenticated' | 'unauthenticated' | 'error';

interface AuthContextValue {
  user: AuthUser | null;
  status: AuthStatus;
  setUser: (user: AuthUser | null) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function isPublicPath(pathname: string): boolean {
  return (
    pathname === routes.landing ||
    pathname === routes.login ||
    pathname === routes.register ||
    pathname === routes.forgotPassword
  );
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUserState] = useState<AuthUser | null>(null);
  const [status, setStatusState] = useState<AuthStatus>('checking');
  const [checkedPath, setCheckedPath] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const statusRef = useRef(status);
  const isPublic = isPublicPath(pathname);

  const setStatus = useCallback((nextStatus: AuthStatus) => {
    statusRef.current = nextStatus;
    setStatusState(nextStatus);
  }, []);

  const setUser = useCallback(
    (nextUser: AuthUser | null) => {
      setUserState(nextUser);
      setStatus(nextUser ? 'authenticated' : 'unauthenticated');
    },
    [setStatus],
  );

  useEffect(() => {
    const onSessionExpired = () => setUser(null);
    window.addEventListener(AUTH_SESSION_EXPIRED_EVENT, onSessionExpired);
    return () => window.removeEventListener(AUTH_SESSION_EXPIRED_EVENT, onSessionExpired);
  }, [setUser]);

  useEffect(() => {
    let active = true;

    if (isPublic) {
      setCheckedPath(pathname);
      if (statusRef.current !== 'authenticated') setUser(null);
      return () => {
        active = false;
      };
    }

    if (statusRef.current === 'authenticated' && getAccessToken()) {
      setCheckedPath(pathname);
      return () => {
        active = false;
      };
    }

    setCheckedPath(null);
    setStatus('checking');
    void refreshSession()
      .then((session) => {
        if (!active) return;
        setUser(session.user);
        setCheckedPath(pathname);
      })
      .catch((error: unknown) => {
        if (!active) return;
        clearAccessToken();
        setUserState(null);
        setStatus(error instanceof AuthApiError && error.status === 401 ? 'unauthenticated' : 'error');
        setCheckedPath(pathname);
      });

    return () => {
      active = false;
    };
  }, [isPublic, pathname, retryCount, setStatus, setUser]);

  useEffect(() => {
    if (!isPublic && checkedPath === pathname && status === 'unauthenticated') {
      router.replace(
        pathname === routes.home ? routes.landing : routes.login
      );
    }
  }, [checkedPath, isPublic, pathname, router, status]);

  const value = useMemo(() => ({ user, status, setUser }), [setUser, status, user]);

  if (isPublic) return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;

  if (status === 'authenticated' && checkedPath === pathname) {
    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
  }

  if (status === 'error' && checkedPath === pathname) {
    return (
      <AuthContext.Provider value={value}>
        <main
          id="konten-utama"
          className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center text-ink-muted"
        >
          <p role="alert">{copy.auth.sessionError}</p>
          <button
            type="button"
            onClick={() => setRetryCount((count) => count + 1)}
            className="btn-secondary min-h-touch px-5 text-base"
          >
            {copy.auth.retrySession}
          </button>
        </main>
      </AuthContext.Provider>
    );
  }

  return (
    <main
      id="konten-utama"
      role="status"
      aria-live="polite"
      className="flex min-h-screen items-center justify-center px-4 text-center text-ink-muted"
    >
      {copy.auth.checkingSession}
    </main>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth harus digunakan di dalam AuthProvider');
  return context;
}
