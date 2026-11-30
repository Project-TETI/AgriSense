import { HistoryHeader } from '@/components/riwayat/HistoryHeader';
import { HistorySkeleton } from '@/components/riwayat/HistorySkeleton';

export default function RiwayatLoading() {
  return (
    <main
      id="konten-utama"
      className="w-full max-w-shell space-y-5 px-4 pb-8 pt-4 md:pb-6 lg:px-0 lg:pt-5"
    >
      <HistoryHeader />
      <HistorySkeleton />
    </main>
  );
}
