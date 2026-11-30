import { Suspense } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { OfflineBanner } from '@/components/layout/OfflineBanner';
import { HistoryHeader } from '@/components/riwayat/HistoryHeader';
import { HistorySkeleton } from '@/components/riwayat/HistorySkeleton';
import { HistoryView } from '@/components/riwayat/HistoryView';
import { getCurrentUser } from '@/services/dashboard';

/** Kelompok tanggal dihitung per permintaan, bukan saat build. */
export const dynamic = 'force-dynamic';

const ACTIVE_NAV_ID = 'history';

export default async function RiwayatPage() {
  const user = await getCurrentUser();

  return (
    <AppShell activeId={ACTIVE_NAV_ID} userName={user.name}>
      <main id="konten-utama" className="w-full max-w-shell space-y-5 pb-8 pt-4 md:pb-6 lg:pt-5">
        <OfflineBanner />
        <HistoryHeader userName={user.name} />
        <Suspense fallback={<HistorySkeleton />}>
          <HistoryView />
        </Suspense>
      </main>
    </AppShell>
  );
}
