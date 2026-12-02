import { conditionFromInspection } from '@/lib/monitoring';
import type {
  CreateLocationRequestDto,
  LocationInspectionDto,
  LocationInspectionPageDto,
  LocationMapPointDto,
  MonitoringLocationDto,
  PlantDto,
} from '@/types/monitoring';

/** Jeda tiruan agar skeleton peta tetap terlihat saat uji tanpa backend. */
export const MOCK_MAP_DELAY_MS = 400;

export const mockPlants: PlantDto[] = [
  {
    id: 'plant-tomato',
    name: 'tomato',
    display_name: 'Tomat',
    created_at: '2025-01-05T02:00:00Z',
  },
  {
    id: 'plant-rice',
    name: 'rice',
    display_name: 'Padi',
    created_at: '2025-01-05T02:00:00Z',
  },
];

/** Satu kebun di Sleman dengan empat petak berdekatan (sekitar 150-300 meter antar titik). */
const baseLocations: MonitoringLocationDto[] = [
  {
    id: 'loc-petak-utara',
    name: 'Petak Utara',
    plant: 'tomato',
    plant_display_name: 'Tomat',
    latitude: -7.751,
    longitude: 110.38,
    created_at: '2025-02-01T01:30:00Z',
  },
  {
    id: 'loc-petak-selatan',
    name: 'Petak Selatan',
    plant: 'tomato',
    plant_display_name: 'Tomat',
    latitude: -7.753,
    longitude: 110.38,
    created_at: '2025-02-03T02:10:00Z',
  },
  {
    id: 'loc-petak-timur',
    name: 'Petak Timur',
    plant: 'tomato',
    plant_display_name: 'Tomat',
    latitude: -7.752,
    longitude: 110.3812,
    created_at: '2025-02-05T03:15:00Z',
  },
  {
    id: 'loc-petak-barat',
    name: 'Petak Barat',
    plant: 'tomato',
    plant_display_name: 'Tomat',
    latitude: -7.752,
    longitude: 110.3788,
    created_at: '2025-02-08T04:20:00Z',
  },
];

interface MockInspectionSeed {
  locationId: string;
  inspectionId: string;
  status: string;
  predictedClass: string;
  confidence: number;
  diseaseName: string | null;
  createdAt: string;
}

/** Petak Barat sengaja tanpa pemeriksaan agar status "belum tersedia" ikut teruji. */
const inspectionSeeds: MockInspectionSeed[] = [
  {
    locationId: 'loc-petak-utara',
    inspectionId: 'insp-utara-2',
    status: 'SUCCESS',
    predictedClass: 'healthy',
    confidence: 0.94,
    diseaseName: null,
    createdAt: '2025-03-10T01:05:00Z',
  },
  {
    locationId: 'loc-petak-utara',
    inspectionId: 'insp-utara-1',
    status: 'SUCCESS',
    predictedClass: 'healthy',
    confidence: 0.88,
    diseaseName: null,
    createdAt: '2025-03-02T01:05:00Z',
  },
  {
    locationId: 'loc-petak-selatan',
    inspectionId: 'insp-selatan-1',
    status: 'SUCCESS',
    predictedClass: 'leaf_blight',
    confidence: 0.91,
    diseaseName: 'Hawar daun',
    createdAt: '2025-03-11T03:40:00Z',
  },
  {
    locationId: 'loc-petak-timur',
    inspectionId: 'insp-timur-1',
    status: 'UNCERTAIN',
    predictedClass: 'unknown',
    confidence: 0.42,
    diseaseName: null,
    createdAt: '2025-03-09T06:25:00Z',
  },
];

/** Lokasi yang dibuat di mode mock; disimpan di memori modul agar langsung muncul di peta. */
const createdLocations: MonitoringLocationDto[] = [];

function plantDisplayName(code: string): string {
  return mockPlants.find((plant) => plant.name === code)?.display_name ?? code;
}

export function mockListLocations(): MonitoringLocationDto[] {
  return [...createdLocations, ...baseLocations];
}

export function mockCreateLocation(request: CreateLocationRequestDto): MonitoringLocationDto {
  const location: MonitoringLocationDto = {
    id: `loc-mock-${createdLocations.length + 1}-${Math.round(request.latitude * 1000)}`,
    name: request.name,
    plant: request.plant,
    plant_display_name: plantDisplayName(request.plant),
    latitude: request.latitude,
    longitude: request.longitude,
    created_at: new Date().toISOString(),
  };
  createdLocations.unshift(location);
  return location;
}

export function mockLocationMap(): LocationMapPointDto[] {
  const latestByLocation = new Map<string, MockInspectionSeed>();
  inspectionSeeds.forEach((seed) => {
    const current = latestByLocation.get(seed.locationId);
    if (!current || Date.parse(seed.createdAt) > Date.parse(current.createdAt)) {
      latestByLocation.set(seed.locationId, seed);
    }
  });

  return mockListLocations().flatMap((location) => {
    const seed = latestByLocation.get(location.id);
    if (!seed) return [];
    return [
      {
        id: location.id,
        latest_inspection_id: seed.inspectionId,
        name: location.name,
        plant: location.plant,
        latitude: location.latitude,
        longitude: location.longitude,
        status: seed.status,
        created_at: seed.createdAt,
        condition: conditionFromInspection(seed.status, seed.diseaseName !== null),
        detected_classes: seed.diseaseName !== null ? [seed.predictedClass] : [],
      },
    ];
  });
}

function toInspectionDto(seed: MockInspectionSeed): LocationInspectionDto {
  const location = mockListLocations().find((item) => item.id === seed.locationId);
  const condition = conditionFromInspection(seed.status, seed.diseaseName !== null) ?? 'uncertain';
  return {
    inspection_id: seed.inspectionId,
    plant: location?.plant ?? 'tomato',
    plant_display_name: location?.plant_display_name ?? 'Tomat',
    status: seed.status,
    condition,
    detected_diseases:
      seed.diseaseName === null
        ? []
        : [
            {
              class_name: seed.predictedClass,
              display_name: seed.diseaseName,
              count: 1,
              max_confidence: seed.confidence,
              catalog_available: true,
              disease_info: {
                class_name: seed.predictedClass,
                display_name: seed.diseaseName,
                cause: 'Jamur yang menyebar saat daun lembap.',
                description: 'Bercak melebar dari ujung daun lalu mengering.',
                symptoms: 'Bercak cokelat dengan tepi kuning.',
                recommendation: 'Buang daun sakit, kurangi kelembapan, lalu semprot fungisida.',
              },
            },
          ],
    detections:
      seed.status === 'UNCERTAIN'
        ? []
        : [
            {
              class_name: seed.predictedClass,
              display_name: seed.diseaseName ?? 'Sehat',
              confidence: seed.confidence,
              bbox: [40, 50, 240, 260],
            },
          ],
    image_url: '/images/hawar-daun.jpg',
    location_id: seed.locationId,
    latitude: location?.latitude ?? null,
    longitude: location?.longitude ?? null,
    created_at: seed.createdAt,
  };
}

export function mockLocationInspectionPage(
  locationId: string,
  limit: number,
  offset: number,
): LocationInspectionPageDto {
  const all = inspectionSeeds.filter((seed) => seed.locationId === locationId).map(toInspectionDto);
  return {
    inspections: all.slice(offset, offset + limit),
    total: all.length,
    limit,
    offset,
  };
}
