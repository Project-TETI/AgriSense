import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight, ArrowUpRight, BookOpen, Camera, CheckCircle2, ChevronRight,
  History, Leaf, MapPin, Search, ShieldCheck, Sprout,
} from 'lucide-react';
import { Mascot } from '@/components/Mascot';
import { LandingNavbar } from '@/components/landing/LandingNavbar';
import { HeroDetectionPhoto } from '@/components/landing/HeroDetectionPhoto';
import { PhotoStepsSection } from '@/components/landing/PhotoStepsSection';
import { routes } from '@/config/routes';
import { copy } from '@/lib/copy/id';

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
const eyebrow = 'text-xs font-bold uppercase tracking-[0.14em] text-brand-700';
const heading = 'text-[28px] font-extrabold leading-[1.18] tracking-[-0.035em] text-ink sm:text-[36px]';
const body = 'text-base leading-relaxed text-ink-muted';

const landingNavItems: [href: string, label: string][] = [
  ['#beranda', copy.landing.nav.items.home],
  ['#fitur', copy.landing.nav.items.features],
  ['#cara-kerja', copy.landing.nav.items.howItWorks],
  ['#tentang', copy.landing.nav.items.about],
];

const education = [
  { icon: Leaf, title: 'Gejala & karakteristik', description: 'Kenali ciri visual pada daun yang dapat menunjukkan gangguan kesehatan tanaman.', items: ['Perubahan warna daun', 'Pola bercak dan kerusakan', 'Karakteristik gejala visual'] },
  { icon: Search, title: 'Memahami kondisi', description: 'Pelajari informasi tentang kondisi tanaman dan faktor yang berkaitan dengan gejala.', items: ['Informasi kondisi tanaman', 'Penyebab yang mungkin', 'Pemahaman hasil pemeriksaan'] },
  { icon: ShieldCheck, title: 'Pengendalian awal', description: 'Temukan informasi langkah awal perawatan yang dapat dipertimbangkan sesuai kondisi tanaman.', items: ['Panduan perawatan', 'Pencegahan lanjutan', 'Langkah pengendalian awal'] },
];

