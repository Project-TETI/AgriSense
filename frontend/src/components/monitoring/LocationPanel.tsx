import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowLeft, CalendarDays, Clock3, Leaf, MapPin, Stethoscope } from 'lucide-react';
import { routes } from '@/config/routes';
import { copy, fillCopy } from '@/lib/copy/id';
import { conditionFromInspection, monitoringPresentation } from '@/lib/monitoring';
import { formatConfidence, formatDateTime, formatNumber, formatPredictionClass } from '@/lib/format';
import type {
  LocationInspectionDto,
  LocationInspectionPageDto,
  MonitoringCondition,
  MonitoringLocation,
} from '@/types/monitoring';

export type LocationPanelMode = 'detail' | 'history';
export type LocationPanelHistoryState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; unauthorized: boolean }
  | { status: 'ready'; page: LocationInspectionPageDto };

interface LocationPanelProps {
  location: MonitoringLocation | null;
  locationCount: number;
  inspectedCount: number;
  mode: LocationPanelMode;
  historyState: LocationPanelHistoryState;
  onShowHistory: () => void;
  onBackToDetail: () => void;
  onRetryHistory: () => void;
  onPageChange: (offset: number) => void;
}

function ConditionBadge({ condition }: { condition: MonitoringCondition | null }) {
  const { label, icon: Icon, badgeClass } = monitoringPresentation(condition);

  return (
    <span className={`inline-flex min-h-9 items-center gap-2 rounded-pill border px-3 py-1.5 text-sm font-bold ${badgeClass}`}>
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      {label}
    </span>
  );
}

/** Nama penyakit untuk lokasi sakit; null bila kondisinya bukan sakit. */
function diseaseNameOf(location: MonitoringLocation): string | null {
  if (location.condition !== 'sick' || location.predictedClass === null) return null;
  return formatPredictionClass(location.predictedClass);
}

function historyResultLabel(item: LocationInspectionDto): string {
  if (item.disease_info?.display_name) return item.disease_info.display_name;
  const condition = conditionFromInspection(item.status, item.predicted_class || null);
  if (condition === 'sick' && item.predicted_class) return formatPredictionClass(item.predicted_class);
  if (condition !== null) return monitoringPresentation(condition).label;
  return copy.monitoring.noResult;
}

function HistorySkeleton() {
  return (
    <div className="space-y-3" aria-label={copy.monitoring.historyLoading} aria-busy="true">
      {[0, 1, 2].map((row) => (
        <div key={row} className="glass-2 flex animate-pulse items-center gap-3 rounded-item p-4">
          <span className="h-10 w-10 rounded-pill bg-brand-100" />
          <span className="flex-1 space-y-2">
            <span className="block h-3 w-1/3 rounded-pill bg-brand-100" />
            <span className="block h-4 w-2/3 rounded-pill bg-brand-100" />
          </span>
        </div>
      ))}
    </div>
  );
}

function HistoryRow({ item }: { item: LocationInspectionDto }) {
  const condition = conditionFromInspection(item.status, item.predicted_class || null);
  const plant = item.plant_display_name || formatPredictionClass(item.plant);

  return (
    <li>
      <Link
        href={routes.riwayatDetail(item.inspection_id)}
        className="glass-2 flex min-h-touch items-center gap-3 rounded-item p-3 transition-colors hover:border-brand-300 hover:bg-brand-50 focus-visible:border-brand-600"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-pill bg-brand-100 text-brand-700">
          <Leaf className="h-5 w-5" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="truncate text-sm font-bold text-ink">{historyResultLabel(item)}</span>
            <ConditionBadge condition={condition} />
          </span>
          <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
            <span>{plant}</span>
            <span className="inline-flex items-center gap-1">
              <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
              {formatDateTime(item.created_at)}
            </span>
          </span>
        </span>
        <span className="hidden shrink-0 text-xs font-semibold text-ink-muted sm:block">
          {formatConfidence(item.confidence_score)}
        </span>
      </Link>
    </li>
  );
}

