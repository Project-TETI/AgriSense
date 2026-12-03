import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowDown, ArrowRight, BookOpen, Camera, ChevronRight,
  History, Leaf, MapPin,
} from 'lucide-react';
import { LandingNavbar } from '@/components/landing/LandingNavbar';
import { HeroDetectionPhoto } from '@/components/landing/HeroDetectionPhoto';
import { PhotoStepsSection } from '@/components/landing/PhotoStepsSection';
import { ResultSampleSection } from '@/components/landing/ResultSampleSection';
import { LeafPanelsSection } from '@/components/landing/LeafPanelsSection';
import { Reveal } from '@/components/landing/Reveal';
import { ctaPhoto, revealMotion } from '@/config/landing';
import { resultTones } from '@/config/periksa';
import { routes } from '@/config/routes';
import { copy, fillCopy } from '@/lib/copy/id';
import { revealDelay, revealRootStyle } from '@/lib/landing-reveal';
import type { InspectionOutcome } from '@/types/inspection';

export const metadata: Metadata = {
  title: 'AgriSense — Kenali Kondisi Tanaman dari Satu Foto',
  description: 'Kenali kondisi daun tanaman melalui pemeriksaan awal berbasis AI.',
};

const wrap = 'mx-auto w-full max-w-[1120px] px-5 sm:px-8';
/** Kartu: sama dengan kartu dashboard (glass-1 = latar solid putih, border line, shadow-2). */
const glass = 'glass-1 rounded-card';
/** Blok di dalam kartu: solid dan datar. */
const inner = 'rounded-item border border-line bg-brand-50';
const primary = 'btn-primary min-h-touch px-5 py-3 text-sm';
const secondary = 'btn-secondary min-h-touch px-5 py-3 text-sm';
const heading = 'text-[28px] font-extrabold leading-[1.18] tracking-[-0.035em] text-ink sm:text-[36px]';
const body = 'text-base leading-relaxed text-ink-muted';

const landingNavItems: [href: string, label: string][] = [
  ['#beranda', copy.landing.nav.items.home],
  ['#fitur', copy.landing.nav.items.features],
  ['#cara-kerja', copy.landing.nav.items.howItWorks],
  ['#tentang', copy.landing.nav.items.about],
];

const examples: { image: string; title: string; detail: string; status: InspectionOutcome }[] = [
  { image: '/images/penyakit/tomato/early_blight.jpg', title: 'Daun tomat', detail: 'Bercak daun', status: 'diseased' },
  { image: '/images/contoh-daun-baik.png', title: 'Foto daun', detail: 'Contoh kondisi sehat', status: 'healthy' },
  { image: '/images/penyakit/tomato/late_blight.jpg', title: 'Daun tomat', detail: 'Hawar daun', status: 'diseased' },
];

/** Titik peta (HEAD); status menentukan warna, sama dengan lencana riwayat. */
const mapDots: { x: number; y: number; status: InspectionOutcome }[] = [
  { x: 89, y: 68, status: 'healthy' },
  { x: 193, y: 128, status: 'healthy' },
  { x: 304, y: 58, status: 'diseased' },
  { x: 384, y: 159, status: 'healthy' },
  { x: 255, y: 171, status: 'diseased' },
];

const DOT_FILL: Record<InspectionOutcome, string> = {
  healthy: 'fill-status-healthy',
  diseased: 'fill-status-danger',
  uncertain: 'fill-ink-muted',
};
const DOT_BG: Record<InspectionOutcome, string> = {
  healthy: 'bg-status-healthy',
  diseased: 'bg-status-danger',
  uncertain: 'bg-ink-muted',
};
const mapLegend: InspectionOutcome[] = ['healthy', 'diseased'];

/**
 * Urutan muncul section riwayat (setelah judul dan penjelasan, langkah 0 dan 1):
 * panel peta, lalu penanda satu per satu, lalu baris daftar riwayat.
 */
const historyReveal = {
  mapMs: 2 * revealMotion.staggerMs,
  listPanelMs: 3 * revealMotion.staggerMs,
  markersMs: 5 * revealMotion.staggerMs,
  rowsMs: 5 * revealMotion.staggerMs + mapDots.length * revealMotion.markerStaggerMs,
};

/** Satu gaya untuk semua tautan footer: area ketuk 44px lewat padding (py-3 + baris 20px), teks 15px, fokus putih di latar gelap. */
const footerLink =
  'inline-flex items-center rounded-item py-3 text-nav text-brand-100 underline-offset-4 hover:text-white hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';

