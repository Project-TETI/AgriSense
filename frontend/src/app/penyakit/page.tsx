import { Suspense } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { ProfileMenu } from '@/components/layout/ProfileMenu';
import { OfflineBanner } from '@/components/layout/OfflineBanner';
import { DiseaseListView } from '@/components/penyakit/DiseaseListView';
import { DiseaseCardSkeleton } from '@/components/penyakit/DiseaseCardSkeleton';
import { SkeletonRegion } from '@/components/ui/Skeleton';
import { getCurrentUser } from '@/services/dashboard';
import { copy } from '@/lib/copy/id';

export const dynamic = 'force-dynamic';

const ACTIVE_NAV_ID = 'diseases';
const SKELETON_COUNT = [1, 2, 3, 4, 5, 6];

function ListFallback() {
  return (
    <SkeletonRegion className="space-y-6">
      <div className="glass-1 h-28 rounded-card" />
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
        {SKELETON_COUNT.map((n) => (
          <DiseaseCardSkeleton key={n} />
        ))}
      </div>
    </SkeletonRegion>
  );
}

export default async function PenyakitPage() {
  const user = await getCurrentUser();

  return (
    <AppShell activeId={ACTIVE_NAV_ID} userName={user.name}>
      <main id="konten-utama" className="w-full max-w-shell space-y-5 pb-8 pt-4 md:pb-6 lg:pt-5">
        <OfflineBanner />

        <header className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl font-bold tracking-tight text-ink">{copy.penyakit.title}</h1>
            <p className="mt-1 text-base text-ink-muted">{copy.penyakit.subtitle}</p>
          </div>
          <span className="hidden lg:block">
            <ProfileMenu userName={user.name} />
          </span>
        </header>

        <Suspense fallback={<ListFallback />}>
          <DiseaseListView />
        </Suspense>
      </main>
    </AppShell>
  );
}
