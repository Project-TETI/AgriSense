/** Perilaku navbar halaman /landing. */
export const landingNavbar = {
  /** Jarak gulir (px CSS) sebelum navbar berubah menjadi kartu melayang. */
  scrollThresholdPx: 16,
  /** Lama transisi antar-keadaan; dimatikan oleh prefers-reduced-motion. */
  transitionMs: 200,
  /** Di atas isi halaman, di bawah dialog/overlay aplikasi. */
  zIndex: 40,
} as const;

/** Foto hero: foto contoh yang sudah ada; ukuran asli dipakai untuk rasio bingkai. */
export const heroPhoto = {
  src: '/images/contoh-daun-baik.png',
  width: 1029,
  height: 768,
} as const;

export type HeroDetectionTone = 'sick';

/** Kelas token per nada kotak; sama dengan warna status "Sakit" di hasil Periksa. */
export const heroDetectionTones: Record<
  HeroDetectionTone,
  { stroke: string; fill: string; label: string }
> = {
  sick: {
    stroke: 'border-status-danger',
    fill: 'bg-status-danger/15',
    label: 'bg-status-danger text-white',
  },
};

export interface HeroDetection {
  id: string;
  /** Kunci nama penyakit di copy.landing.heroPhoto.diseases. */
  labelKey: 'leafSpot';
  /** 0-1. */
  confidence: number;
  tone: HeroDetectionTone;
  /** Koordinat relatif terhadap foto (0-1): kiri, atas, lebar, tinggi. */
  box: { x: number; y: number; w: number; h: number };
}

/** Data contoh deteksi, ditempatkan pada kelompok bercak di foto hero. */
export const heroDetections: HeroDetection[] = [
  { id: 'atas', labelKey: 'leafSpot', confidence: 0.91, tone: 'sick', box: { x: 0.29, y: 0.155, w: 0.125, h: 0.17 } },
  { id: 'tengah', labelKey: 'leafSpot', confidence: 0.86, tone: 'sick', box: { x: 0.48, y: 0.355, w: 0.125, h: 0.115 } },
  { id: 'bawah', labelKey: 'leafSpot', confidence: 0.78, tone: 'sick', box: { x: 0.405, y: 0.6, w: 0.065, h: 0.12 } },
];

/** Animasi masuk foto hero; dimatikan seluruhnya oleh prefers-reduced-motion. */
export const heroPhotoMotion = {
  /** Bagian foto yang harus terlihat sebelum animasi dimulai (0-1). */
  inViewThreshold: 0.4,
  scanMs: 1400,
  boxMs: 320,
  staggerMs: 180,
} as const;

/** Area daun pada foto hero (relatif 0-1), untuk tanda sudut pada langkah "Unggah". */
export const heroLeafArea = { x: 0.21, y: 0.13, w: 0.66, h: 0.72 } as const;

export type PhotoStepKey = 'capture' | 'analyze' | 'result';

/** Apa yang tampil di foto untuk tiap langkah section "Cukup gunakan foto daun". */
export interface PhotoStepVisuals {
  cornerMarks: boolean;
  /** Garis pindai menyapu sekali, lalu kotak muncul bertahap. */
  scan: boolean;
  boxes: boolean;
  /** Chip "nama penyakit + keyakinan" di kotak. */
  labels: boolean;
}

export const photoSteps: { key: PhotoStepKey; visuals: PhotoStepVisuals }[] = [
  { key: 'capture', visuals: { cornerMarks: true, scan: false, boxes: false, labels: false } },
  { key: 'analyze', visuals: { cornerMarks: false, scan: true, boxes: true, labels: false } },
  { key: 'result', visuals: { cornerMarks: false, scan: false, boxes: true, labels: true } },
];

/**
 * Contoh hasil di section "Transparansi hasil". Isi gejala/penanganan diambil
 * dari katalog penyakit frontend (mocks/diseases.ts) lewat diseaseClass.
 */
export const resultSample = {
  plant: 'tomato',
  plantDisplayName: 'Tomat',
  diseaseClass: 'early_blight',
  confidence: 0.88,
  spotCount: 3,
  photo: {
    src: '/images/penyakit/tomato/early_blight.jpg',
    width: 800,
    height: 447,
    /** object-position: titik daun yang sakit, agar tetap terlihat saat foto dipotong. */
    focus: '52% 55%',
  },
} as const;

/**
 * Animasi muncul landing (satu gaya: naik + fade, sekali saja). Jarak gerak di
 * globals.css (token spacing: 12px HP, 20px md ke atas). Dimatikan oleh
 * prefers-reduced-motion.
 */
export const revealMotion = {
  /** Bagian elemen yang harus terlihat sebelum animasi dimulai. */
  inViewThreshold: 0.15,
  durationMs: 600,
  easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
  /** Jeda antar-langkah dalam satu section (judul, penjelasan, isi). */
  staggerMs: 80,
  /** Jeda teks hero ke foto hero saat halaman dimuat. */
  heroStaggerMs: 100,
  /** Jeda antar-panel daun edukasi. */
  panelStaggerMs: 100,
  /** Jeda antar-penanda peta riwayat. */
  markerStaggerMs: 120,
} as const;

/** Foto CTA penutup: foto hero yang sama, fokus pada daun saat dipotong. */
export const ctaPhoto = {
  src: heroPhoto.src,
  /** object-position: tengah daun pada foto hero. */
  focus: '55% 45%',
} as const;