const footerLinks: { href: string; label: string }[] = [
  { href: routes.periksa, label: copy.landing.footer.links.periksa },
  { href: routes.penyakit, label: copy.landing.footer.links.penyakit },
  { href: routes.riwayat, label: copy.landing.footer.links.riwayat },
  { href: routes.monitoring, label: copy.landing.footer.links.monitoring },
  { href: routes.help, label: copy.landing.footer.links.help },
];

function Brand({ dark = false }: { dark?: boolean }) {
  return (
    <Link href="/landing" className={`inline-flex shrink-0 items-center gap-2.5 rounded-item ${dark ? 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white' : ''}`} aria-label="AgriSense — Beranda">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center surface-accent rounded-item shadow-1">
        <Leaf className="h-5 w-5" aria-hidden="true" />
      </span>
      <span>
        <span className={`block text-lg font-bold leading-tight tracking-tight ${dark ? 'text-white' : 'text-ink'}`}>
          Agri<span className={dark ? 'text-brand-200' : 'text-brand-700'}>Sense</span>
        </span>
        <span className={`block text-xs ${dark ? 'text-brand-200' : 'text-ink-muted'}`}>{copy.app.tagline}</span>
      </span>
    </Link>
  );
}

function HistoryPreview() {
  return (
    <div className={`reveal-item ${glass} flex flex-col p-4 sm:p-5`} style={revealDelay(0, 0, historyReveal.listPanelMs)}>
      <h3 className="flex items-center gap-2 text-base font-extrabold"><History className="h-5 w-5 text-brand-700" aria-hidden="true" /> Riwayat pemeriksaan</h3>
      <div className="mt-4 flex-1 space-y-2.5">
        {examples.map((item, index) => (
          <div key={item.image} className={`reveal-item ${inner} flex flex-wrap items-center gap-3 p-2.5 sm:flex-nowrap`} style={revealDelay(index, revealMotion.staggerMs, historyReveal.rowsMs)}>
            <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-item bg-brand-100"><Image src={item.image} alt="" fill sizes="48px" className="object-cover" /></div>
            <div className="min-w-0 flex-1"><p className="text-sm font-bold">{item.title}</p><p className="text-xs text-ink-muted">{item.detail}</p></div>
            <span className={`rounded-pill border px-2.5 py-1 text-xs font-semibold ${resultTones[item.status].labelClass}`}>{resultTones[item.status].label}</span>
          </div>
        ))}
      </div>
      <div className="mt-auto pt-4"><Link href={routes.riwayat} className={`${secondary} w-full`}>{copy.landing.history.seeAll} <ChevronRight className="h-4 w-4" aria-hidden="true" /></Link></div>
    </div>
  );
}

function MapPreview() {
  return (
    <div className={`reveal-item ${glass} flex flex-col p-4 sm:p-5`} style={revealDelay(0, 0, historyReveal.mapMs)}>
      <h3 className="flex items-center gap-2 text-base font-extrabold"><MapPin className="h-5 w-5 text-brand-700" aria-hidden="true" /> Peta monitoring</h3>
      <svg viewBox="0 0 500 230" className="mt-4 block w-full rounded-item border border-line bg-brand-50" role="img" aria-label={copy.landing.history.mapLabel}>
        <path d="M0 0H500V35L405 70 320 35 220 78 110 31 0 70Z M0 230V150L105 120 185 174 285 136 392 190 500 151V230Z" className="fill-brand-200" />
        <path d="M0 80L105 43 211 91 302 43 398 86 500 54M0 190L110 137 204 190 295 151 390 207 500 170" fill="none" className="stroke-brand-300" strokeWidth="2" />
        <path d="M-10 92Q120 37 205 108T510 125M84 -10Q156 77 104 138T148 240M350 -10Q312 85 374 147T410 240M-10 209L510 42" fill="none" className="stroke-white" strokeWidth="10" />
        <path d="M-10 92Q120 37 205 108T510 125M84 -10Q156 77 104 138T148 240M350 -10Q312 85 374 147T410 240" fill="none" className="stroke-line" strokeWidth="1.5" />
        {mapDots.map(({ x, y, status }, index) => <g key={`${x}-${y}`} className="reveal-item reveal-item--pop" style={revealDelay(index, revealMotion.markerStaggerMs, historyReveal.markersMs)}><circle cx={x} cy={y} r="19" className={DOT_FILL[status]} opacity=".23"/><circle cx={x} cy={y} r="7" className={`stroke-white ${DOT_FILL[status]}`} strokeWidth="2"/></g>)}
      </svg>
      <div className="mt-3 flex flex-wrap gap-4 text-xs font-medium text-ink-muted">{mapLegend.map((status) => <span key={status} className="flex items-center gap-1.5"><span className={`h-2.5 w-2.5 rounded-pill ${DOT_BG[status]}`} /> {resultTones[status].label}</span>)}</div>
      <div className="mt-auto pt-4"><Link href={routes.monitoring} className={`${secondary} w-full`}>{copy.landing.history.openMap} <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link></div>
    </div>
  );
}

