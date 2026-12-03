import { Suspense } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { OfflineBanner } from '@/components/layout/OfflineBanner';
import { HistoryHeader } from '@/components/riwayat/HistoryHeader';
import { PageBackNav } from '@/components/ui/PageBackNav';
import { routes } from '@/config/routes';
import { copy } from '@/lib/copy/id';
import { HistorySkeleton } from '@/components/riwayat/HistorySkeleton';
import { HistoryView } from '@/components/riwayat/HistoryView';

/** Kelompok tanggal dihitung per permintaan, bukan saat build. */
export const dynamic = 'force-dynamic';

const ACTIVE_NAV_ID = 'history';

export default async function RiwayatPage() {
  return (
    <AppShell activeId={ACTIVE_NAV_ID}>
      <main id="konten-utama" className="w-full max-w-shell space-y-5 pb-8 pt-4 md:pb-6 lg:pt-5">
        <OfflineBanner />
        <HistoryHeader
          backNav={
            <PageBackNav
              fallbackHref={routes.home}
              parentLabel={copy.nav.home}
              currentLabel={copy.riwayat.title}
            />
          }
        />
        <Suspense fallback={<HistorySkeleton />}>
          <HistoryView />
        </Suspense>
      </main>
    </AppShell>
  );
}
