import { Info, CircleAlert, ShieldCheck } from 'lucide-react';
import { copy } from '@/lib/copy/id';
import type { InspectionInfo } from '@/types/inspection';

interface DiseaseInfoCardProps {
  info: InspectionInfo;
}

export function DiseaseInfoCard({ info }: DiseaseInfoCardProps) {
  return (
    <section className="glass-1 flex flex-col gap-4 rounded-card p-5 md:p-6">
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
    </section>
  );
}
