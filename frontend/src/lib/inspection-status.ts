import { CheckCircle2, AlertTriangle, HelpCircle, ImageOff, type LucideIcon } from 'lucide-react';
import { copy } from '@/lib/copy/id';
import type { HistoryStatus, Inspection } from '@/types/inspection';

/** Nada visual PRD F2.1: hijau = sehat, kuning = kurang yakin, merah = sakit. */
export type StatusTone = 'healthy' | 'uncertain' | 'sick' | 'neutral';

export interface StatusPresentation {
  tone: StatusTone;
  label: string;
  icon: LucideIcon;
  /** Kelas kontainer badge (warna solid, bukan gradien). */
  badgeClass: string;
}

const PRESENTATION: Record<StatusTone, StatusPresentation> = {
  healthy: {
    tone: 'healthy',
    label: copy.status.healthy,
    icon: CheckCircle2,
    badgeClass: 'bg-status-healthy-soft text-status-healthy-ink border-status-healthy-line',
  },
  uncertain: {
    tone: 'uncertain',
    label: copy.status.uncertain,
    icon: HelpCircle,
    badgeClass: 'bg-status-caution-soft text-status-caution-ink border-status-caution-line',
  },
  sick: {
    tone: 'sick',
    label: copy.status.sick,
    icon: AlertTriangle,
    badgeClass: 'bg-status-danger-soft text-status-danger-ink border-status-danger-line',
  },
  neutral: {
    tone: 'neutral',
    label: copy.status.rejected,
    icon: ImageOff,
    badgeClass: 'bg-brand-50 text-brand-900 border-brand-200',
  },
};

export function toneOf(inspection: Inspection): StatusTone {
  if (inspection.status === 'REJECTED') return 'neutral';
  if (inspection.status === 'UNCERTAIN') return 'uncertain';
  const severity = inspection.disease_info?.severity_level;
  if (!inspection.disease_info || severity === 'NONE') return 'healthy';
  return 'sick';
}

export function presentationOf(inspection: Inspection): StatusPresentation {
  return PRESENTATION[toneOf(inspection)];
}

export function presentationForTone(tone: StatusTone): StatusPresentation {
  return PRESENTATION[tone];
}

/** Nama penyakit untuk dibaca petani; null bila daun sehat. */
export function diseaseLabelOf(inspection: Inspection): string | null {
  return inspection.disease_info?.display_name ?? null;
}

const HISTORY_TONE: Record<HistoryStatus, StatusTone> = {
  healthy: 'healthy',
  diseased: 'sick',
  uncertain: 'uncertain',
};

export function presentationForHistory(status: HistoryStatus): StatusPresentation {
  return PRESENTATION[HISTORY_TONE[status]];
}
