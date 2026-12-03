'use client';

import { useId } from 'react';
import { copy, fillCopy } from '@/lib/copy/id';
import { resultTones, uncertainTips, type MeterTone } from '@/config/periksa';
import { confidenceLevelLabel, resultHeadline } from '@/lib/inspection-result';
import { formatConfidencePercent } from '@/lib/format';
import { ConfidenceMeter } from '@/components/ui/ConfidenceMeter';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { DiseaseInfoCard } from '@/components/periksa/DiseaseInfoCard';
import type { InspectionResult } from '@/types/inspection';

interface ResultStatusCardProps {
  result: InspectionResult;
  onRetry: () => void;
  /** Kalimat "Ditemukan di N titik" untuk satu penyakit. Bawaan true (Periksa/Riwayat). */
  showSpotCount?: boolean;
  /** Warna meter tingkat yakin utama. Bawaan: warna status (Periksa/Riwayat). */
  meterTone?: MeterTone;
  /** Ukuran label meter tingkat yakin utama. Bawaan 'default'. */
  meterSize?: 'default' | 'body';
}

/**
 * Satu kartu hasil untuk tiga keadaan (Sehat, Sakit, Belum pasti), dipakai di
 * Periksa dan detail Riwayat. Bagian dipisah garis tipis, tanpa kartu di dalam
 * kartu; warna status hanya di label, ikon, dan meter.
 */
export function ResultStatusCard({ result, onRetry, showSpotCount = true, meterTone, meterSize = 'default' }: ResultStatusCardProps) {
  const headingId = useId();
  const tone = resultTones[result.outcome];
  const texts = copy.periksa.resultCard;
  const diseases = result.outcome === 'diseased' ? result.detectedDiseases : [];

  const body =
    result.outcome === 'uncertain'
      ? texts.uncertainBody
      : diseases.length === 1
        ? showSpotCount
          ? fillCopy(texts.spotsBody, { count: String(diseases[0].count) })
          : null
        : diseases.length === 0
          ? copy.periksa.outcome.healthyBody
          : null;

  return (
    <section aria-labelledby={headingId} className="glass-1 divide-y divide-line rounded-card">
      <div className="space-y-4 p-5 md:p-6">
        <div className="space-y-2">
          <StatusBadge status={result.outcome} />
          <h2 id={headingId} className="break-words text-heading font-bold tracking-tight text-ink">
            {resultHeadline(result)}
          </h2>
          {body ? <p className="text-base text-ink-muted">{body}</p> : null}
        </div>
        <ConfidenceMeter score={result.confidencePercent / 100} tone={meterTone ?? tone.meterTone} size={meterSize} showLevel />
      </div>

      {diseases.length > 1 ? (
        <div className="p-5 md:p-6">
          <h3 className="text-title font-bold text-ink">{texts.detectionsTitle}</h3>
          <ul className="mt-2 divide-y divide-line">
            {diseases.map((disease) => (
              <li key={disease.className} className="space-y-2 py-3 last:pb-0">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <span className="min-w-0 break-words text-base font-semibold text-ink">
                    {disease.displayName}
                  </span>
                  <span className="text-sm text-ink-muted">
                    {fillCopy(texts.spots, { count: String(disease.count) })} ·{' '}
                    {confidenceLevelLabel(disease.confidencePercent)}{' '}
                    <strong className="font-bold text-ink">
                      {formatConfidencePercent(disease.confidencePercent)}
                    </strong>
                  </span>
                </div>
                <ConfidenceMeter score={disease.confidencePercent / 100} tone={tone.meterTone} decorative />
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {diseases.length > 0 ? (
        <div className="p-5 md:p-6">
          <DiseaseInfoCard diseases={diseases} />
        </div>
      ) : null}

      {result.outcome === 'uncertain' ? (
        <div className="space-y-4 p-5 md:p-6">
          <div>
            <h3 className="text-title font-bold text-ink">{texts.tipsTitle}</h3>
            <ul className="mt-2 divide-y divide-line">
              {uncertainTips.map((tip) => {
                const TipIcon = tip.icon;
                const text = copy.periksa.uncertainTips[tip.key];
                return (
                  <li key={tip.key} className="flex items-start gap-3 py-3 last:pb-0">
                    <TipIcon className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" aria-hidden="true" />
                    <span className="min-w-0">
                      <span className="block break-words text-base font-semibold text-ink">{text.title}</span>
                      <span className="block break-words text-sm text-ink-muted">{text.body}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
          <button type="button" onClick={onRetry} className="btn-primary h-control w-full px-6 text-base">
            {copy.periksa.outcome.uncertainRetry}
          </button>
        </div>
      ) : null}
    </section>
  );
}
