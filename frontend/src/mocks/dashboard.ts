import { inspectionPage, recentInspections, summarizeInspections } from '@/lib/dashboard';
import { copy } from '@/lib/copy/id';
import type { InspectionResponseDto } from '@/services/mappers/inspection';
import type {
  DashboardInspection,
  DashboardSummary,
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

/** Satu halaman daftar pemeriksaan contoh, dengan urutan dan parameter seperti backend. */
export function mockInspectionPage(
  today: Date,
  limit: number,
  offset: number,
): { inspections: DashboardInspection[]; total: number } {
  return inspectionPage(mockDashboardInspections(today), limit, offset);
}

/** Ukuran foto contoh dan satu kotak deteksi di tengahnya, hanya untuk data contoh. */
const MOCK_IMAGE_SIZE = 640;
const MOCK_DETECTION_BBOX: [number, number, number, number] = [128, 128, 512, 512];

/** class_name turunan nama hasil, mengikuti gaya kode kelas model (huruf kecil, garis bawah). */
function classNameOf(resultName: string): string {
  return resultName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

/**
 * Foto contoh ada di public/ milik frontend, bukan di backend. Detail melewati
 * resolveImageUrl yang menempelkan NEXT_PUBLIC_API_BASE_URL pada alamat relatif,
 * jadi alamat seed dijadikan absolut ke origin halaman agar dibiarkan apa adanya.
 */
function sameOriginImageUrl(imageUrl: string): string {
  if (typeof window === 'undefined') return imageUrl;
  return new URL(imageUrl, window.location.origin).toString();
}

/**
 * Detail satu pemeriksaan contoh, dibentuk dari baris yang sama dengan daftar Beranda,
 * sehingga label, tingkat keyakinan, foto, dan tanggalnya selalu cocok. null berarti
 * id tidak ada, yang di service menjadi galat "tidak ditemukan".
 */
export function mockInspectionDetail(id: string, today: Date): InspectionResponseDto | null {
  const inspection = mockDashboardInspections(today).find((item) => item.id === id);
  if (!inspection) return null;

  const className = classNameOf(inspection.resultName);
  const diseased = inspection.status === 'diseased';

  return {
    inspection_id: inspection.id,
    plant: classNameOf(inspection.plantName),
    plant_display_name: inspection.plantName,
    status: inspection.status === 'uncertain' ? 'UNCERTAIN' : 'SUCCESS',
    condition: inspection.status === 'uncertain' ? 'uncertain' : diseased ? 'sick' : 'healthy',
    detected_diseases: diseased
      ? [
          {
            class_name: className,
            display_name: inspection.resultName,
            count: 1,
            max_confidence: inspection.confidenceScore,
            catalog_available: false,
            disease_info: null,
          },
        ]
      : [],
    detections: [
      {
        class_name: className,
        display_name: inspection.resultName,
        confidence: inspection.confidenceScore,
        bbox: MOCK_DETECTION_BBOX,
      },
    ],
    image_url: sameOriginImageUrl(inspection.imageUrl),
    latitude: null,
    longitude: null,
    created_at: inspection.createdAt,
    metadata: { image_width: MOCK_IMAGE_SIZE, image_height: MOCK_IMAGE_SIZE },
  };
}