export default function LandingPage() {
  return (
    <div data-smooth-scroll style={revealRootStyle} className="min-h-screen bg-[#E8F5F2] bg-[linear-gradient(135deg,#E8F5F2_0%,#DCEDE8_50%,#E5F5F0_100%)] text-ink">
      <LandingNavbar containerClassName={wrap} brand={<Brand />} navItems={landingNavItems}>
        <nav aria-label={copy.landing.nav.label} className="order-last flex w-full flex-wrap items-center justify-center gap-1 text-sm font-semibold text-ink-muted lg:order-none lg:w-auto">
          {landingNavItems.map(([href, label]) => <a key={href} href={href} className="rounded-item px-3 py-2 hover:bg-brand-50 hover:text-brand-700">{label}</a>)}
        </nav>
        <div className="flex items-center gap-1.5 sm:gap-2"><Link href={routes.login} className="rounded-item px-3 py-2 text-sm font-bold text-brand-700 hover:bg-brand-50">{copy.landing.nav.login}</Link><Link href={routes.register} className="btn-primary min-h-touch px-3.5 py-2 text-sm">{copy.landing.nav.register}</Link></div>
      </LandingNavbar>

      <main id="konten-utama" tabIndex={-1}>
        {/* 01 / HERO — editorial layout from the landing reference */}
        <section id="beranda" className="scroll-mt-40">
          {/* Tanpa kartu pembungkus: isi langsung di atas latar, tepi = kontainer navbar (wrap). */}
          <div className={`${wrap} pb-14 pt-6 sm:pb-16 sm:pt-8 lg:pb-20 lg:pt-12`}>
              <div className="grid items-center gap-10 md:grid-cols-[1.12fr_0.88fr] md:gap-8 lg:gap-12">
                <div className="reveal-load min-w-0">
                  <h1 className="max-w-[530px] text-[37px] font-extrabold leading-[1.12] tracking-[-0.045em] sm:text-[48px] lg:text-[52px]">Kenali Kondisi Tanaman <span className="text-brand-700">dari Satu Foto.</span></h1>
                  <p className="mt-5 max-w-[490px] text-base leading-[1.75] text-ink-muted sm:text-[17px]">AgriSense membantu Anda memeriksa kondisi tanaman melalui foto daun dengan bantuan AI, lalu memberikan informasi penyakit dan langkah pengendalian awal yang relevan.</p>
                  <div className="mt-7 flex flex-wrap gap-3"><Link href={routes.periksa} className={primary}><Camera className="h-5 w-5" aria-hidden="true" /> Mulai Periksa <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link><a href="#cara-kerja" className={secondary}><BookOpen className="h-4 w-4" aria-hidden="true" /> Pelajari cara kerja</a></div>
                  <div className="mt-7 grid max-w-[420px] grid-cols-2 gap-4 border-t border-line pt-5"><div><p className="text-lg font-extrabold text-brand-700">Berbasis AI</p><p className="mt-1 text-xs leading-relaxed text-ink-muted">Pemeriksaan awal dari foto</p></div><div><p className="text-lg font-extrabold text-brand-700">Praktis</p><p className="mt-1 text-xs leading-relaxed text-ink-muted">Informasi dalam satu aplikasi</p></div></div>
                </div>
                <div className="reveal-load min-w-0" style={revealDelay(1, revealMotion.heroStaggerMs)}>
                  <HeroDetectionPhoto />
                </div>
              </div>
          </div>
        </section>

        {/* 02 / PHOTO INSPECTION */}
        <section id="cara-kerja" className="scroll-mt-20 md:scroll-mt-32 lg:scroll-mt-24">
          <PhotoStepsSection
            containerClassName={wrap}
            intro={
              <>
                <h2 className={`${heading} max-w-[420px]`}>{copy.landing.howItWorks.title}</h2>
                <p className={`${body} mt-4`}>{copy.landing.howItWorks.body}</p>
              </>
            }
            cta={
              <Link href={routes.periksa} className={`${primary} w-full sm:w-auto`}>
                <Camera className="h-4 w-4" aria-hidden="true" /> {copy.landing.howItWorks.cta}
              </Link>
            }
          />
        </section>

        {/* 03 / RESULT TRANSPARENCY */}
        <section id="fitur" className="scroll-mt-20 bg-brand-100 md:scroll-mt-32 lg:scroll-mt-24">
          <div className={`${wrap} py-12 sm:py-16`}>
            <Reveal>
              <h2 className={`reveal-item ${heading} mt-3 max-w-[720px]`} style={revealDelay(0)}><span className="text-brand-700">{copy.landing.resultSample.titleHighlight}</span>{copy.landing.resultSample.titleRest}</h2>
              <p className={`reveal-item ${body} mt-3 max-w-[650px]`} style={revealDelay(1)}>{copy.landing.resultSample.body}</p>
            </Reveal>
            <ResultSampleSection />
          </div>
        </section>

        {/* 04 / EDUCATION — the three thematic cards in the reference */}
        <section id="edukasi" className="scroll-mt-40">
          <div className={`${wrap} py-12 sm:py-16`}>
            <Reveal className="mx-auto max-w-[670px] text-center"><h2 className={`reveal-item ${heading}`} style={revealDelay(0)}>{copy.landing.education.title}</h2><p className={`reveal-item ${body} mt-3`} style={revealDelay(1)}>{copy.landing.education.body}</p></Reveal>
            <LeafPanelsSection />
          </div>
        </section>

        {/* 05 / HISTORY AND MONITORING */}
        <section className="bg-brand-100">
          <div className={`${wrap} py-12 sm:py-16`}><Reveal><h2 className={`reveal-item ${heading} max-w-[740px]`} style={revealDelay(0)}>{copy.landing.history.title}</h2><p className={`reveal-item ${body} mt-3 max-w-[650px]`} style={revealDelay(1)}>{copy.landing.history.body}</p></Reveal><Reveal className="mt-8 grid gap-5 lg:grid-cols-[0.9fr_1.1fr]"><HistoryPreview /><MapPreview /></Reveal><p className="mt-4 text-sm text-ink-muted">{copy.landing.history.note}</p></div>
        </section>

        {/* 06 / FINAL CTA */}
        <section id="tentang" className="scroll-mt-20 md:scroll-mt-32 lg:scroll-mt-24">
          <Reveal className={`${wrap} py-12 sm:py-16`}>
            <div className="reveal-item grid gap-6 rounded-card bg-brand-700 p-7 text-white sm:p-10 md:grid-cols-5 md:items-stretch md:gap-10">
              <div className="min-w-0 md:col-span-3 md:self-center">
                <h2 className="max-w-[590px] text-[30px] font-extrabold leading-tight tracking-tight sm:text-[38px]">{copy.landing.cta.title}</h2>
                <p className="mt-4 max-w-[560px] text-base leading-relaxed text-brand-50">{copy.landing.cta.body}</p>
                <div className="mt-6 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
                  <Link href={routes.periksa} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-card bg-brand-50 px-5 py-3 text-sm font-bold text-brand-800 shadow-1 hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:w-auto"><Camera className="h-4 w-4 shrink-0" aria-hidden="true" /> {copy.landing.cta.primary}</Link>
                  <a href="#cara-kerja" className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-card border-2 border-white/70 bg-white/10 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-white/15 active:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-reduce:transition-none sm:w-auto">{copy.landing.cta.howItWorks} <ArrowDown className="h-4 w-4 shrink-0" aria-hidden="true" /></a>
                </div>
                <p className="mt-5 text-sm leading-relaxed text-brand-50">{copy.landing.cta.note}</p>
              </div>
              <div className="leaf-panel relative aspect-[4/3] min-w-0 overflow-hidden bg-brand-800 md:col-span-2 md:aspect-auto md:h-full">
                <Image src={ctaPhoto.src} alt={copy.landing.cta.photoAlt} fill sizes="(min-width: 768px) 40vw, 100vw" className="object-cover" style={{ objectPosition: ctaPhoto.focus }} />
              </div>
            </div>
          </Reveal>
        </section>
      </main>

      <footer className="bg-ink text-brand-100">
        <div className={`${wrap} pb-6 pt-10`}>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
            <Brand dark />
            <nav aria-label={copy.landing.footer.navLabel} className="min-w-0">
              <ul className="grid grid-cols-2 gap-x-8 md:flex md:flex-wrap md:gap-x-8">
                {footerLinks.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className={footerLink}>{link.label}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
          <div className="mt-3 border-t border-brand-800 pt-6 text-xs text-brand-200">{fillCopy(copy.landing.footer.copyright, { year: String(new Date().getFullYear()) })}</div>
        </div>
      </footer>
    </div>
  );
}
