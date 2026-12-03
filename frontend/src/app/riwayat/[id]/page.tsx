import { AppShell } from '@/components/layout/AppShell';
import { OfflineBanner } from '@/components/layout/OfflineBanner';
import { HistoryDetailView } from '@/components/riwayat/HistoryDetailView';
import { HistoryHeader } from '@/components/riwayat/HistoryHeader';
import { PageBackNav } from '@/components/ui/PageBackNav';
import { routes } from '@/config/routes';
import { copy } from '@/lib/copy/id';

interface HistoryDetailPageProps {
  params: { id: string };
}

const ACTIVE_NAV_ID = 'history';

export default async function HistoryDetailPage({ params }: HistoryDetailPageProps) {
  return (
    <AppShell activeId={ACTIVE_NAV_ID}>
      <main id="konten-utama" className="w-full max-w-shell space-y-5 pb-8 pt-4 md:pb-6 lg:pt-5">
        <OfflineBanner />
        <HistoryHeader
          backNav={
            <PageBackNav
              fallbackHref={routes.riwayat}
              parentLabel={copy.riwayat.title}
              currentLabel={copy.riwayat.detailTitle}
            />
          }
        />
        <HistoryDetailView id={params.id} />
      </main>
    </AppShell>
  );
}
