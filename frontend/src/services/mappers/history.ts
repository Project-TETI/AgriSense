import { copy } from '@/lib/copy/id';
import type { DashboardInspection, HistoryItem } from '@/types/inspection';

/** Ubah data pemeriksaan backend menjadi baris riwayat. */
export function toHistoryItem(inspection: DashboardInspection): HistoryItem {
  return {
    id: inspection.id,
    plantName: inspection.plantName,
    resultName:
      inspection.status === 'healthy'
        ? copy.status.healthy
        : inspection.status === 'uncertain'
          ? copy.status.uncertain
          : inspection.resultName,
    status: inspection.status,
    confidencePercent: Math.round(Math.min(Math.max(inspection.confidenceScore, 0), 1) * 100),
    createdAt: inspection.createdAt,
    thumbnailUrl: inspection.imageUrl || undefined,
  };
}
