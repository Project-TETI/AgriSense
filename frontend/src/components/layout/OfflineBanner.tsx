'use client';

import { WifiOff } from 'lucide-react';
import { copy } from '@/lib/copy/id';
import { useIsOffline } from '@/hooks/useOnlineStatus';

export function OfflineBanner() {
  const isOffline = useIsOffline();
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
