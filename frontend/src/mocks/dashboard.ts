import type {
  DashboardUser,
  DiseaseGuide,
  FieldCondition,
  WeeklyActivityPoint,
} from '@/types/inspection';

export const mockUser: DashboardUser = { name: 'Setyanto' };

export const mockFieldCondition: FieldCondition = {
  temperatureCelsius: 29,
  humidityPercent: 74,
  conditionKey: 'cloudy',
};

export const mockWeeklyActivity: WeeklyActivityPoint[] = [
  { dayKey: 'mon', count: 12 },
  { dayKey: 'tue', count: 18 },
  { dayKey: 'wed', count: 24 },
  { dayKey: 'thu', count: 20 },
  { dayKey: 'fri', count: 28 },
  { dayKey: 'sat', count: 16 },
  { dayKey: 'sun', count: 10 },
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
