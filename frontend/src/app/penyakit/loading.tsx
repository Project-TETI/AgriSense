import { DiseaseCardSkeleton } from '@/components/penyakit/DiseaseCardSkeleton';
import { SkeletonRegion } from '@/components/ui/Skeleton';
import { copy } from '@/lib/copy/id';

const SKELETON_COUNT = [1, 2, 3, 4, 5, 6];

export default function PenyakitLoading() {
  return (
    <main id="konten-utama" className="w-full max-w-shell space-y-5 pb-8 pt-4 md:pb-6 lg:pt-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-ink">{copy.penyakit.title}</h1>
        <p className="mt-1 text-base text-ink-muted">{copy.penyakit.subtitle}</p>
      </div>
      <SkeletonRegion className="space-y-6">
        <div className="glass-1 h-28 rounded-card" />
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {SKELETON_COUNT.map((n) => (
            <DiseaseCardSkeleton key={n} />
          ))}
        </div>
      </SkeletonRegion>
    </main>
  );
}
