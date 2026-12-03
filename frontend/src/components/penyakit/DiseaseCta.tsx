import Link from 'next/link';
import { Camera, Lightbulb } from 'lucide-react';
import { copy } from '@/lib/copy/id';
import { routes } from '@/config/routes';

/** CTA card: "Daun tanamanmu bermasalah?" */
export function DiseaseCta() {
  return (
    <section className="surface-accent flex flex-col items-start gap-4 rounded-card p-6 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-pill bg-white/20">
          <Lightbulb className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <p className="text-base font-bold">{copy.penyakit.ctaTitle}</p>
          <p className="mt-1 text-sm opacity-90">{copy.penyakit.ctaBody}</p>
        </div>
      </div>
      <Link
        href={routes.periksa}
        className="btn-primary min-h-touch shrink-0 px-6 text-sm"
      >
        <Camera className="h-5 w-5 shrink-0" aria-hidden="true" />
        {copy.penyakit.ctaAction}
      </Link>
    </section>
  );
}

/** Info banner: "Bukan pengganti ahli" */
export function DiseaseBanner() {
  return (
    <div className="flex items-start gap-2 rounded-item bg-brand-50 p-3">
      <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" aria-hidden="true" />
      <p className="text-sm text-ink-muted">
        <span className="font-bold text-ink">{copy.penyakit.banner}.</span>{' '}
        {copy.penyakit.bannerBody}
      </p>
    </div>
  );
}
