import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight, ArrowUpRight, BookOpen, Camera, CheckCircle2, ChevronRight,
  History, Leaf, MapPin, ScanLine, Search, ShieldCheck, Sprout, Upload,
} from 'lucide-react';
import { Mascot } from '@/components/Mascot';
import { routes } from '@/config/routes';
import { copy } from '@/lib/copy/id';

export const metadata: Metadata = {
  title: 'AgriSense — Kenali Kondisi Tanaman dari Satu Foto',
  description: 'Kenali kondisi daun tanaman melalui pemeriksaan awal berbasis AI.',
};

const wrap = 'mx-auto w-full max-w-[1120px] px-5 sm:px-8';
const glass = 'rounded-[28px] border border-[#2B7A70]/25 bg-gradient-to-br from-white/[0.85] via-[#D8EFE7]/70 to-[#C8EBDE]/50 shadow-[0_8px_30px_-4px_rgba(24,79,72,0.08)] backdrop-blur-md';
const inner = 'rounded-2xl border border-[#2B7A70]/20 bg-white/70 shadow-sm';
const focus = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#20635B]';
const primary = `inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#2E5E5A] to-[#397D77] px-5 py-3 text-sm font-semibold text-white shadow-[0_4px_18px_rgba(46,94,90,0.25)] transition hover:brightness-110 ${focus}`;
const secondary = `inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-[#2B7A70]/35 bg-gradient-to-r from-[#F0FDF8] to-[#D1F5E9] px-5 py-3 text-sm font-semibold text-[#184F48] shadow-sm transition hover:brightness-105 ${focus}`;
const eyebrow = 'text-xs font-bold uppercase tracking-[0.14em] text-[#20635B]';
const heading = 'text-[28px] font-extrabold leading-[1.18] tracking-[-0.035em] text-[#0F332E] sm:text-[36px]';
const body = 'text-base leading-relaxed text-[#345F57]';

const workflow = [
  { icon: Upload, title: 'Unggah foto daun' },
  { icon: ScanLine, title: 'Analisis AI' },
  { icon: CheckCircle2, title: 'Lihat hasil pemeriksaan' },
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
    <Link href="/landing" className={`inline-flex shrink-0 items-center gap-2.5 rounded-xl ${dark ? 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white' : focus}`} aria-label="AgriSense — Beranda">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#20635B] to-[#38A783] text-white shadow-md">
        <Leaf className="h-5 w-5" aria-hidden="true" />
      </span>
      <span>
        <span className={`block text-lg font-bold leading-tight tracking-tight ${dark ? 'text-white' : 'text-[#0F332E]'}`}>
          Agri<span className={dark ? 'text-[#BDE8D9]' : 'text-[#20635B]'}>Sense</span>
        </span>
        <span className={`block text-xs ${dark ? 'text-[#CDE8DD]' : 'text-[#345F57]'}`}>{copy.app.tagline}</span>
      </span>
    </Link>
  );
}

