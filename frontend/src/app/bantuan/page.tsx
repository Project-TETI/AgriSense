import Link from 'next/link';
import { Camera, CheckCircle2, AlertTriangle, HelpCircle, BookOpen, History } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { OfflineBanner } from '@/components/layout/OfflineBanner';
import { ProfileMenu } from '@/components/layout/ProfileMenu';
import { PageBackNav } from '@/components/ui/PageBackNav';
import { copy } from '@/lib/copy/id';
import { routes } from '@/config/routes';
import { upload } from '@/config/upload';

export default function BantuanPage() {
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
            <h1 className="text-xl font-bold tracking-tight text-ink">Bantuan & Panduan</h1>
            <p className="mt-1 text-base text-ink-muted">
              Cara mengambil foto daun yang jelas dan membaca hasil pemeriksaan AgriSense.
            </p>
          </div>
          <span className="hidden lg:block">
            <ProfileMenu />
          </span>
        </header>

        <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <article className="glass-1 rounded-card p-5 space-y-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-pill bg-brand-100 text-brand-700">
                <Camera className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="text-lg font-bold text-ink">1. Cara Memotret Daun</h2>
            </div>
            <ul className="space-y-2 text-sm text-ink-muted list-disc pl-5">
              <li>Pastikan pencahayaan cukup terang, hindari bayangan gelap atau cahaya silau berlebih.</li>
              <li>Fokuskan kamera pada satu helai daun yang menunjukkan gejala paling jelas.</li>
              <li>Gunakan format JPEG atau PNG dengan ukuran maksimal {upload.maxSizeMb} MB.</li>
              <li>Jika muncul peringatan foto buram, ulangi pemotretan dengan tangan stabil agar hasil lebih akurat.</li>
            </ul>
          </article>

          <article className="glass-1 rounded-card p-5 space-y-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-pill bg-brand-100 text-brand-700">
                <HelpCircle className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="text-lg font-bold text-ink">2. Arti Status Hasil Pemeriksaan</h2>
            </div>
            <ul className="space-y-2.5 text-sm text-ink-muted">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-status-healthy-ink" aria-hidden="true" />
                <span>
                  <strong className="text-ink">Sehat:</strong> Daun terdeteksi dalam kondisi sehat tanpa gejala penyakit utama.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-status-danger-ink" aria-hidden="true" />
                <span>
                  <strong className="text-ink">Perlu Tindakan:</strong> Terdeteksi indikasi penyakit. Ikuti langkah penanganan awal pada kartu hasil atau buka katalog penyakit.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-status-warn-ink" aria-hidden="true" />
                <span>
                  <strong className="text-ink">Tidak Yakin:</strong> Tingkat keyakinan model belum cukup tinggi. Ambil ulang foto dengan pencahayaan lebih baik dan jarak lebih dekat.
                </span>
              </li>
            </ul>
          </article>
        </section>

        <section className="glass-1 rounded-card p-5 space-y-4">
          <h2 className="text-lg font-bold text-ink">Akses Cepat</h2>
          <div className="flex flex-wrap gap-3">
            <Link href={routes.periksa} className="btn-primary h-control px-5 text-sm">
              <Camera className="h-4 w-4 shrink-0" aria-hidden="true" />
              Periksa Daun
            </Link>
            <Link href={routes.penyakit} className="btn-secondary h-control px-5 text-sm">
              <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
              Katalog Penyakit
            </Link>
            <Link href={routes.riwayat} className="btn-secondary h-control px-5 text-sm">
              <History className="h-4 w-4 shrink-0" aria-hidden="true" />
              Riwayat Pemeriksaan
            </Link>
          </div>
          <p className="text-sm text-ink-muted">
            Catatan: Hasil analisis AgriSense adalah bantuan awal. Untuk serangan berat atau penyebaran cepat, konsultasikan dengan penyuluh pertanian setempat.
          </p>
        </section>
      </main>
    </AppShell>
  );
}
