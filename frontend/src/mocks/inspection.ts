import { InspectionError, type InspectionErrorKind, type InspectionResult } from '@/types/inspection';

/** Isi teks di bawah ini hanya contoh untuk mode mock, bukan panduan pertanian. */

export type DemoKey =
  | 'sakit'
  | 'sehat'
  | 'belum-pasti'
  | 'buram'
  | 'bukan-daun'
  | 'koneksi'
  | 'gangguan'
  | 'belum-masuk';

export const mockDiseased: InspectionResult = {
  id: 'mock-diseased',
  outcome: 'diseased',
  plantName: 'Tomat',
  confidencePercent: 94,
  detectedDiseases: [
    {
      className: 'early_blight',
      displayName: 'Bercak Daun Awal (Early Blight)',
      count: 2,
      confidencePercent: 94,
      catalogAvailable: true,
      info: {
        about: 'Contoh: penyakit jamur pada daun tomat yang mudah menyebar saat udara lembap.',
        cause: 'Contoh: jamur Alternaria solani.',
        symptoms: 'Contoh: bercak cokelat berlingkar di daun tua, daun di sekitarnya menguning.',
        actions: [
          'Contoh: petik dan buang daun yang sakit.',
          'Contoh: siram di pangkal tanaman, jaga daun tetap kering.',
          'Contoh: semprot obat jamur sesuai petunjuk di kemasan.',
        ],
      },
    },
  ],
  detections: [
    {
      className: 'early_blight',
      displayName: 'Bercak Daun Awal (Early Blight)',
      confidencePercent: 94,
      bbox: [80, 90, 260, 250],
    },
    {
      className: 'early_blight',
      displayName: 'Bercak Daun Awal (Early Blight)',
      confidencePercent: 81,
      bbox: [300, 220, 440, 360],
    },
  ],
  metadata: {
    imageWidth: 640,
    imageHeight: 640,
  },
};

export const mockHealthy: InspectionResult = {
  id: 'mock-healthy',
  outcome: 'healthy',
  plantName: 'Tomat',
  confidencePercent: 98,
  detectedDiseases: [],
  detections: [
    {
      className: 'healthy',
      displayName: 'Sehat',
      confidencePercent: 98,
      bbox: [100, 80, 520, 540],
    },
  ],
  metadata: {
    imageWidth: 640,
    imageHeight: 640,
  },
};

export const mockUncertain: InspectionResult = {
  id: 'mock-uncertain',
  outcome: 'uncertain',
  plantName: 'Tomat',
  confidencePercent: 0,
  detectedDiseases: [],
  detections: [],
};

const RESULTS: Partial<Record<DemoKey, InspectionResult>> = {
  sakit: mockDiseased,
  sehat: mockHealthy,
  'belum-pasti': mockUncertain,
};

const ERRORS: Partial<Record<DemoKey, InspectionErrorKind>> = {
  buram: 'blurry',
  'bukan-daun': 'not_leaf',
  koneksi: 'network',
  gangguan: 'service',
  'belum-masuk': 'unauthorized',
};

export const MOCK_DELAY_MS = 1500;

export function isDemoKey(value: string | null): value is DemoKey {
  return value !== null && (value in RESULTS || value in ERRORS);
}

/** Hasilkan hasil atau galat sesuai kunci demo; melempar InspectionError bila kunci galat. */
export function resolveMockInspection(demo: DemoKey | null): InspectionResult {
  const errorKind = demo ? ERRORS[demo] : undefined;
  if (errorKind) throw new InspectionError(errorKind);
  return (demo ? RESULTS[demo] : undefined) ?? mockDiseased;
}
