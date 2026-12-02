import { copy } from '@/lib/copy/id';
import { confidencePercent, formatConfidencePercent } from '@/lib/format';

interface ConfidenceMeterProps {
  score: number;
  /** Dipakai bila persen sudah tertulis di dekatnya: hanya batang, tanpa label dan tanpa peran. */
  decorative?: boolean;
}

/** Isi bar selalu netral; warna status hanya dipakai di badge. */
export function ConfidenceMeter({ score, decorative = false }: ConfidenceMeterProps) {
  const percent = confidencePercent(score);
  const label = formatConfidencePercent(percent);

  if (decorative) {
    return (
      <span aria-hidden="true" className="block h-1.5 w-full overflow-hidden rounded-pill bg-brand-200">
        <span className="block h-full rounded-pill bg-brand-600" style={{ width: `${percent}%` }} />
      </span>
    );
  }

  return (
    <div className="w-full">
      <div className="flex items-baseline justify-between gap-2">
        <span className="whitespace-nowrap text-xs text-ink-muted">
          {copy.history.confidence}
        </span>
        <span className="whitespace-nowrap text-sm font-bold text-ink">{label}</span>
      </div>
      <div
        className="mt-1 h-2 w-full overflow-hidden rounded-pill bg-brand-200"
        role="progressbar"
        aria-label={copy.history.confidence}
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className="h-full rounded-pill bg-brand-600" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
