import { AlertTriangle, CircleCheck, CircleHelp, Sun, Focus, Leaf, type LucideIcon } from 'lucide-react';
import { copy } from '@/lib/copy/id';
import { ConfidenceMeter } from '@/components/ui/ConfidenceMeter';
import type { InspectionResult } from '@/types/inspection';

interface ResultStatusCardProps {
  result: InspectionResult;
  onRetry: () => void;
}

const TONE: Record<
  InspectionResult['outcome'],
  { card: string; marker: string; markerIcon: string; title: string; icon: LucideIcon }
> = {
  diseased: {
    card: 'border-status-danger-line bg-status-danger-soft',
    marker: 'bg-status-danger',
    markerIcon: 'text-white',
    title: 'text-status-danger-ink',
    icon: AlertTriangle,
  },
  healthy: {
    card: 'border-status-healthy-line bg-status-healthy-soft',
    marker: 'bg-status-healthy',
    markerIcon: 'text-white',
    title: 'text-status-healthy-ink',
    icon: CircleCheck,
  },
  uncertain: {
    card: 'border-status-caution-line bg-status-caution-soft',
    marker: 'bg-status-caution',
    markerIcon: 'text-ink',
    title: 'text-status-caution-ink',
    icon: CircleHelp,
  },
};

const UNCERTAIN_TIPS: { key: keyof typeof copy.periksa.uncertainTips; icon: LucideIcon }[] = [
  { key: 'light', icon: Sun },
  { key: 'focus', icon: Focus },
  { key: 'angle', icon: Leaf },
];

export function ResultStatusCard({ result, onRetry }: ResultStatusCardProps) {
  const tone = TONE[result.outcome];
  const Icon = tone.icon;
  const score = result.confidencePercent / 100;

  return (
    <section className={`flex h-full flex-col gap-4 rounded-card border p-5 md:p-6 ${tone.card}`}>
      <div className="flex items-start gap-3">
        <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-pill ${tone.marker}`}>
          <Icon className={`h-6 w-6 ${tone.markerIcon}`} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className={`text-heading font-bold ${tone.title}`}>{copy.periksa.outcome[result.outcome]}</h2>
          {result.outcome === 'uncertain' ? (
            <p className="mt-1 text-base text-ink-muted">{copy.periksa.outcome.uncertainBody}</p>
          ) : (
            <p className="mt-1 text-base text-ink">
              {copy.periksa.result.plantLabel}: <strong>{result.plantName}</strong>
            </p>
          )}
          {result.outcome === 'healthy' ? (
            <p className="mt-1 text-base text-ink-muted">{copy.periksa.outcome.healthyBody}</p>
          ) : null}
        </div>
      </div>

      {result.outcome === 'diseased' && result.detectedDiseases.length > 0 ? (
        <div className="space-y-3">
          <p className="text-sm font-medium text-ink-muted">
            {copy.periksa.result.diseaseLabel} ({result.detectedDiseases.length})
          </p>
          <ul className="space-y-3">
            {result.detectedDiseases.map((disease) => (
              <li
                key={disease.className}
                className="rounded-item border border-status-danger-line bg-white/70 p-3 space-y-2"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-base font-bold text-ink">{disease.displayName}</span>
                  <span className="rounded-pill bg-status-danger-soft px-2.5 py-0.5 text-xs font-semibold text-status-danger-ink">
                    {disease.count} titik
                  </span>
                </div>
                <ConfidenceMeter score={disease.confidencePercent / 100} />
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <ConfidenceMeter score={score} />
      )}

      {result.outcome === 'uncertain' ? (
        <>
          <ul className="flex flex-col gap-3 border-t border-status-caution-line pt-4">
            {UNCERTAIN_TIPS.map((tip) => {
              const TipIcon = tip.icon;
              const text = copy.periksa.uncertainTips[tip.key];
              return (
                <li key={tip.key} className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-card bg-brand-50">
                    <TipIcon className="h-5 w-5 text-brand-700" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-base font-semibold text-ink">{text.title}</span>
                    <span className="block text-sm text-ink-muted">{text.body}</span>
                  </span>
                </li>
              );
            })}
          </ul>
          <button type="button" onClick={onRetry} className="btn-primary h-control w-full px-6 text-base">
            {copy.periksa.outcome.uncertainRetry}
          </button>
        </>
      ) : null}
    </section>
  );
}
