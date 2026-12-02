import { recentInspections, summarizeInspections } from '@/lib/dashboard';
import { copy } from '@/lib/copy/id';
import type {
  DashboardInspection,
  DashboardSummary,
  DiseaseGuide,
  FieldCondition,
  HistoryStatus,
} from '@/types/inspection';

export const mockFieldCondition: FieldCondition = {
  temperatureCelsius: 29,
  humidityPercent: 74,
  conditionKey: 'cloudy',
};

interface MockInspectionSeed {
  /** Selisih hari dari hari ini; 0 berarti hari ini. */
  dayOffset: number;
  hour: number;
  plantName: string;
  resultName: string;
  status: HistoryStatus;
  confidenceScore: number;
  imageUrl: string;
}

const MOCK_INSPECTION_SEEDS: readonly MockInspectionSeed[] = [
  { dayOffset: 0, hour: 9, plantName: 'Tomat', resultName: copy.status.healthy, status: 'healthy', confidenceScore: 0.94, imageUrl: '/images/contoh-daun-baik.png' },
  { dayOffset: 0, hour: 15, plantName: 'Cabai', resultName: 'Bercak daun', status: 'diseased', confidenceScore: 0.88, imageUrl: '/images/bercak-daun.jpg' },
  { dayOffset: 1, hour: 8, plantName: 'Tomat', resultName: 'Embun tepung', status: 'diseased', confidenceScore: 0.82, imageUrl: '/images/embun-tepung.jpg' },
  { dayOffset: 1, hour: 16, plantName: 'Padi', resultName: copy.status.uncertain, status: 'uncertain', confidenceScore: 0.41, imageUrl: '/images/contoh-daun-kurang-baik.png' },
  { dayOffset: 2, hour: 10, plantName: 'Padi', resultName: 'Hawar daun', status: 'diseased', confidenceScore: 0.9, imageUrl: '/images/hawar-daun.jpg' },
  { dayOffset: 3, hour: 7, plantName: 'Tomat', resultName: copy.status.healthy, status: 'healthy', confidenceScore: 0.96, imageUrl: '/images/contoh-daun-baik.png' },
  { dayOffset: 3, hour: 13, plantName: 'Cabai', resultName: copy.status.healthy, status: 'healthy', confidenceScore: 0.91, imageUrl: '/images/contoh-daun-baik.png' },
  { dayOffset: 4, hour: 11, plantName: 'Cabai', resultName: copy.status.uncertain, status: 'uncertain', confidenceScore: 0.38, imageUrl: '/images/contoh-daun-kurang-baik.png' },
  { dayOffset: 5, hour: 9, plantName: 'Padi', resultName: copy.status.healthy, status: 'healthy', confidenceScore: 0.93, imageUrl: '/images/contoh-daun-baik.png' },
  { dayOffset: 6, hour: 14, plantName: 'Tomat', resultName: 'Bercak daun', status: 'diseased', confidenceScore: 0.85, imageUrl: '/images/bercak-daun.jpg' },
];

function seedCreatedAt(seed: MockInspectionSeed, today: Date): string {
  const created = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() - seed.dayOffset,
    seed.hour,
  );
  return created.toISOString();
}

/** Satu-satunya sumber data beranda mode contoh; semua angka diturunkan dari daftar ini. */
export function mockDashboardInspections(today: Date): DashboardInspection[] {
  return MOCK_INSPECTION_SEEDS.map((seed, index) => ({
    id: `contoh-pemeriksaan-${index + 1}`,
    plantName: seed.plantName,
    resultName: seed.resultName,
    status: seed.status,
    confidenceScore: seed.confidenceScore,
    createdAt: seedCreatedAt(seed, today),
    imageUrl: seed.imageUrl,
  }));
}

export function mockDashboardSummary(today: Date): DashboardSummary {
  return summarizeInspections(mockDashboardInspections(today), today);
}

export function mockRecentInspections(today: Date, limit: number): DashboardInspection[] {
  return recentInspections(mockDashboardInspections(today), limit);
}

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
