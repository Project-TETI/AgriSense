import { AppShell } from '@/components/layout/AppShell';
import { TopBar } from '@/components/layout/TopBar';
import { OfflineBanner } from '@/components/layout/OfflineBanner';
import { Hero } from '@/components/dashboard/Hero';
import { SummaryPanel } from '@/components/dashboard/SummaryPanel';
import { WeeklyChart } from '@/components/dashboard/WeeklyChart';
import { DiseaseTips } from '@/components/dashboard/DiseaseTips';
import { RecentInspections } from '@/components/dashboard/RecentInspections';
import {
  getCurrentUser,
  getDashboardSummary,
  getDiseaseGuides,
  getFieldCondition,
  getRecentInspections,
} from '@/services/dashboard';

/** Sapaan & tanggal relatif dihitung per permintaan, bukan saat build. */
export const dynamic = 'force-dynamic';

const ACTIVE_NAV_ID = 'home';
const RECENT_LIMIT = 3;
const GUIDE_LIMIT = 3;

export default async function DashboardPage() {
  const [user, condition, summary, inspections, guides] = await Promise.all([
    getCurrentUser(),
    getFieldCondition(),
    getDashboardSummary(),
    getRecentInspections(RECENT_LIMIT),
    getDiseaseGuides(GUIDE_LIMIT),
  ]);

  return (
    <AppShell activeId={ACTIVE_NAV_ID} userName={user.name}>
      <main
        id="konten-utama"
        className="w-full max-w-shell space-y-5 pb-8 pt-4 md:pb-6 lg:pt-5"
      >
        <OfflineBanner />
        <TopBar userName={user.name} now={new Date()} condition={condition} />

        <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <Hero />
          </div>
          <div className="lg:col-span-5">
            <SummaryPanel summary={summary} />
          </div>
        </div>

        <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <RecentInspections inspections={inspections} />
          </div>
          <div className="lg:col-span-5">
            <WeeklyChart points={summary.weeklyActivity} />
          </div>
        </div>

        <DiseaseTips guides={guides} />
      </main>
    </AppShell>
  );
}
