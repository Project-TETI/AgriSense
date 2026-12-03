import { AppShell } from '@/components/layout/AppShell';
import { TopBar } from '@/components/layout/TopBar';
import { OfflineBanner } from '@/components/layout/OfflineBanner';
import { Hero } from '@/components/dashboard/Hero';
import { SummaryPanel } from '@/components/dashboard/SummaryPanel';
import { WeeklyChart } from '@/components/dashboard/WeeklyChart';
import { DiseaseTips } from '@/components/dashboard/DiseaseTips';
import { RecentInspections } from '@/components/dashboard/RecentInspections';

/** Sapaan & tanggal relatif dihitung per permintaan, bukan saat build. */
export const dynamic = 'force-dynamic';

const ACTIVE_NAV_ID = 'home';

export default function DashboardPage() {
  return (
    <AppShell activeId={ACTIVE_NAV_ID}>
      <main
        id="konten-utama"
        className="w-full max-w-shell space-y-5 pb-8 pt-4 md:pb-6 lg:pt-5"
      >
        <OfflineBanner />
        <TopBar now={new Date()} />

        <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <Hero />
          </div>
          <div className="lg:col-span-5">
            <SummaryPanel />
          </div>
        </div>

        <div className="grid grid-cols-1 items-stretch gap-5 xl:grid-cols-12">
          <div className="xl:order-2 xl:col-span-5">
            <WeeklyChart />
          </div>
          <div className="xl:order-1 xl:col-span-7">
            <RecentInspections />
          </div>
        </div>

        <DiseaseTips />
      </main>
    </AppShell>
  );
}
