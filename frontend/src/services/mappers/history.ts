import { diseaseLabelOf, presentationOf, toneOf } from '@/lib/inspection-status';
import type { HistoryItem, HistoryStatus, Inspection } from '@/types/inspection';

/** Foto yang ditolak tetap muncul di riwayat sebagai hasil yang belum pasti. */
const STATUS_OF_TONE: Record<ReturnType<typeof toneOf>, HistoryStatus> = {
  healthy: 'healthy',
  sick: 'diseased',
  uncertain: 'uncertain',
  neutral: 'uncertain',
};

/** Ubah kontrak backend /api/v1/inspections menjadi baris riwayat. */
export function toHistoryItem(inspection: Inspection): HistoryItem {
  const presentation = presentationOf(inspection);
  return {
    id: inspection.id,
    plantName: inspection.crop_name,
    resultName: diseaseLabelOf(inspection) ?? presentation.label,
    status: STATUS_OF_TONE[toneOf(inspection)],
    confidencePercent: Math.round(Math.min(Math.max(inspection.confidence_score, 0), 1) * 100),
    createdAt: inspection.created_at,
    thumbnailUrl: inspection.thumbnail_url || undefined,
  };
}
