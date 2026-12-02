'use client';

import { useState } from 'react';
import { Info, CircleAlert, ShieldCheck } from 'lucide-react';
import { copy } from '@/lib/copy/id';
import type { DetectedDisease } from '@/types/inspection';

interface DiseaseInfoCardProps {
  diseases: DetectedDisease[];
}

export function DiseaseInfoCard({ diseases }: DiseaseInfoCardProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  if (diseases.length === 0) return null;

  const safeIndex = selectedIndex < diseases.length ? selectedIndex : 0;
  const active = diseases[safeIndex];
  const info = active.info;

  return (
    <section className="glass-1 flex flex-col gap-4 rounded-card p-5 md:p-6">
      {diseases.length > 1 ? (
        <div className="flex flex-wrap gap-2 border-b border-line pb-3" role="tablist" aria-label="Penyakit terdeteksi">
          {diseases.map((disease, index) => {
            const selected = index === safeIndex;
            return (
              <button
                key={disease.className}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setSelectedIndex(index)}
                className={`min-h-9 rounded-pill px-3.5 py-1.5 text-sm font-semibold transition-colors ${
                  selected
                    ? 'bg-brand-700 text-white'
                    : 'bg-brand-50 text-ink hover:bg-brand-100'
                }`}
              >
                {disease.displayName} ({disease.count})
              </button>
            );
          })}
        </div>
      ) : null}

      {!active.catalogAvailable || !info ? (
        <p className="text-sm text-ink-muted">
          Informasi detail katalog belum tersedia untuk <strong>{active.displayName}</strong>.
        </p>
      ) : (
        <>
          {info.about ? (
            <div>
              <h3 className="flex items-center gap-2 text-base font-bold text-ink">
                <Info className="h-5 w-5 shrink-0 text-brand-700" aria-hidden="true" />
                {copy.periksa.info.about}
              </h3>
              <p className="mt-1 text-base text-ink-muted">{info.about}</p>
            </div>
          ) : null}

          {info.cause ? (
            <div className="border-t border-line pt-4">
              <h3 className="flex items-center gap-2 text-base font-bold text-ink">
                <CircleAlert className="h-5 w-5 shrink-0 text-brand-700" aria-hidden="true" />
                {copy.periksa.info.cause}
              </h3>
              <p className="mt-1 text-base text-ink-muted">{info.cause}</p>
            </div>
          ) : null}

          {info.symptoms ? (
            <div className="border-t border-line pt-4">
              <h3 className="flex items-center gap-2 text-base font-bold text-ink">
                <CircleAlert className="h-5 w-5 shrink-0 text-brand-700" aria-hidden="true" />
                {copy.periksa.info.symptoms}
              </h3>
              <p className="mt-1 text-base text-ink-muted">{info.symptoms}</p>
            </div>
          ) : null}

          {info.actions && info.actions.length > 0 ? (
            <div className="border-t border-line pt-4">
              <h3 className="flex items-center gap-2 text-base font-bold text-ink">
                <ShieldCheck className="h-5 w-5 shrink-0 text-brand-700" aria-hidden="true" />
                {copy.periksa.info.actions}
              </h3>
              <ol className="mt-2 list-decimal space-y-1 pl-6 text-base text-ink-muted">
                {info.actions.map((action) => (
                  <li key={action}>{action}</li>
                ))}
              </ol>
            </div>
          ) : null}
        </>
      )}
    </section>
  );
}
