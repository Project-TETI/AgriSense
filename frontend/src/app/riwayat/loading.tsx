import { HistoryHeader } from '@/components/riwayat/HistoryHeader';
import { PageBackNav } from '@/components/ui/PageBackNav';
import { routes } from '@/config/routes';
import { copy } from '@/lib/copy/id';
import { HistorySkeleton } from '@/components/riwayat/HistorySkeleton';

export default function RiwayatLoading() {
  return (
    <main
      id="konten-utama"
      className="w-full max-w-shell space-y-5 px-4 pb-8 pt-4 md:pb-6 lg:px-0 lg:pt-5"
    >
      <HistoryHeader
        backNav={
          <PageBackNav
            fallbackHref={routes.home}
            parentLabel={copy.nav.home}
            currentLabel={copy.riwayat.title}
          />
        }
      />
      <HistorySkeleton />
    </main>
  );
}