const examples = [
  { image: '/images/penyakit/tomato/early_blight.jpg', title: 'Daun tomat', detail: 'Bercak daun', state: 'Perlu perhatian', caution: true },
  { image: '/images/contoh-daun-baik.png', title: 'Foto daun', detail: 'Contoh kondisi sehat', state: 'Sehat', caution: false },
  { image: '/images/penyakit/tomato/late_blight.jpg', title: 'Daun tomat', detail: 'Hawar daun', state: 'Perlu perhatian', caution: true },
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

function ResultPreview() {
  return (
    <div className={`${glass} mt-7 grid gap-5 p-4 sm:p-6 lg:grid-cols-[1fr_1.04fr]`}>
      <div className="relative min-h-[245px] overflow-hidden rounded-item bg-brand-100 lg:min-h-[305px]">
        <Image src="/images/penyakit/tomato/early_blight.jpg" alt="Contoh daun tomat dengan gejala early blight" fill sizes="(max-width: 1023px) 85vw, 510px" className="object-cover" />
        <span className="absolute bottom-3 left-3 rounded-item bg-ink px-3 py-1.5 text-xs text-white">Contoh foto gejala</span>
      </div>
      <div className="flex flex-col justify-center gap-3">
        <div className="flex items-center justify-between gap-2"><h3 className="text-lg font-extrabold">Hasil pemeriksaan</h3><span className="text-xs font-semibold text-ink-muted">Contoh hasil</span></div>
        <div className={`${inner} p-4`}>
          <p className="text-xs font-semibold text-ink-muted">Kondisi pemeriksaan</p>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2"><p className="text-lg font-bold">Bercak awal (Early Blight)</p><span className="rounded-pill border border-status-caution-line bg-status-caution-soft px-3 py-1 text-xs font-semibold text-status-caution-ink">Perlu perhatian</span></div>
          <p className="mt-3 text-sm leading-relaxed text-ink-muted">Ilustrasi bagaimana informasi hasil dapat ditampilkan kepada pengguna.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className={`${inner} p-4`}><BookOpen className="h-5 w-5 text-brand-700" aria-hidden="true" /><h4 className="mt-2 text-sm font-bold">Tentang kondisi</h4><p className="mt-1 text-sm leading-relaxed text-ink-muted">Informasi gejala dan karakteristik penyakit.</p></div>
          <div className={`${inner} p-4`}><ShieldCheck className="h-5 w-5 text-brand-700" aria-hidden="true" /><h4 className="mt-2 text-sm font-bold">Pengendalian awal</h4><p className="mt-1 text-sm leading-relaxed text-ink-muted">Informasi langkah perawatan yang relevan.</p></div>
        </div>
        <Link href={routes.penyakit} className="inline-flex w-fit items-center gap-2 rounded-item text-sm font-bold text-brand-700 hover:underline">Pelajari informasi penyakit <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
      </div>
    </div>
  );
}

function HistoryPreview() {
  return (
    <div className={`${glass} flex flex-col p-4 sm:p-5`}>
      <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="flex items-center gap-2 text-base font-extrabold"><History className="h-5 w-5 text-brand-700" aria-hidden="true" /> Riwayat pemeriksaan</h3><span className="text-xs text-ink-muted">Contoh data</span></div>
      <div className="mt-4 flex-1 space-y-2.5">
        {examples.map((item) => (
          <div key={item.image} className={`${inner} flex flex-wrap items-center gap-3 p-2.5 sm:flex-nowrap`}>
            <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-item bg-brand-100"><Image src={item.image} alt="" fill sizes="48px" className="object-cover" /></div>
            <div className="min-w-0 flex-1"><p className="text-sm font-bold">{item.title}</p><p className="text-xs text-ink-muted">{item.detail}</p></div>
            <span className={`rounded-pill border px-2.5 py-1 text-xs font-semibold ${item.caution ? 'border-status-caution-line bg-status-caution-soft text-status-caution-ink' : 'border-status-healthy-line bg-status-healthy-soft text-status-healthy-ink'}`}>{item.state}</span>
          </div>
        ))}
      </div>
      <Link href={routes.riwayat} className={`${secondary} mt-4 w-full`}>Lihat semua riwayat <ChevronRight className="h-4 w-4" aria-hidden="true" /></Link>
    </div>
  );
}

function MapPreview() {
  return (
    <div className={`${glass} flex flex-col p-4 sm:p-5`}>
      <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="flex items-center gap-2 text-base font-extrabold"><MapPin className="h-5 w-5 text-brand-700" aria-hidden="true" /> Peta monitoring</h3><span className="text-xs text-ink-muted">Ilustrasi peta</span></div>
      <svg viewBox="0 0 500 230" className="mt-4 block w-full rounded-item border border-line bg-brand-50" role="img" aria-label="Ilustrasi skematis lokasi pemeriksaan, bukan data atau lokasi sebenarnya">
        <path d="M0 0H500V35L405 70 320 35 220 78 110 31 0 70Z M0 230V150L105 120 185 174 285 136 392 190 500 151V230Z" className="fill-brand-200" />
        <path d="M0 80L105 43 211 91 302 43 398 86 500 54M0 190L110 137 204 190 295 151 390 207 500 170" fill="none" className="stroke-brand-300" strokeWidth="2" />
        <path d="M-10 92Q120 37 205 108T510 125M84 -10Q156 77 104 138T148 240M350 -10Q312 85 374 147T410 240M-10 209L510 42" fill="none" className="stroke-white" strokeWidth="10" />
        <path d="M-10 92Q120 37 205 108T510 125M84 -10Q156 77 104 138T148 240M350 -10Q312 85 374 147T410 240" fill="none" className="stroke-line" strokeWidth="1.5" />
        {[[89,68],[193,128],[304,58],[384,159],[255,171]].map(([x,y],i) => <g key={i}><circle cx={x} cy={y} r="19" className={i===2 || i===4 ? 'fill-status-caution' : 'fill-status-healthy'} opacity=".23"/><circle cx={x} cy={y} r="7" className={`stroke-white ${i===2 || i===4 ? 'fill-status-caution' : 'fill-status-healthy'}`} strokeWidth="2"/></g>)}
      </svg>
      <div className="mt-3 flex flex-wrap gap-4 text-xs font-medium text-ink-muted"><span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-pill bg-status-healthy" /> Sehat</span><span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-pill bg-status-caution" /> Perlu perhatian</span></div>
      <Link href={routes.monitoring} className={`${secondary} mt-4 w-full`}>Buka peta monitoring <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
    </div>
  );
}

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#E8F5F2] bg-[linear-gradient(135deg,#E8F5F2_0%,#DCEDE8_50%,#E5F5F0_100%)] text-ink">
      <LandingNavbar containerClassName={wrap}>
        <Brand />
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
                <div className="min-w-0">
                  <h1 className="max-w-[530px] text-[37px] font-extrabold leading-[1.12] tracking-[-0.045em] sm:text-[48px] lg:text-[52px]">Kenali Kondisi Tanaman <span className="text-brand-700">dari Satu Foto.</span></h1>
                  <p className="mt-5 max-w-[490px] text-base leading-[1.75] text-ink-muted sm:text-[17px]">AgriSense membantu Anda memeriksa kondisi tanaman melalui foto daun dengan bantuan AI, lalu memberikan informasi penyakit dan langkah pengendalian awal yang relevan.</p>
                  <div className="mt-7 flex flex-wrap gap-3"><Link href={routes.periksa} className={primary}><Camera className="h-5 w-5" aria-hidden="true" /> Mulai Periksa <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link><a href="#cara-kerja" className={secondary}><BookOpen className="h-4 w-4" aria-hidden="true" /> Pelajari cara kerja</a></div>
                  <div className="mt-7 grid max-w-[420px] grid-cols-2 gap-4 border-t border-line pt-5"><div><p className="text-lg font-extrabold text-brand-700">Berbasis AI</p><p className="mt-1 text-xs leading-relaxed text-ink-muted">Pemeriksaan awal dari foto</p></div><div><p className="text-lg font-extrabold text-brand-700">Praktis</p><p className="mt-1 text-xs leading-relaxed text-ink-muted">Informasi dalam satu aplikasi</p></div></div>
                </div>
                <HeroDetectionPhoto />
              </div>
          </div>
        </section>

        {/* 02 / PHOTO INSPECTION */}
        <section id="cara-kerja" className="scroll-mt-40">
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
        <section id="fitur" className="scroll-mt-40 bg-brand-100">
          <div className={`${wrap} py-12 sm:py-16`}>
            <h2 className={`${heading} mt-3 max-w-[720px]`}><span className="text-brand-700">Transparansi hasil</span> dalam setiap pemeriksaan.</h2>
            <p className={`${body} mt-3 max-w-[650px]`}>Informasi kondisi tanaman, gejala, dan langkah pengendalian awal disajikan secara terstruktur agar mudah dipahami.</p>
            <ResultPreview />
          </div>
        </section>

        {/* 04 / EDUCATION — the three thematic cards in the reference */}
        <section id="edukasi" className="scroll-mt-40">
          <div className={`${wrap} py-12 sm:py-16`}>
            <div className="mx-auto max-w-[670px] text-center"><p className={eyebrow}>Edukasi penyakit tanaman</p><h2 className={`${heading} mt-3`}>Hasil tidak berhenti pada nama penyakit.</h2><p className={`${body} mt-3`}>Pahami gejala, kondisi tanaman, serta langkah pengendalian awal dalam satu platform.</p></div>
            <div className="mt-8 grid gap-4 md:grid-cols-3">{education.map(({icon: Icon,title,description,items}) => <article key={title} className={`${glass} flex flex-col p-5 sm:p-6`}><span className="flex h-12 w-12 items-center justify-center rounded-item bg-brand-100 text-brand-700"><Icon className="h-6 w-6" aria-hidden="true" /></span><h3 className="mt-4 text-lg font-extrabold">{title}</h3><p className="mt-2 text-sm leading-relaxed text-ink-muted">{description}</p><ul className="mt-4 space-y-2 border-t border-line pt-4">{items.map(item => <li key={item} className="flex items-start gap-2 text-sm text-ink-muted"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" aria-hidden="true" />{item}</li>)}</ul></article>)}</div>
          </div>
        </section>

        {/* 05 / HISTORY AND MONITORING */}
        <section className="bg-brand-100">
          <div className={`${wrap} py-12 sm:py-16`}><p className={eyebrow}>Riwayat & monitoring</p><h2 className={`${heading} mt-3 max-w-[740px]`}>Riwayat pemeriksaan dan peta persebaran hasil pemeriksaan.</h2><p className={`${body} mt-3 max-w-[650px]`}>Pantau hasil pemeriksaan yang tersimpan serta lokasi yang dicatat melalui dashboard AgriSense.</p><div className="mt-8 grid gap-5 lg:grid-cols-[0.9fr_1.1fr]"><HistoryPreview /><MapPreview /></div></div>
        </section>

        {/* 06 / FINAL CTA */}
        <section id="tentang" className="scroll-mt-40">
          <div className={`${wrap} py-12 sm:py-16`}>
            <div className="relative isolate grid items-center gap-6 overflow-hidden surface-accent rounded-card border border-brand-700 p-7 shadow-2 sm:p-10 lg:grid-cols-[1fr_220px]">
              <div className="relative"><p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-brand-100"><Sprout className="h-4 w-4" aria-hidden="true" /> Tumbuh lebih baik, bersama</p><h2 className="mt-4 max-w-[590px] text-[30px] font-extrabold leading-tight tracking-tight sm:text-[38px]">Mulai memahami kondisi tanaman Anda.</h2><p className="mt-4 max-w-[560px] text-base leading-relaxed text-brand-50">Gunakan foto daun untuk mendapatkan informasi pemeriksaan awal dan menentukan langkah perawatan berikutnya.</p><div className="mt-6 flex flex-wrap gap-3"><Link href={routes.periksa} className="inline-flex min-h-touch items-center gap-2 rounded-card bg-brand-50 px-5 py-3 text-sm font-bold text-brand-800 shadow-1 hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"><Camera className="h-4 w-4" aria-hidden="true" /> Mulai Periksa Sekarang</Link><a href="#cara-kerja" className="inline-flex min-h-touch items-center gap-2 rounded-card border border-white px-5 py-3 text-sm font-semibold text-white hover:bg-brand-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">Pelajari AgriSense <ArrowUpRight className="h-4 w-4" aria-hidden="true" /></a></div><p className="mt-5 text-xs leading-relaxed text-brand-50">Hasil AI merupakan pemeriksaan awal, bukan pengganti penilaian ahli.</p></div>
              <div aria-hidden="true" className="relative mx-auto flex h-[190px] w-full max-w-[210px] items-center justify-center [&_svg]:h-auto [&_svg]:max-h-full [&_svg]:w-full"><Mascot /></div>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-ink text-brand-100">
        <div className={`${wrap} grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_0.8fr]`}>
          <div><Brand dark /><p className="mt-4 max-w-[300px] text-sm leading-relaxed">Pemeriksaan kondisi tanaman berbasis foto dengan bantuan AI, untuk mendukung perawatan tanaman Anda.</p></div>
          <nav aria-label="Navigasi footer" className="flex flex-col items-start gap-3 text-sm"><h3 className="font-bold text-white">Navigasi</h3><a href="#beranda">Beranda</a><a href="#fitur">Fitur</a><a href="#cara-kerja">Cara kerja</a><a href="#tentang">Tentang</a></nav>
          <nav aria-label="Fitur aplikasi" className="flex flex-col items-start gap-3 text-sm"><h3 className="font-bold text-white">Produk</h3><Link href={routes.periksa}>Pemeriksaan daun</Link><Link href={routes.penyakit}>Informasi penyakit</Link><Link href={routes.riwayat}>Riwayat pemeriksaan</Link><Link href={routes.monitoring}>Peta monitoring</Link></nav>
          <nav aria-label="Akun" className="flex flex-col items-start gap-3 text-sm"><h3 className="font-bold text-white">Akun</h3><Link href={routes.login}>Masuk</Link><Link href={routes.register}>Daftar</Link><Link href={routes.help}>Bantuan</Link></nav>
        </div>
        <div className={wrap}><div className="border-t border-brand-800 py-5 text-xs text-brand-200">© AgriSense — Tumbuh lebih baik, bersama.</div></div>
      </footer>
    </div>
  );
}
