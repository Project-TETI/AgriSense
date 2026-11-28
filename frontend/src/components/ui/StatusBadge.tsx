import type { StatusPresentation } from '@/lib/inspection-status';

interface StatusBadgeProps {
  presentation: StatusPresentation;
}

/** Warna + ikon + teks, tidak pernah warna saja. */
export function StatusBadge({ presentation }: StatusBadgeProps) {
  const Icon = presentation.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-pill border px-2.5 py-1 text-xs font-semibold ${presentation.badgeClass}`}
    >
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      {presentation.label}
    </span>
  );
}
