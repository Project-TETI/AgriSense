'use client';

import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { copy } from '@/lib/copy/id';
import { useIsOffline } from '@/hooks/useOnlineStatus';
import { readDemoKey } from '@/services/inspection';

/** Strip lebar penuh di paling atas halaman; mendorong sidebar dan konten turun. */
export function ConnectionBanner() {
  const isOffline = useIsOffline();
  const [isDemoOffline, setIsDemoOffline] = useState(false);

  useEffect(() => {
    setIsDemoOffline(readDemoKey() === 'koneksi');
  }, []);

  if (!isOffline && !isDemoOffline) return null;

  return (
    <div
      role="status"
      className="flex w-full items-center justify-center gap-2 border-b border-status-caution-line bg-status-caution-soft px-4 py-2.5 text-center text-base font-semibold text-ink"
    >
      <WifiOff className="h-5 w-5 shrink-0 text-ink" aria-hidden="true" />
      {copy.periksa.failures.offlineBanner}
    </div>
  );
}
