import type {
  DashboardInspection,
  DashboardInspectionDto,
  DashboardSummary,
  DashboardSummaryDto,
  DayKey,
} from '@/types/inspection';

const DAY_KEYS: readonly DayKey[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

function isDayKey(value: string): value is DayKey {
  return DAY_KEYS.some((dayKey) => dayKey === value);
}

function toDayKey(value: string): DayKey {
  if (!isDayKey(value)) {
    throw new Error(`Kunci hari tidak dikenal: ${value}`);
  }
  return value;
}

export function resolveImageUrl(imageUrl: string, apiBaseUrl: string): string {
  if (/^https?:\/\//i.test(imageUrl) || !/^https?:\/\//i.test(apiBaseUrl)) {
    return imageUrl;
  }
  return new URL(imageUrl, apiBaseUrl).toString();
}

export function toDashboardSummary(summary: DashboardSummaryDto): DashboardSummary {
  return {
    totalInspections: summary.total_inspections,
    healthyCount: summary.healthy_count,
    needsActionCount: summary.needs_action_count,
    uncertainCount: summary.uncertain_count,
    weeklyActivity: summary.weekly_activity.map((point) => ({
      dayKey: toDayKey(point.day_key),
      count: point.count,
    })),
  };
}

export function toDashboardInspection(
  inspection: DashboardInspectionDto,
  apiBaseUrl: string,
): DashboardInspection {
  let status: DashboardInspection['status'];
  if (inspection.status === 'UNCERTAIN' || inspection.condition === 'uncertain') {
    status = 'uncertain';
  } else if (inspection.status === 'SUCCESS') {
    status = inspection.condition === 'healthy' || inspection.detected_diseases.length === 0 ? 'healthy' : 'diseased';
  } else {
    throw new Error(`Status pemeriksaan tidak dikenal: ${inspection.status}`);
  }

  const resultName =
    inspection.detected_diseases.length > 0
      ? inspection.detected_diseases.map((d) => d.display_name || d.class_name).join(', ')
      : '-';

  const confidenceScore =
    inspection.detected_diseases.length > 0
      ? Math.max(...inspection.detected_diseases.map((d) => d.max_confidence))
      : inspection.detections.length > 0
        ? Math.max(...inspection.detections.map((d) => d.confidence))
        : 0;

  return {
    id: inspection.inspection_id,
    plantName: inspection.plant_display_name,
    resultName,
    status,
    confidenceScore,
    createdAt: inspection.created_at,
    imageUrl: resolveImageUrl(inspection.image_url, apiBaseUrl),
  };
}
