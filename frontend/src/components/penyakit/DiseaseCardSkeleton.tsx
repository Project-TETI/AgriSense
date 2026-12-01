import { Skeleton } from '@/components/ui/Skeleton';

/** Rangka satu kartu penyakit; dimensi mengikuti DiseaseCard agar tidak ada layout shift. */
export function DiseaseCardSkeleton() {
  return (
    <div className="glass-1 flex h-full flex-col rounded-card">
      {/* Fallback image block skeleton */}
      <Skeleton className="aspect-[16/10] w-full rounded-t-card" />

      <div className="flex flex-1 flex-col gap-2 p-4">
        {/* Category pill */}
        <Skeleton className="h-6 w-16 rounded-pill" />
        {/* Title */}
        <Skeleton className="h-6 w-3/4 rounded-pill" />
        {/* Description lines */}
        <Skeleton className="h-4 w-full rounded-pill" />
        <Skeleton className="h-4 w-5/6 rounded-pill" />
        <Skeleton className="h-4 w-2/3 rounded-pill" />
        {/* Footer */}
        <Skeleton className="mt-auto h-5 w-24 rounded-pill pt-2" />
      </div>
    </div>
  );
}
