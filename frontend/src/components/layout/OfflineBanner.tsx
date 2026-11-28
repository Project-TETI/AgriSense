'use client';

import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { copy } from '@/lib/copy/id';

export function OfflineBanner() {
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    const sync = () => setIsOffline(!window.navigator.onLine);
    sync();
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    return () => {
      window.removeEventListener('online', sync);
      window.removeEventListener('offline', sync);
    };
  }, []);

  if (!isOffline) return null;

  return (
    <div
      role="status"
      className="flex items-start gap-3 rounded-card border border-status-caution-line bg-status-caution-soft px-4 py-3 text-sm font-semibold text-status-caution-ink"
    >
      <WifiOff className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      <p>{copy.states.offline}</p>
    </div>
  );
}
