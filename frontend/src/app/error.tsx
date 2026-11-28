'use client';

import { ErrorState } from '@/components/dashboard/ErrorState';

export default function DashboardError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main id="konten-utama" className="mx-auto w-full max-w-3xl px-4 py-6">
      <ErrorState onRetry={reset} />
    </main>
  );
}
