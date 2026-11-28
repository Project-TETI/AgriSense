import { Leaf } from 'lucide-react';
import { copy } from '@/lib/copy/id';

export function EmptyState() {
  return (
    <div className="flex flex-col items-center gap-2 rounded-card border border-dashed border-line px-4 py-8 text-center">
      <Leaf className="h-8 w-8 text-brand-600" aria-hidden="true" />
      <p className="text-base font-bold text-ink">{copy.history.emptyTitle}</p>
      <p className="text-sm text-ink-muted">{copy.history.emptyBody}</p>
    </div>
  );
}
