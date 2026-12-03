import { resultTones } from '@/config/periksa';
import type { InspectionOutcome } from '@/types/inspection';

interface StatusBadgeProps {
  status: InspectionOutcome;
  /** 'md' di kartu hasil, 'sm' di baris daftar yang kolomnya sempit. */
  size?: 'sm' | 'md';
}

const SIZE_CLASS = {
  sm: 'gap-1.5 px-2.5 py-1 text-xs',
  md: 'gap-1.5 px-3 py-0.5 text-sm',
} as const;

/**
 * Label status (Sehat/Sakit/Belum pasti) yang sama di kartu hasil dan baris daftar.
 * Warna + ikon + teks dari config/periksa resultTones, tidak pernah warna saja.
 */
export function StatusBadge({ status, size = 'md' }: StatusBadgeProps) {
  const tone = resultTones[status];
  const Icon = tone.icon;
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-pill border font-semibold ${SIZE_CLASS[size]} ${tone.labelClass}`}
    >
      <Icon className={`h-4 w-4 shrink-0 ${tone.iconClass}`} aria-hidden="true" />
      {tone.label}
    </span>
  );
}