function HistoryContent({
  state,
  onRetry,
  onPageChange,
}: {
  state: LocationPanelHistoryState;
  onRetry: () => void;
  onPageChange: (offset: number) => void;
}) {
  if (state.status === 'error') {
    return (
      <div className="rounded-item border border-status-danger-line bg-status-danger-soft p-4" role="alert">
        <p className="text-sm font-semibold text-status-danger-ink">
          {state.unauthorized ? copy.monitoring.signInAgain : copy.monitoring.historyError}
        </p>
        <button type="button" onClick={onRetry} className="btn-secondary mt-3 min-h-touch px-4 text-sm">
          {copy.monitoring.retryHistory}
        </button>
      </div>
    );
  }

  if (state.status !== 'ready') return <HistorySkeleton />;

  const { page } = state;
  if (page.total === 0) {
    return <p className="rounded-item bg-brand-50 p-4 text-sm text-ink-muted">{copy.monitoring.historyEmpty}</p>;
  }

  const currentPage = Math.floor(page.offset / page.limit) + 1;
  const totalPages = Math.ceil(page.total / page.limit);
  const hasPrevious = page.offset > 0;
  const hasNext = page.offset + page.inspections.length < page.total;

  return (
    <div className="space-y-4">
      <ul className="max-h-[28rem] space-y-3 overflow-y-auto pr-1">
        {page.inspections.map((item) => (
          <HistoryRow key={item.inspection_id} item={item} />
        ))}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        <button
          type="button"
          disabled={!hasPrevious}
          onClick={() => onPageChange(Math.max(0, page.offset - page.limit))}
          className="btn-secondary min-h-touch px-4 text-sm disabled:cursor-not-allowed disabled:opacity-50"
        >
          {copy.monitoring.previousPage}
        </button>
        <p className="text-xs text-ink-muted" aria-live="polite">
          {fillCopy(copy.monitoring.pageStatus, {
            current: formatNumber(currentPage),
            total: formatNumber(totalPages),
          })}
        </p>
        <button
          type="button"
          disabled={!hasNext}
          onClick={() => onPageChange(page.offset + page.limit)}
          className="btn-secondary min-h-touch px-4 text-sm disabled:cursor-not-allowed disabled:opacity-50"
        >
          {copy.monitoring.nextPage}
        </button>
      </div>
    </div>
  );
}

function DetailField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{label}</p>
      {children}
    </div>
  );
}

function LocationDetail({
  location,
  onShowHistory,
}: {
  location: MonitoringLocation;
  onShowHistory: () => void;
}) {
  const diseaseName = diseaseNameOf(location);

  return (
    <div className="space-y-5">
      <div>
        <div className="mb-2 flex items-start gap-2 text-sm text-ink-muted">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" aria-hidden="true" />
          <span>{copy.monitoring.detailTitle}</span>
        </div>
        <h3 className="break-words text-xl font-bold text-ink">{location.name}</h3>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1">
        <DetailField label={copy.monitoring.plantLabel}>
          <p className="font-semibold text-ink">{location.plantDisplayName}</p>
        </DetailField>
        <DetailField label={copy.monitoring.conditionLabel}>
          <ConditionBadge condition={location.condition} />
        </DetailField>
        {location.inspected ? (
          <DetailField label={copy.monitoring.confidenceLabel}>
            <p className="font-semibold text-ink">
              {location.confidence === null ? copy.monitoring.noConfidence : formatConfidence(location.confidence)}
            </p>
          </DetailField>
        ) : null}
        {diseaseName !== null ? (
          <DetailField label={copy.monitoring.diseaseLabel}>
            <p className="break-words font-semibold text-ink">{diseaseName}</p>
          </DetailField>
        ) : null}
      </div>

      {location.inspected ? (
        <>
          <div className="flex items-start gap-2 border-t border-line pt-4 text-sm text-ink-muted">
            <CalendarDays className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              <span className="block text-xs font-semibold">{copy.monitoring.inspectedAtLabel}</span>
              <span className="mt-1 block font-medium text-ink">
                {location.inspectedAt === null ? copy.monitoring.noDate : formatDateTime(location.inspectedAt)}
              </span>
            </span>
          </div>
          <button
            type="button"
            onClick={onShowHistory}
            className="btn-primary min-h-touch w-full px-4 py-3 text-sm sm:text-base"
          >
            <Clock3 className="h-5 w-5" aria-hidden="true" />
            {copy.monitoring.historyAction}
          </button>
        </>
      ) : (
        <div className="space-y-3 border-t border-line pt-4">
          <p className="text-sm leading-6 text-ink-muted">{copy.monitoring.notInspectedBody}</p>
          <Link
            href={routes.periksaAtLocation(location.id)}
            className="btn-primary min-h-touch w-full px-4 py-3 text-sm sm:text-base"
          >
            <Stethoscope className="h-5 w-5" aria-hidden="true" />
            {copy.monitoring.inspectHere}
          </Link>
        </div>
      )}
    </div>
  );
}

