import { ChevronDown } from 'lucide-react';
import { Skeleton, SkeletonRegion } from '@/components/ui/Skeleton';
import { HistoryRowSkeleton } from '@/components/riwayat/HistoryRowSkeleton';

/** Dua kelompok contoh: 3 kartu lalu 2 kartu, sama seperti daftar yang sebenarnya. */
const GROUPS: { key: string; rows: number[] }[] = [
  { key: 'group-1', rows: [1, 2, 3] },
  { key: 'group-2', rows: [1, 2] },
];

const CHIPS = ['chip-1', 'chip-2', 'chip-3', 'chip-4'];

/** Dipakai sebelum diketahui apakah riwayat kosong, jadi tidak ada rangka khusus layar kosong. */
export function HistorySkeleton() {
  return (
    <SkeletonRegion className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-3">
          {CHIPS.map((chip) => (
            <Skeleton key={chip} className="h-control w-full rounded-pill sm:w-28" />
          ))}
        </div>
        <div className="glass-2 flex h-control w-full items-center justify-between gap-2 rounded-pill px-4 sm:w-48">
          <Skeleton className="h-4 w-24 rounded-pill" />
          <ChevronDown className="h-5 w-5 shrink-0 text-brand-300" aria-hidden="true" />
        </div>
      </div>

      {GROUPS.map((group) => (
        <div key={group.key} className="space-y-3">
          <div className="flex items-center gap-2">
            <Skeleton className="h-4 w-24 rounded-pill" />
            <Skeleton className="h-4 w-10 rounded-pill" />
          </div>
          <ul className="space-y-3">
            {group.rows.map((row) => (
              <HistoryRowSkeleton key={row} />
            ))}
          </ul>
        </div>
      ))}

      <div className="flex flex-col items-center gap-2">
        <Skeleton className="h-control w-full max-w-xs rounded-card" />
        <Skeleton className="h-4 w-40 rounded-pill" />
      </div>
    </SkeletonRegion>
  );
}
