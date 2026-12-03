'use client';

import { useState } from 'react';
import { CircleAlert, Info, ShieldCheck, type LucideIcon } from 'lucide-react';
import { copy } from '@/lib/copy/id';
import type { DetectedDisease } from '@/types/inspection';

interface DiseaseInfoCardProps {
  diseases: DetectedDisease[];
}

function InfoBlock({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-line pt-4 first:border-t-0 first:pt-0">
      <h3 className="flex items-center gap-2 text-title font-bold text-ink">
        <Icon className="h-5 w-5 shrink-0 text-brand-700" aria-hidden="true" />
        {title}
      </h3>
      <div className="mt-1 break-words text-base text-ink-muted">{children}</div>
    </div>
  );
}

/**
 * Bagian informasi penyakit. Tidak punya kartu sendiri: dirender di dalam
 * ResultStatusCard di bawah garis pemisah.
 */
export function DiseaseInfoCard({ diseases }: DiseaseInfoCardProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  if (diseases.length === 0) return null;

  const safeIndex = selectedIndex < diseases.length ? selectedIndex : 0;
  const active = diseases[safeIndex];
  const info = active.info;

  return (
    <div className="space-y-4">
      {diseases.length > 1 ? (
        <div className="flex flex-wrap gap-2" role="tablist" aria-label={copy.periksa.resultCard.diseaseTabsLabel}>
          {diseases.map((disease, index) => {
            const selected = index === safeIndex;
            return (
              <button
                key={disease.className}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setSelectedIndex(index)}
                className={`min-h-touch max-w-full break-words rounded-pill px-4 py-1.5 text-left text-sm font-semibold transition-colors ${
                  selected ? 'bg-brand-700 text-white' : 'bg-brand-50 text-ink hover:bg-brand-100'
                }`}
              >
                {disease.displayName}
              </button>
            );
          })}
        </div>
      ) : null}

      {!active.catalogAvailable || !info ? (
        <InfoBlock icon={Info} title={active.displayName}>
          <p>{copy.periksa.resultCard.catalogMissing}</p>
        </InfoBlock>
      ) : (
        <div className="space-y-4">
          {info.about ? (
            <InfoBlock icon={Info} title={copy.periksa.info.about}>
              <p>{info.about}</p>
            </InfoBlock>
          ) : null}
          {info.cause ? (
            <InfoBlock icon={CircleAlert} title={copy.periksa.info.cause}>
              <p>{info.cause}</p>
            </InfoBlock>
          ) : null}
          {info.symptoms ? (
            <InfoBlock icon={CircleAlert} title={copy.periksa.info.symptoms}>
              <p>{info.symptoms}</p>
            </InfoBlock>
          ) : null}
          {info.actions && info.actions.length > 0 ? (
            <InfoBlock icon={ShieldCheck} title={copy.periksa.info.actions}>
              <ol className="list-decimal space-y-1 pl-5">
                {info.actions.map((action) => (
                  <li key={action}>{action}</li>
                ))}
              </ol>
            </InfoBlock>
          ) : null}
        </div>
      )}
    </div>
  );
}