function HeroPhoto() {
  return (
    <div className="relative mx-auto w-full max-w-[430px] lg:ml-auto">
      <div aria-hidden="true" className="absolute -inset-7 rounded-full bg-[#80D4BB]/30 blur-3xl" />
      <div className="relative overflow-hidden rounded-[28px] border border-white/90 bg-white/50 p-2 shadow-[0_20px_55px_rgba(15,51,46,0.16)]">
        <div className="relative aspect-[4/4.5] overflow-hidden rounded-[21px] bg-[#CDE8DD]">
          <Image src="/images/contoh-daun-baik.png" alt="Contoh foto daun tanaman" fill priority sizes="(max-width: 1023px) 85vw, 430px" className="object-cover" />
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#0F332E]/35 via-transparent to-transparent" />
          <div className="absolute inset-x-3 bottom-3 flex items-center gap-3 rounded-2xl border border-white/80 bg-white/90 p-3 backdrop-blur-md">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D8EFE7] text-[#20635B]"><ScanLine className="h-5 w-5" aria-hidden="true" /></span>
            <div><p className="text-sm font-bold text-[#0F332E]">Pemeriksaan berbasis foto</p><p className="text-xs text-[#345F57]">Contoh foto daun tanaman</p></div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ScanPreview() {
  return (
    <div className={`${glass} p-4 sm:p-5`}>
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
        <span className="flex items-center gap-2 text-sm font-bold"><ScanLine className="h-4 w-4 text-[#20635B]" aria-hidden="true" /> Visual pemeriksaan</span>
        <span className="rounded-full border border-[#2B7A70]/20 bg-white/70 px-3 py-1 text-xs font-semibold text-[#20635B]">Ilustrasi</span>
      </div>
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-[#D8EFE7]">
        <Image src="/images/bercak-daun.jpg" alt="Contoh foto daun dengan bercak" fill sizes="(max-width: 1023px) 85vw, 490px" className="object-cover" />
        <div aria-hidden="true" className="absolute inset-[12%] rounded-xl border-2 border-dashed border-white/90" />
        <div aria-hidden="true" className="absolute inset-x-[12%] top-[45%] h-0.5 bg-[#B7FFE4] shadow-[0_0_15px_#B7FFE4]" />
        <span className="absolute left-[15%] top-[17%] rounded-md bg-[#0F332E]/90 px-2.5 py-1.5 text-xs font-semibold text-white">Area ilustrasi pemindaian</span>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <span className="flex items-center gap-2 text-sm font-medium text-[#20635B]"><CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Contoh tampilan pemeriksaan</span>
        <Link href={routes.periksa} className={`inline-flex items-center gap-1 rounded-lg bg-white/80 px-3 py-2 text-xs font-bold text-[#20635B] ${focus}`}>Coba fitur <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" /></Link>
      </div>
    </div>
  );
}

function ResultPreview() {
  return (
    <div className={`${glass} mt-7 grid gap-5 p-4 sm:p-6 lg:grid-cols-[1fr_1.04fr]`}>
      <div className="relative min-h-[245px] overflow-hidden rounded-2xl bg-[#D8EFE7] lg:min-h-[305px]">
        <Image src="/images/penyakit/tomato/early_blight.jpg" alt="Contoh daun tomat dengan gejala early blight" fill sizes="(max-width: 1023px) 85vw, 510px" className="object-cover" />
        <span className="absolute bottom-3 left-3 rounded-lg bg-[#0F332E]/90 px-3 py-1.5 text-xs text-white">Contoh foto gejala</span>
      </div>
      <div className="flex flex-col justify-center gap-3">
        <div className="flex items-center justify-between gap-2"><h3 className="text-lg font-extrabold">Hasil pemeriksaan</h3><span className="text-xs font-semibold text-[#345F57]">Contoh hasil</span></div>
        <div className={`${inner} p-4`}>
          <p className="text-xs font-semibold text-[#345F57]">Kondisi pemeriksaan</p>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2"><p className="text-lg font-bold">Bercak awal (Early Blight)</p><span className="rounded-full border border-[#E8CE81] bg-[#FFF2C7] px-3 py-1 text-xs font-semibold text-[#795014]">Perlu perhatian</span></div>
          <p className="mt-3 text-sm leading-relaxed text-[#345F57]">Ilustrasi bagaimana informasi hasil dapat ditampilkan kepada pengguna.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className={`${inner} p-4`}><BookOpen className="h-5 w-5 text-[#20635B]" aria-hidden="true" /><h4 className="mt-2 text-sm font-bold">Tentang kondisi</h4><p className="mt-1 text-sm leading-relaxed text-[#345F57]">Informasi gejala dan karakteristik penyakit.</p></div>
          <div className={`${inner} p-4`}><ShieldCheck className="h-5 w-5 text-[#20635B]" aria-hidden="true" /><h4 className="mt-2 text-sm font-bold">Pengendalian awal</h4><p className="mt-1 text-sm leading-relaxed text-[#345F57]">Informasi langkah perawatan yang relevan.</p></div>
        </div>
        <Link href={routes.penyakit} className={`inline-flex w-fit items-center gap-2 rounded-lg text-sm font-bold text-[#20635B] hover:underline ${focus}`}>Pelajari informasi penyakit <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
      </div>
    </div>
  );
}

function HistoryPreview() {
  return (
    <div className={`${glass} flex flex-col p-4 sm:p-5`}>
      <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="flex items-center gap-2 text-base font-extrabold"><History className="h-5 w-5 text-[#20635B]" aria-hidden="true" /> Riwayat pemeriksaan</h3><span className="text-xs text-[#345F57]">Contoh data</span></div>
      <div className="mt-4 flex-1 space-y-2.5">
        {examples.map((item) => (
          <div key={item.image} className={`${inner} flex flex-wrap items-center gap-3 p-2.5 sm:flex-nowrap`}>
            <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-[#D8EFE7]"><Image src={item.image} alt="" fill sizes="48px" className="object-cover" /></div>
            <div className="min-w-0 flex-1"><p className="text-sm font-bold">{item.title}</p><p className="text-xs text-[#345F57]">{item.detail}</p></div>
            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${item.caution ? 'bg-[#FFF2C7] text-[#795014]' : 'bg-[#C9F4DD] text-[#17583E]'}`}>{item.state}</span>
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
      <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="flex items-center gap-2 text-base font-extrabold"><MapPin className="h-5 w-5 text-[#20635B]" aria-hidden="true" /> Peta monitoring</h3><span className="text-xs text-[#345F57]">Ilustrasi peta</span></div>
      <svg viewBox="0 0 500 230" className="mt-4 block w-full rounded-2xl border border-[#2B7A70]/15 bg-[#E5EFE3]" role="img" aria-label="Ilustrasi skematis lokasi pemeriksaan, bukan data atau lokasi sebenarnya">
        <path d="M0 0H500V35L405 70 320 35 220 78 110 31 0 70Z M0 230V150L105 120 185 174 285 136 392 190 500 151V230Z" fill="#C2DEC6" />
        <path d="M0 80L105 43 211 91 302 43 398 86 500 54M0 190L110 137 204 190 295 151 390 207 500 170" fill="none" stroke="#A8CFB4" strokeWidth="2" />
        <path d="M-10 92Q120 37 205 108T510 125M84 -10Q156 77 104 138T148 240M350 -10Q312 85 374 147T410 240M-10 209L510 42" fill="none" stroke="#F9FCF9" strokeWidth="10" />
        <path d="M-10 92Q120 37 205 108T510 125M84 -10Q156 77 104 138T148 240M350 -10Q312 85 374 147T410 240" fill="none" stroke="#CEDDCF" strokeWidth="1.5" />
        {[[89,68],[193,128],[304,58],[384,159],[255,171]].map(([x,y],i) => <g key={i}><circle cx={x} cy={y} r="19" fill={i===2 || i===4 ? '#D69B37' : '#38A783'} opacity=".23"/><circle cx={x} cy={y} r="7" fill={i===2 || i===4 ? '#B87920' : '#20635B'} stroke="white" strokeWidth="2"/></g>)}
      </svg>
      <div className="mt-3 flex flex-wrap gap-4 text-xs font-medium text-[#345F57]"><span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#20635B]" /> Sehat</span><span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#B87920]" /> Perlu perhatian</span></div>
      <Link href={routes.monitoring} className={`${secondary} mt-4 w-full`}>Buka peta monitoring <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
    </div>
  );
}

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#E8F5F2] bg-[linear-gradient(135deg,#E8F5F2_0%,#DCEDE8_50%,#E5F5F0_100%)] text-[#0F332E]">
      <header className="sticky top-0 z-40 pt-3 sm:pt-4">
        <div className={wrap}>
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-[24px] border border-white/90 bg-[#F5FAF8]/95 px-4 py-3 shadow-[0_6px_22px_rgba(15,51,46,0.08)] backdrop-blur-xl sm:px-5">
            <Brand />
            <nav aria-label="Navigasi utama" className="order-last flex w-full flex-wrap items-center justify-center gap-1 text-sm font-semibold text-[#345F57] lg:order-none lg:w-auto">
              {[['#beranda','Beranda'],['#fitur','Fitur'],['#cara-kerja','Cara kerja'],['#tentang','Tentang']].map(([href,label]) => <a key={href} href={href} className={`rounded-xl px-3 py-2 hover:bg-[#D8EFE7] hover:text-[#20635B] ${focus}`}>{label}</a>)}
            </nav>
            <div className="flex items-center gap-1.5 sm:gap-2"><Link href={routes.login} className={`rounded-xl px-3 py-2 text-sm font-bold text-[#20635B] hover:bg-[#D8EFE7] ${focus}`}>Masuk</Link><Link href={routes.register} className={`${primary} !min-h-[40px] !rounded-xl !px-3.5 !py-2`}>Daftar</Link></div>
          </div>
        </div>
      </header>

      <main id="konten-utama" tabIndex={-1}>
        {/* 01 / HERO — editorial layout from the landing reference */}
        <section id="beranda" className="scroll-mt-40">
          <div className={`${wrap} pb-12 pt-8 sm:pb-16 sm:pt-10`}>
            <div className="relative isolate overflow-hidden rounded-[28px] border border-white/80 bg-[linear-gradient(135deg,#E2F5EE_0%,#D8EFE7_50%,#CDE8DD_100%)] p-6 shadow-[0_8px_32px_rgba(24,79,72,0.05)] sm:p-10 lg:p-12">
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 left-1/3 h-96 w-96 rounded-full bg-[#6EE7B7]/20 blur-3xl" />
              <div className="relative grid items-center gap-10 lg:grid-cols-[1.12fr_0.88fr]">
                <div>
                  <p className={eyebrow}>Pemeriksaan tanaman berbasis AI</p>
                  <h1 className="mt-4 max-w-[530px] text-[37px] font-extrabold leading-[1.12] tracking-[-0.045em] sm:text-[48px] lg:text-[52px]">Kenali Kondisi Tanaman <span className="text-[#20635B]">dari Satu Foto.</span></h1>
                  <p className="mt-5 max-w-[490px] text-base leading-[1.75] text-[#345F57] sm:text-[17px]">AgriSense membantu Anda memeriksa kondisi tanaman melalui foto daun dengan bantuan AI, lalu memberikan informasi penyakit dan langkah pengendalian awal yang relevan.</p>
                  <div className="mt-7 flex flex-wrap gap-3"><Link href={routes.periksa} className={primary}><Camera className="h-5 w-5" aria-hidden="true" /> Mulai Periksa <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link><a href="#cara-kerja" className={secondary}><BookOpen className="h-4 w-4" aria-hidden="true" /> Pelajari cara kerja</a></div>
                  <div className="mt-7 grid max-w-[420px] grid-cols-2 gap-4 border-t border-[#2B7A70]/15 pt-5"><div><p className="text-lg font-extrabold text-[#20635B]">Berbasis AI</p><p className="mt-1 text-xs leading-relaxed text-[#345F57]">Pemeriksaan awal dari foto</p></div><div><p className="text-lg font-extrabold text-[#20635B]">Praktis</p><p className="mt-1 text-xs leading-relaxed text-[#345F57]">Informasi dalam satu aplikasi</p></div></div>
                </div>
                <HeroPhoto />
              </div>
            </div>
          </div>
        </section>

        {/* 02 / PHOTO INSPECTION */}
        <section id="cara-kerja" className="scroll-mt-40">
          <div className={`${wrap} grid items-center gap-7 pb-14 lg:grid-cols-2 lg:gap-12 lg:pb-20`}>
            <div className="order-2 lg:order-1"><ScanPreview /></div>
            <div className="order-1 lg:order-2">
              <p className={eyebrow}>Pemeriksaan berbasis foto</p>
              <h2 className={`${heading} mt-3 max-w-[420px]`}>Cukup gunakan foto daun.</h2>
              <p className={`${body} mt-4`}>Tidak perlu alat tambahan. Ambil foto permukaan daun yang memperlihatkan gejala dengan jelas dan gunakan AgriSense untuk membantu mengenali kondisi tanaman.</p>
              <div className={`${glass} mt-6 p-4`}><p className="text-xs font-bold uppercase tracking-wide text-[#20635B]">Alur pemeriksaan</p><div className="mt-3 grid grid-cols-3 gap-2">{workflow.map(({icon: Icon,title},i) => <div key={title} className={`${inner} flex min-w-0 flex-col items-center gap-2 px-2 py-3 text-center`}><Icon className="h-5 w-5 text-[#20635B]" aria-hidden="true" /><p className="text-[11px] font-semibold leading-snug sm:text-xs">{i+1}. {title}</p></div>)}</div></div>
              <Link href={routes.periksa} className={`${primary} mt-5 w-full sm:w-auto`}><Camera className="h-4 w-4" aria-hidden="true" /> Coba pemeriksaan sekarang</Link>
            </div>
          </div>
        </section>

        {/* 03 / RESULT TRANSPARENCY */}
        <section id="fitur" className="scroll-mt-40 bg-gradient-to-br from-[#D8EFE7]/70 to-[#E8F5F2]/30">
          <div className={`${wrap} py-12 sm:py-16`}>
            <p className={eyebrow}>Informasi hasil pemeriksaan</p>
            <h2 className={`${heading} mt-3 max-w-[720px]`}><span className="text-[#20635B]">Transparansi hasil</span> dalam setiap pemeriksaan.</h2>
            <p className={`${body} mt-3 max-w-[650px]`}>Informasi kondisi tanaman, gejala, dan langkah pengendalian awal disajikan secara terstruktur agar mudah dipahami.</p>
            <ResultPreview />
          </div>
        </section>

        {/* 04 / EDUCATION — the three thematic cards in the reference */}
        <section id="edukasi" className="scroll-mt-40">
          <div className={`${wrap} py-12 sm:py-16`}>
            <div className="mx-auto max-w-[670px] text-center"><p className={eyebrow}>Edukasi penyakit tanaman</p><h2 className={`${heading} mt-3`}>Hasil tidak berhenti pada nama penyakit.</h2><p className={`${body} mt-3`}>Pahami gejala, kondisi tanaman, serta langkah pengendalian awal dalam satu platform.</p></div>
            <div className="mt-8 grid gap-4 md:grid-cols-3">{education.map(({icon: Icon,title,description,items}) => <article key={title} className={`${glass} flex flex-col p-5 sm:p-6`}><span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#2B7A70]/20 bg-gradient-to-br from-white/90 to-[#BCE8DA] text-[#20635B]"><Icon className="h-6 w-6" aria-hidden="true" /></span><h3 className="mt-4 text-lg font-extrabold">{title}</h3><p className="mt-2 text-sm leading-relaxed text-[#345F57]">{description}</p><ul className="mt-4 space-y-2 border-t border-[#2B7A70]/15 pt-4">{items.map(item => <li key={item} className="flex items-start gap-2 text-sm text-[#345F57]"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#20635B]" aria-hidden="true" />{item}</li>)}</ul></article>)}</div>
          </div>
        </section>

        {/* 05 / HISTORY AND MONITORING */}
        <section className="bg-[linear-gradient(135deg,rgba(226,245,238,0.55),rgba(188,232,218,0.45))]">
          <div className={`${wrap} py-12 sm:py-16`}><p className={eyebrow}>Riwayat & monitoring</p><h2 className={`${heading} mt-3 max-w-[740px]`}>Riwayat pemeriksaan dan peta persebaran hasil pemeriksaan.</h2><p className={`${body} mt-3 max-w-[650px]`}>Pantau hasil pemeriksaan yang tersimpan serta lokasi yang dicatat melalui dashboard AgriSense.</p><div className="mt-8 grid gap-5 lg:grid-cols-[0.9fr_1.1fr]"><HistoryPreview /><MapPreview /></div></div>
        </section>

        {/* 06 / FINAL CTA */}
        <section id="tentang" className="scroll-mt-40">
          <div className={`${wrap} py-12 sm:py-16`}>
            <div className="relative isolate grid items-center gap-6 overflow-hidden rounded-[28px] border border-[#20635B] bg-[linear-gradient(120deg,#0F332E,#184F48_55%,#20635B)] p-7 text-white shadow-[0_12px_35px_rgba(15,51,46,0.18)] sm:p-10 lg:grid-cols-[1fr_220px]">
              <div aria-hidden="true" className="absolute -right-12 -top-24 h-80 w-80 rounded-full bg-[#59A9A3]/30 blur-3xl" />
              <div className="relative"><p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#BDE8D9]"><Sprout className="h-4 w-4" aria-hidden="true" /> Tumbuh lebih baik, bersama</p><h2 className="mt-4 max-w-[590px] text-[30px] font-extrabold leading-tight tracking-tight sm:text-[38px]">Mulai memahami kondisi tanaman Anda.</h2><p className="mt-4 max-w-[560px] text-base leading-relaxed text-[#D8EFE7]">Gunakan foto daun untuk mendapatkan informasi pemeriksaan awal dan menentukan langkah perawatan berikutnya.</p><div className="mt-6 flex flex-wrap gap-3"><Link href={routes.periksa} className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-[#E2F5EE] px-5 py-3 text-sm font-bold text-[#184F48] hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"><Camera className="h-4 w-4" aria-hidden="true" /> Mulai Periksa Sekarang</Link><a href="#cara-kerja" className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl border border-white/50 bg-white/10 px-5 py-3 text-sm font-semibold text-white hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">Pelajari AgriSense <ArrowUpRight className="h-4 w-4" aria-hidden="true" /></a></div><p className="mt-5 text-xs leading-relaxed text-[#D8EFE7]">Hasil AI merupakan pemeriksaan awal, bukan pengganti penilaian ahli.</p></div>
              <div aria-hidden="true" className="relative mx-auto flex h-[190px] w-full max-w-[210px] items-center justify-center [&_svg]:h-auto [&_svg]:max-h-full [&_svg]:w-full"><Mascot /></div>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-[#0F332E] text-[#D8EFE7]">
        <div className={`${wrap} grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_0.8fr]`}>
          <div><Brand dark /><p className="mt-4 max-w-[300px] text-sm leading-relaxed">Pemeriksaan kondisi tanaman berbasis foto dengan bantuan AI, untuk mendukung perawatan tanaman Anda.</p></div>
          <nav aria-label="Navigasi footer" className="flex flex-col items-start gap-3 text-sm"><h3 className="font-bold text-white">Navigasi</h3><a href="#beranda">Beranda</a><a href="#fitur">Fitur</a><a href="#cara-kerja">Cara kerja</a><a href="#tentang">Tentang</a></nav>
          <nav aria-label="Fitur aplikasi" className="flex flex-col items-start gap-3 text-sm"><h3 className="font-bold text-white">Produk</h3><Link href={routes.periksa}>Pemeriksaan daun</Link><Link href={routes.penyakit}>Informasi penyakit</Link><Link href={routes.riwayat}>Riwayat pemeriksaan</Link><Link href={routes.monitoring}>Peta monitoring</Link></nav>
          <nav aria-label="Akun" className="flex flex-col items-start gap-3 text-sm"><h3 className="font-bold text-white">Akun</h3><Link href={routes.login}>Masuk</Link><Link href={routes.register}>Daftar</Link><Link href={routes.help}>Bantuan</Link></nav>
        </div>
        <div className={wrap}><div className="border-t border-white/15 py-5 text-xs text-[#CDE8DD]">© AgriSense — Tumbuh lebih baik, bersama.</div></div>
      </footer>
    </div>
  );
}
