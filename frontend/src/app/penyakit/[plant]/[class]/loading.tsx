import { Skeleton, SkeletonRegion } from '@/components/ui/Skeleton';
import { copy } from '@/lib/copy/id';

export default function PenyakitDetailLoading() {
  return (
    <main id="konten-utama" className="w-full max-w-shell space-y-5 pb-8 pt-4 md:pb-6 lg:pt-5">
      <SkeletonRegion className="space-y-6">
        <Skeleton className="h-5 w-48 rounded-pill" />
        <div className="grid gap-6 xl:grid-cols-2">
          <Skeleton className="aspect-[16/10] w-full rounded-card" />
          <div className="space-y-4">
            <div className="space-y-2">
              <Skeleton className="h-6 w-20 rounded-pill" />
              <Skeleton className="h-8 w-3/4 rounded-pill" />
            </div>
            <Skeleton className="h-32 w-full rounded-card" />
            <Skeleton className="h-24 w-full rounded-card" />
            <Skeleton className="h-40 w-full rounded-card" />
          </div>
        </div>
      </SkeletonRegion>
    </main>
  );
}
