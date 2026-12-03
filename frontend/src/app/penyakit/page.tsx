import { Suspense } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { ProfileMenu } from '@/components/layout/ProfileMenu';
import { OfflineBanner } from '@/components/layout/OfflineBanner';
import { DiseaseListView } from '@/components/penyakit/DiseaseListView';
import { DiseaseCardSkeleton } from '@/components/penyakit/DiseaseCardSkeleton';
import { Skeleton, SkeletonRegion } from '@/components/ui/Skeleton';
import { copy } from '@/lib/copy/id';
import { routes } from '@/config/routes';
import { PageBackNav } from '@/components/ui/PageBackNav';
import { PageTitle } from '@/components/ui/PageTitle';

export const dynamic = 'force-dynamic';

const ACTIVE_NAV_ID = 'diseases';
const SKELETON_COUNT = [1, 2, 3, 4, 5, 6];
const SKELETON_CHIPS = [1, 2, 3, 4];

function ListFallback() {
  return (
    <SkeletonRegion className="space-y-6">
      <div className="space-y-3">
        <div className="lg:flex lg:items-center lg:gap-4">
          <Skeleton className="h-control w-full rounded-pill lg:w-80 lg:shrink-0" />
          <div className="mt-3 flex gap-2 lg:mt-0 lg:flex-1">
            {SKELETON_CHIPS.map((chip) => (
              <Skeleton key={chip} className="h-control w-24 shrink-0 rounded-pill" />
            ))}
          </div>
        </div>
        <Skeleton className="h-4 w-24 rounded-pill" />
      </div>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
        {SKELETON_COUNT.map((n) => (
          <DiseaseCardSkeleton key={n} />
        ))}
      </div>
    </SkeletonRegion>
  );
}

export default async function PenyakitPage() {
  return (
    <AppShell activeId={ACTIVE_NAV_ID}>
      <main id="konten-utama" className="w-full max-w-shell space-y-5 pb-8 pt-4 md:pb-6 lg:pt-5">
        <OfflineBanner />

        <header className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <PageBackNav
              fallbackHref={routes.home}
              parentLabel={copy.nav.home}
              currentLabel={copy.penyakit.title}
            />
            <PageTitle>{copy.penyakit.title}</PageTitle>
            <p className="mt-1 text-base text-ink-muted">{copy.penyakit.subtitle}</p>
          </div>
          <span className="hidden lg:block">
            <ProfileMenu />
          </span>
        </header>

        <Suspense fallback={<ListFallback />}>
          <DiseaseListView />
        </Suspense>
      </main>
    </AppShell>
  );
}
