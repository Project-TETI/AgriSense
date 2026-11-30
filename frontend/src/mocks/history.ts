import type { HistoryItem } from '@/types/inspection';

/** Tanggal mock relatif terhadap hari ini agar kelompok tanggal selalu terisi. */
function daysAgo(days: number, hour: number, minute: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
}

const HEALTHY_NAME = 'Daun sehat';
const UNCERTAIN_NAME = 'Belum pasti';

/** 12 pemeriksaan campuran: 5 sakit, 6 sehat, 1 belum pasti. */
export const mockHistory: HistoryItem[] = [
  {
    id: 'insp-1052',
    plantName: 'Tomat',
    resultName: 'Bercak Daun Awal (Early Blight)',
    status: 'diseased',
    confidencePercent: 94,
    createdAt: daysAgo(0, 14, 20),
  },
  {
    id: 'insp-1051',
    plantName: 'Tomat',
    resultName: HEALTHY_NAME,
    status: 'healthy',
    confidencePercent: 98,
    createdAt: daysAgo(0, 9, 5),
  },
  {
    id: 'insp-1050',
    plantName: 'Tomat',
    resultName: UNCERTAIN_NAME,
    status: 'uncertain',
    confidencePercent: 52,
    createdAt: daysAgo(1, 16, 40),
  },
  {
    id: 'insp-1049',
    plantName: 'Tomat',
    resultName: 'Embun Tepung',
    status: 'diseased',
    confidencePercent: 89,
    createdAt: daysAgo(1, 7, 30),
    thumbnailUrl: '/images/embun-tepung.jpg',
  },
  {
    id: 'insp-1048',
    plantName: 'Tomat',
    resultName: HEALTHY_NAME,
    status: 'healthy',
    confidencePercent: 96,
    createdAt: daysAgo(3, 10, 15),
  },
  {
    id: 'insp-1047',
    plantName: 'Tomat',
    resultName: 'Bercak Daun Awal (Early Blight)',
    status: 'diseased',
    confidencePercent: 91,
    createdAt: daysAgo(5, 15, 50),
    thumbnailUrl: '/images/bercak-daun.jpg',
  },
  {
    id: 'insp-1046',
    plantName: 'Cabai',
    resultName: HEALTHY_NAME,
    status: 'healthy',
    confidencePercent: 93,
    createdAt: daysAgo(12, 8, 40),
  },
  {
    id: 'insp-1045',
    plantName: 'Padi',
    resultName: 'Hawar Daun Bakteri',
    status: 'diseased',
    confidencePercent: 88,
    createdAt: daysAgo(18, 13, 25),
    thumbnailUrl: '/images/hawar-daun.jpg',
  },
  {
    id: 'insp-1044',
    plantName: 'Cabai',
    resultName: HEALTHY_NAME,
    status: 'healthy',
    confidencePercent: 97,
    createdAt: daysAgo(26, 11, 10),
  },
  {
    id: 'insp-1043',
    plantName: 'Tomat',
    resultName: HEALTHY_NAME,
    status: 'healthy',
    confidencePercent: 95,
    createdAt: daysAgo(40, 16, 5),
  },
  {
    id: 'insp-1042',
    plantName: 'Padi',
    resultName: 'Hawar Daun Bakteri',
    status: 'diseased',
    confidencePercent: 86,
    createdAt: daysAgo(45, 7, 55),
    thumbnailUrl: '/images/hawar-daun.jpg',
  },
  {
    id: 'insp-1041',
    plantName: 'Tomat',
    resultName: HEALTHY_NAME,
    status: 'healthy',
    confidencePercent: 92,
    createdAt: daysAgo(60, 9, 35),
  },
];
