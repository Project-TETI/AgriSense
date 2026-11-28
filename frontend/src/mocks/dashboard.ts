import type {
  DashboardSummary,
  DashboardUser,
  DiseaseGuide,
  FieldCondition,
  Inspection,
} from '@/types/inspection';

/** Tanggal mock dibuat relatif terhadap hari ini agar riwayat selalu terasa baru. */
function daysAgo(days: number, hour: number, minute: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
}

export const mockUser: DashboardUser = { name: 'Setyanto' };

export const mockFieldCondition: FieldCondition = {
  temperatureCelsius: 29,
  humidityPercent: 74,
  conditionKey: 'cloudy',
};

export const mockSummary: DashboardSummary = {
  totalInspections: 128,
  healthyCount: 96,
  needsActionCount: 32,
  weeklyActivity: [
    { dayKey: 'mon', count: 12 },
    { dayKey: 'tue', count: 18 },
    { dayKey: 'wed', count: 24 },
    { dayKey: 'thu', count: 20 },
    { dayKey: 'fri', count: 28 },
    { dayKey: 'sat', count: 16 },
    { dayKey: 'sun', count: 10 },
  ],
};

export const mockInspections: Inspection[] = [
  {
    id: 'insp-1041',
    crop_name: 'Tomat Cherry',
    status: 'SUCCESS',
    predicted_class: 'tomato_early_blight',
    confidence_score: 0.94,
    created_at: daysAgo(0, 14, 32),
    thumbnail_url: '/images/bercak-daun.jpg',
    disease_info: { display_name: 'Bercak daun', severity_level: 'MEDIUM' },
  },
  {
    id: 'insp-1040',
    crop_name: 'Cabai Rawit',
    status: 'SUCCESS',
    predicted_class: 'chili_healthy',
    confidence_score: 0.98,
    created_at: daysAgo(1, 9, 17),
    thumbnail_url: '/images/embun-tepung.jpg',
    disease_info: { display_name: 'Daun sehat', severity_level: 'NONE' },
  },
  {
    id: 'insp-1039',
    crop_name: 'Padi Ciherang',
    status: 'SUCCESS',
    predicted_class: 'rice_bacterial_blight',
    confidence_score: 0.89,
    created_at: daysAgo(2, 16, 45),
    thumbnail_url: '/images/hawar-daun.jpg',
    disease_info: { display_name: 'Hawar daun bakteri', severity_level: 'HIGH' },
  },
  {
    id: 'insp-1038',
    crop_name: 'Tomat Cherry',
    status: 'UNCERTAIN',
    predicted_class: 'unknown',
    confidence_score: 0.41,
    created_at: daysAgo(3, 7, 5),
    thumbnail_url: '/images/bercak-daun.jpg',
    disease_info: null,
  },
];

export const mockDiseaseGuides: DiseaseGuide[] = [
  {
    id: 'bercak-daun',
    display_name: 'Bercak daun',
    latin_name: 'Alternaria solani',
    summary: 'Ada bulatan cokelat di daun. Buang daun bawah yang sakit, lalu semprot fungisida.',
    thumbnail_url: '/images/bercak-daun.jpg',
  },
  {
    id: 'embun-tepung',
    display_name: 'Embun tepung',
    latin_name: 'Erysiphe cichoracearum',
    summary: 'Daun seperti ditaburi bedak putih. Renggangkan tanaman agar angin masuk.',
    thumbnail_url: '/images/embun-tepung.jpg',
  },
  {
    id: 'hawar-daun',
    display_name: 'Hawar daun',
    latin_name: 'Xanthomonas oryzae',
    summary: 'Daun mengering cokelat dari tepi. Perbaiki saluran air dan tambah pupuk kalium.',
    thumbnail_url: '/images/hawar-daun.jpg',
  },
];
