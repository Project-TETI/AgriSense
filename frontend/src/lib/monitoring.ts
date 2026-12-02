import { CircleHelp } from 'lucide-react';
import { PERIKSA_LOCATION_PARAM } from '@/config/routes';
import { copy } from '@/lib/copy/id';
import { presentationForTone, type StatusPresentation, type StatusTone } from '@/lib/inspection-status';
import type {
  LocationMapPointDto,
  MonitoringCondition,
  MonitoringCounts,
  MonitoringLocation,
  MonitoringLocationDto,
} from '@/types/monitoring';

const CLASS_CODE_PATTERN = /^[a-z0-9]+(_[a-z0-9]+)*$/;

const CONDITION_TONE: Record<MonitoringCondition, StatusTone> = {
  healthy: 'healthy',
  sick: 'sick',
  uncertain: 'uncertain',
};

export function conditionFromInspection(
  status: string,
  predictedClass: string | null,
): MonitoringCondition | null {
  if (predictedClass === null || !CLASS_CODE_PATTERN.test(predictedClass)) return null;
  if (status === 'SUCCESS' && predictedClass === 'healthy') return 'healthy';
  if (status === 'SUCCESS' && predictedClass !== 'unknown') return 'sick';
  if (status === 'UNCERTAIN' && predictedClass === 'unknown') return 'uncertain';
  return null;
}

/**
 * Status satu lokasi = kondisi pemeriksaan terakhir di lokasi itu.
 * Lokasi tanpa pemeriksaan tidak dikembalikan endpoint peta, jadi kondisinya null
 * dan dibaca sebagai "belum tersedia".
 */
export function toMonitoringLocations(
  locations: MonitoringLocationDto[],
  points: LocationMapPointDto[],
): MonitoringLocation[] {
  const latest = new Map(points.map((point) => [point.id, point]));
  return locations.map((location) => {
    const point = latest.get(location.id);
    return {
      id: location.id,
      name: location.name,
      plant: location.plant,
      plantDisplayName: location.plant_display_name,
      latitude: location.latitude,
      longitude: location.longitude,
      condition: point?.condition ?? null,
      inspected: point !== undefined,
      latestInspectionId: point?.latest_inspection_id ?? null,
      inspectionStatus: point?.status ?? null,
      predictedClass: point?.predicted_class ?? null,
      confidence: point?.confidence ?? null,
      inspectedAt: point?.created_at ?? null,
    };
  });
}

/** Angka kartu ringkasan: semua lokasi dihitung, termasuk yang belum diperiksa. */
export function countMonitoringLocations(locations: MonitoringLocation[]): MonitoringCounts {
  return locations.reduce<MonitoringCounts>(
    (counts, location) => ({
      total: counts.total + 1,
      healthy: counts.healthy + (location.condition === 'healthy' ? 1 : 0),
      sick: counts.sick + (location.condition === 'sick' ? 1 : 0),
      uncertain: counts.uncertain + (location.condition === 'uncertain' ? 1 : 0),
      unavailable: counts.unavailable + (location.condition === null ? 1 : 0),
    }),
    { total: 0, healthy: 0, sick: 0, uncertain: 0, unavailable: 0 },
  );
}

/** Nada visual penanda dan badge; memakai token status yang sudah ada. */
export function monitoringPresentation(condition: MonitoringCondition | null): StatusPresentation {
  if (condition === null) {
    return {
      tone: 'neutral',
      label: copy.monitoring.unavailable,
      icon: CircleHelp,
      badgeClass: 'bg-brand-50 text-ink-muted border-line',
    };
  }
  return presentationForTone(CONDITION_TONE[condition]);
}

/** Kelas penanda peta per nada status. */
export function monitoringMarkerTone(condition: MonitoringCondition | null): string {
  return condition ?? 'unknown';
}

/** Lokasi yang diminta lewat query param halaman Periksa; null bila tidak ada. */
export function readLocationIdParam(search: string): string | null {
  const value = new URLSearchParams(search).get(PERIKSA_LOCATION_PARAM);
  return value !== null && value.trim() !== '' ? value : null;
}
