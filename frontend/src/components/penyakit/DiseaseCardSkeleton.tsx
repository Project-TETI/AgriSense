import { Skeleton } from '@/components/ui/Skeleton';
import type { DiseaseCardVariant } from '@/components/penyakit/DiseaseCard';

interface DiseaseCardSkeletonProps {
  variant?: DiseaseCardVariant;
}

/** Rangka satu kartu penyakit; dimensinya mengikuti DiseaseCard agar tidak ada layout shift. */
export function DiseaseCardSkeleton({ variant = 'feature' }: DiseaseCardSkeletonProps) {
  if (variant === 'row') {
    return (
      <div className="glass-2 flex min-h-row items-center gap-3 rounded-card p-3">
        <Skeleton className="h-14 w-14 shrink-0 rounded-card" />
        <div className="min-w-0 flex-1 space-y-1.5">
          <Skeleton className="h-5 w-2/3 rounded-pill" />
          <Skeleton className="h-5 w-16 rounded-pill" />
          <Skeleton className="h-4 w-full rounded-pill" />
        </div>
        <Skeleton className="h-5 w-5 shrink-0 rounded-pill" />
      </div>
    );
  }

  return (
    <div className="glass-1 flex h-full flex-col overflow-hidden rounded-card">
      <Skeleton className="aspect-[16/10] w-full" />
      <div className="flex flex-1 flex-col gap-2 p-4">
        <Skeleton className="h-6 w-3/4 rounded-pill" />
        <Skeleton className="h-4 w-1/2 rounded-pill" />
        <Skeleton className="h-4 w-full rounded-pill" />
        <Skeleton className="h-4 w-5/6 rounded-pill" />
        <Skeleton className="mt-auto h-5 w-24 self-end rounded-pill" />
      </div>
    </div>
  );
}
