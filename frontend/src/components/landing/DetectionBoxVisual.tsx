import { ScanLine } from 'lucide-react';
import { heroDetectionTones, type HeroDetection } from '@/config/landing';
import { copy } from '@/lib/copy/id';
import { formatConfidence } from '@/lib/format';

interface DetectionBoxVisualProps {
  detection: HeroDetection;
  showLabel?: boolean;
  active?: boolean;
  dimmed?: boolean;
}

/**
 * Gambar satu kotak deteksi contoh (garis warna status + chip "nama + persen"
 * di kiri atas), dipakai bersama oleh hero dan section langkah. Pembungkus yang
 * memberi posisi (tombol atau span) disediakan pemanggil.
 */
export function DetectionBoxVisual({
  detection,
  showLabel = true,
  active = false,
  dimmed = false,
}: DetectionBoxVisualProps) {
  const tone = heroDetectionTones[detection.tone];
  const name = copy.landing.heroPhoto.diseases[detection.labelKey];

  return (
    <>
      <span
        aria-hidden="true"
        className={`absolute inset-0 rounded border-2 transition-[opacity,background-color,box-shadow] motion-reduce:transition-none ${tone.stroke} ${
          active ? `${tone.fill} ring-2 ring-white` : ''
        } ${dimmed ? 'opacity-40' : ''}`}
      />
      {showLabel ? (
        <span
          aria-hidden="true"
          className={`absolute bottom-full left-0 mb-1 inline-flex origin-bottom-left items-center gap-1 whitespace-nowrap rounded px-1.5 py-0.5 text-xs font-semibold transition-[opacity,transform,box-shadow] motion-reduce:transition-none ${tone.label} ${
            active ? 'scale-105 shadow-2' : ''
          } ${dimmed ? 'opacity-40' : ''}`}
        >
          <ScanLine className="h-3 w-3 shrink-0" aria-hidden="true" />
          {name} {formatConfidence(detection.confidence)}
        </span>
      ) : null}
    </>
  );
}
