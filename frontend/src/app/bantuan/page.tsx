import Link from 'next/link';
import { Camera, CheckCircle2, AlertTriangle, HelpCircle, BookOpen, History } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { OfflineBanner } from '@/components/layout/OfflineBanner';
import { ProfileMenu } from '@/components/layout/ProfileMenu';
import { PageBackNav } from '@/components/ui/PageBackNav';
import { copy, fillCopy } from '@/lib/copy/id';
import { routes } from '@/config/routes';
import { upload } from '@/config/upload';

/** Ikon kartu: tidak menyusut saat judul wrap. */
const iconBadge = 'flex h-10 w-10 shrink-0 items-center justify-center rounded-pill bg-brand-100 text-brand-700';
/** Judul kartu: lebih kecil di HP, sama seperti sebelumnya di sm ke atas. */
const cardTitle = 'min-w-0 text-base font-bold text-ink sm:text-lg';

export default function BantuanPage() {
  const texts = copy.help;

  return (
    <AppShell activeId="help">
      <main id="konten-utama" className="w-full max-w-shell space-y-5 pb-8 pt-4 md:pb-6 lg:pt-5">
        <OfflineBanner />

        <header className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <PageBackNav
              fallbackHref={routes.home}
              parentLabel={copy.nav.home}
              currentLabel={copy.nav.help}
            />
            <h1 className="text-xl font-bold tracking-tight text-ink">{texts.title}</h1>
            <p className="mt-1 text-base text-ink-muted">{texts.subtitle}</p>
          </div>
          <span className="hidden lg:block">
            <ProfileMenu />
          </span>
        </header>

        <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <article className="glass-1 space-y-3 rounded-card p-4 sm:p-5">
            <div className="flex items-center gap-2.5">
              <span className={iconBadge}>
                <Camera className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className={cardTitle}>{texts.photoTitle}</h2>
            </div>
            <ul className="list-disc space-y-2 pl-5 text-sm text-ink-muted">
              {texts.photoTips.map((tip) => (
                <li key={tip}>{fillCopy(tip, { maxMb: String(upload.maxSizeMb) })}</li>
              ))}
            </ul>
          </article>

          <article className="glass-1 space-y-3 rounded-card p-4 sm:p-5">
            <div className="flex items-center gap-2.5">
              <span className={iconBadge}>
                <HelpCircle className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className={cardTitle}>{texts.statusTitle}</h2>
            </div>
            <ul className="space-y-2.5 text-sm text-ink-muted">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-status-healthy-ink" aria-hidden="true" />
                <span>
                  <strong className="text-ink">{copy.status.healthy}:</strong> {texts.statusHealthy}
                </span>
              </li>
              <li className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-status-danger-ink" aria-hidden="true" />
                <span>
                  <strong className="text-ink">{copy.status.sick}:</strong> {texts.statusSick}
                </span>
              </li>
              <li className="flex items-start gap-2">
                <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-status-warn-ink" aria-hidden="true" />
                <span>
                  <strong className="text-ink">{copy.status.uncertain}:</strong> {texts.statusUncertain}
                </span>
              </li>
            </ul>
          </article>
        </section>

        <section className="glass-1 space-y-4 rounded-card p-4 sm:p-5">
          <h2 className={cardTitle}>{texts.quickTitle}</h2>
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link href={routes.periksa} className="btn-primary h-control w-full px-5 text-sm sm:w-auto">
              <Camera className="h-4 w-4 shrink-0" aria-hidden="true" />
              {texts.quickInspect}
            </Link>
            <Link href={routes.penyakit} className="btn-secondary h-control w-full px-5 text-sm sm:w-auto">
              <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
              {texts.quickDiseases}
            </Link>
            <Link href={routes.riwayat} className="btn-secondary h-control w-full px-5 text-sm sm:w-auto">
              <History className="h-4 w-4 shrink-0" aria-hidden="true" />
              {texts.quickHistory}
            </Link>
          </div>
          <p className="text-sm text-ink-muted">{texts.note}</p>
        </section>
      </main>
    </AppShell>
  );
}
