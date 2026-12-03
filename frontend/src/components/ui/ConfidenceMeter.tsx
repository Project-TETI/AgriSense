import { copy } from '@/lib/copy/id';
import { confidencePercent, formatConfidencePercent } from '@/lib/format';
import { confidenceLevelLabel } from '@/lib/inspection-result';
import { meterToneClasses, type MeterTone } from '@/config/periksa';

interface ConfidenceMeterProps {
  score: number;
  /** Dipakai bila persen sudah tertulis di dekatnya: hanya batang, tanpa label dan tanpa peran. */
  decorative?: boolean;
  /** Warna bar. Bawaan 'brand' (netral) untuk daftar; warna status hanya di kartu hasil. */
  tone?: MeterTone;
  /** Tampilkan kata tingkat yakin ("Sangat yakin") di samping angka. */
  showLevel?: boolean;
}

export function ConfidenceMeter({
  score,
  decorative = false,
  tone = 'brand',
  showLevel = false,
}: ConfidenceMeterProps) {
  const percent = confidencePercent(score);
  const label = formatConfidencePercent(percent);
  const toneClass = meterToneClasses[tone];

  if (decorative) {
    return (
      <span aria-hidden="true" className={`block h-1.5 w-full overflow-hidden rounded-pill ${toneClass.track}`}>
        <span className={`block h-full rounded-pill ${toneClass.fill}`} style={{ width: `${percent}%` }} />
      </span>
    );
  }

  const valueText = showLevel ? `${confidenceLevelLabel(percent)}, ${label}` : label;

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-baseline justify-between gap-x-2">
        <span className="whitespace-nowrap text-xs text-ink-muted">
          {copy.history.confidence}
        </span>
        <span className="whitespace-nowrap text-sm text-ink">
          {showLevel ? (
            <span className="font-semibold">{confidenceLevelLabel(percent)} · </span>
          ) : null}
          <span className="font-bold">{label}</span>
        </span>
      </div>
      <div
        className={`mt-1 h-2 w-full overflow-hidden rounded-pill ${toneClass.track}`}
        role="progressbar"
        aria-label={copy.history.confidence}
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuetext={valueText}
      >
        <div className={`h-full rounded-pill ${toneClass.fill}`} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