function PanelEmptyState({ locationCount, inspectedCount }: { locationCount: number; inspectedCount: number }) {
  const noLocations = locationCount === 0;
  const noInspections = !noLocations && inspectedCount === 0;
  const title = noLocations
    ? copy.monitoring.emptyTitle
    : noInspections
      ? copy.monitoring.allUninspectedTitle
      : copy.monitoring.detailTitle;
  const body = noLocations
    ? copy.monitoring.emptyBody
    : noInspections
      ? copy.monitoring.allUninspectedBody
      : copy.monitoring.selectLocation;

  return (
    <div className="space-y-4">
      <div className="flex min-h-48 flex-col items-center justify-center rounded-item bg-brand-50 p-5 text-center">
        <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-pill bg-white text-brand-700 shadow-1">
          {noLocations ? <Leaf className="h-6 w-6" aria-hidden="true" /> : <MapPin className="h-6 w-6" aria-hidden="true" />}
        </span>
        <h3 className="font-bold text-ink">{title}</h3>
        <p className="mt-2 max-w-sm text-sm leading-6 text-ink-muted">{body}</p>
      </div>
      <HowToSteps />
    </div>
  );
}

const HOW_TO_STEPS = [
  copy.monitoring.howToStepOne,
  copy.monitoring.howToStepTwo,
  copy.monitoring.howToStepThree,
];

function HowToSteps() {
  return (
    <section aria-label={copy.monitoring.howToTitle} className="rounded-item border border-line p-4">
      <h4 className="text-xs font-bold uppercase tracking-wide text-ink-muted">{copy.monitoring.howToTitle}</h4>
      <ol className="mt-3 space-y-2 text-sm leading-6 text-ink">
        {HOW_TO_STEPS.map((step, index) => (
          <li key={step} className="flex items-start gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-pill bg-brand-100 text-xs font-bold text-brand-700">
              {formatNumber(index + 1)}
            </span>
            {step}
          </li>
        ))}
      </ol>
    </section>
  );
}

export function LocationPanel({
  location,
  locationCount,
  inspectedCount,
  mode,
  historyState,
  onShowHistory,
  onBackToDetail,
  onRetryHistory,
  onPageChange,
}: LocationPanelProps) {
  return (
    <aside className="glass-1 min-w-0 rounded-card p-4 sm:p-5 lg:h-full lg:overflow-y-auto">
      <div className="mb-4 flex min-h-10 items-center justify-between gap-3">
        <h2 className="text-title font-bold text-ink">
          {mode === 'history' ? copy.monitoring.historyTitle : copy.monitoring.detailTitle}
        </h2>
        {mode === 'history' ? (
          <button
            type="button"
            onClick={onBackToDetail}
            className="inline-flex min-h-touch items-center gap-2 rounded-item px-3 text-sm font-semibold text-brand-700 hover:bg-brand-50"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">{copy.monitoring.backToDetail}</span>
            <span className="sm:hidden">{copy.monitoring.detailTitle}</span>
          </button>
        ) : null}
      </div>

      {mode === 'history' ? (
        <HistoryContent state={historyState} onRetry={onRetryHistory} onPageChange={onPageChange} />
      ) : location !== null ? (
        <LocationDetail location={location} onShowHistory={onShowHistory} />
      ) : (
        <PanelEmptyState locationCount={locationCount} inspectedCount={inspectedCount} />
      )}
    </aside>
  );
}
