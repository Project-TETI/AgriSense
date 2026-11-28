import { copy } from '@/lib/copy/id';

const SKELETON_ROWS = [1, 2, 3];

export default function DashboardLoading() {
  return (
    <main id="konten-utama" className="min-w-0 flex-1 space-y-4 px-4 pb-24 pt-4 md:px-5">
      <span role="status" className="sr-only">
        {copy.states.loading}
      </span>
      <div className="h-11 w-2/3 rounded-card bg-white/60" />
      <div className="h-40 w-full rounded-card bg-white/60" />
      <div className="grid grid-cols-3 gap-3">
        {SKELETON_ROWS.map((tile) => (
          <div key={tile} className="h-20 rounded-card bg-white/60" />
        ))}
      </div>
      <div className="h-56 w-full rounded-card bg-white/60" />
      <div className="space-y-3">
        {SKELETON_ROWS.map((row) => (
          <div key={row} className="h-20 w-full rounded-card bg-white/60" />
        ))}
      </div>
    </main>
  );
}
