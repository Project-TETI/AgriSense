import { ChevronRight, Leaf } from 'lucide-react';
import { Skeleton } from '@/components/ui/Skeleton';

/** Kartu baris NYATA dengan isi berupa blok netral: kelas dan tinggi sama dengan baris asli. */
export function HistoryRowSkeleton() {
  return (
    <li className="glass-2 history-row min-h-row rounded-card p-3 md:p-4">
      <span className="history-photo flex h-14 w-14 shrink-0 items-center justify-center rounded-item bg-brand-100 md:h-16 md:w-16">
        <Leaf className="h-6 w-6 text-brand-300" aria-hidden="true" />
      </span>

      <span className="history-name block">
        <Skeleton className="h-4 w-20 rounded-pill" />
        <Skeleton className="mt-2 h-5 w-3/5 rounded-pill" />
      </span>

      <span className="history-meta">
        <span className="history-badge">
          <Skeleton className="h-7 w-24 rounded-pill" />
        </span>
        <span className="history-score block">
          <Skeleton className="h-4 w-20 rounded-pill" />
          <Skeleton className="mt-1.5 hidden h-1.5 w-full rounded-pill md:block" />
        </span>
      </span>

      <span className="history-chevron">
        <ChevronRight className="h-5 w-5 shrink-0 text-brand-300" aria-hidden="true" />
      </span>
    </li>
  );
}
