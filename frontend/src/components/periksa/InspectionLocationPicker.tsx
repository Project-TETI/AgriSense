'use client';

import { useEffect, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { CreateLocationDialog } from '@/components/monitoring/CreateLocationDialog';
import { Select, type SelectOption } from '@/components/ui/Select';
import { copy, fillCopy } from '@/lib/copy/id';
import { listLocations } from '@/services/location-monitoring';
import type { MonitoringLocationDto } from '@/types/monitoring';

interface InspectionLocationPickerProps {
  plantCode: string;
  /** Lokasi yang diminta dari peta lewat query param; diabaikan bila tidak cocok. */
  requestedLocationId: string | null;
  selectedLocationId: string | null;
  refreshKey: number;
  selectionError: string | null;
  onSelect: (locationId: string | null) => void;
  onClearSelectionError: () => void;
}

type LocationListState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'empty' }
  | { status: 'ready'; locations: MonitoringLocationDto[] };

export function InspectionLocationPicker({
  plantCode,
  requestedLocationId,
  selectedLocationId,
  refreshKey,
  selectionError,
  onSelect,
  onClearSelectionError,
}: InspectionLocationPickerProps) {
  const [listState, setListState] = useState<LocationListState>({ status: 'loading' });
  const [retryKey, setRetryKey] = useState(0);
  const [createOpen, setCreateOpen] = useState(false);
  const [createdMessage, setCreatedMessage] = useState(false);
  const [fromMapMessage, setFromMapMessage] = useState(false);
  const requestedRef = useRef(requestedLocationId);
  const requestedAppliedRef = useRef(false);
  const selectedIdRef = useRef(selectedLocationId);
  const createLocationTriggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    selectedIdRef.current = selectedLocationId;
  }, [selectedLocationId]);

  useEffect(() => {
    requestedRef.current = requestedLocationId;
  }, [requestedLocationId]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setListState({ status: 'loading' });

    listLocations(controller.signal)
      .then((locations) => {
        if (!active) return;
        const matching = locations.filter((location) => location.plant === plantCode);
        setListState(matching.length > 0 ? { status: 'ready', locations: matching } : { status: 'empty' });
        const requested = requestedRef.current;
        const requestedMatches =
          requested !== null && matching.some((location) => location.id === requested);
        if (requestedMatches && !requestedAppliedRef.current) {
          requestedAppliedRef.current = true;
          onSelect(requested);
          setFromMapMessage(true);
          return;
        }
        if (selectedIdRef.current && !matching.some((location) => location.id === selectedIdRef.current)) {
          onSelect(null);
        }
      })
      .catch(() => {
        if (!active || controller.signal.aborted) return;
        setListState({ status: 'error' });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [plantCode, refreshKey, retryKey, onSelect]);

  const locationOptions: SelectOption[] = [
    { value: '', label: copy.periksa.locationPicker.noLocation },
    ...(listState.status === 'ready'
      ? listState.locations.map((location) => ({
          value: location.id,
          label: fillCopy(copy.periksa.locationPicker.option, {
            name: location.name,
            plant: location.plant_display_name,
          }),
        }))
      : []),
  ];

  function handleCreated(location: MonitoringLocationDto) {
    setListState((current) => {
      const currentLocations = current.status === 'ready' ? current.locations : [];
      return {
        status: 'ready',
        locations: [location, ...currentLocations.filter((item) => item.id !== location.id)],
      };
    });
    onSelect(location.id);
    onClearSelectionError();
    setCreatedMessage(true);
    setFromMapMessage(false);
    setCreateOpen(false);
  }

  return (
    <section className="space-y-2 rounded-item border border-line bg-brand-50/70 p-3" aria-labelledby="inspection-location-label">
      <label id="inspection-location-label" className="block text-sm font-semibold text-ink">
        {copy.periksa.locationPicker.label}
      </label>

      {listState.status === 'loading' ? (
        <div className="glass-2 flex min-h-touch items-center rounded-item px-3 text-sm text-ink-muted" aria-busy="true">
          {copy.periksa.locationPicker.loading}
        </div>
      ) : listState.status === 'error' ? (
        <div className="space-y-2" role="alert">
          <p className="text-sm text-status-danger-ink">{copy.periksa.locationPicker.error}</p>
          <button
            ref={createLocationTriggerRef}
            type="button"
            onClick={() => setRetryKey((value) => value + 1)}
            className="btn-secondary min-h-touch px-3 text-sm"
          >
            {copy.periksa.locationPicker.retry}
          </button>
        </div>
      ) : (
        <Select
          ariaLabelledBy="inspection-location-label"
          options={locationOptions}
          value={selectedLocationId ?? ''}
          onChange={(next) => {
            onSelect(next || null);
            onClearSelectionError();
            setCreatedMessage(false);
            setFromMapMessage(false);
          }}
        />
      )}

      {listState.status === 'empty' ? (
        <p className="text-sm text-ink-muted" role="status">{copy.periksa.locationPicker.empty}</p>
      ) : null}
      <p className="text-xs leading-5 text-ink-muted">{copy.periksa.locationPicker.optionalHint}</p>
      {selectionError ? (
        <p className="rounded-item border border-status-danger-line bg-status-danger-soft px-3 py-2 text-sm text-status-danger-ink" role="alert">
          {selectionError}
        </p>
      ) : null}
      {fromMapMessage ? (
        <p className="text-sm font-medium text-status-healthy-ink" role="status">
          {copy.periksa.locationPicker.fromMap}
        </p>
      ) : null}
      {createdMessage ? (
        <p className="text-sm font-medium text-status-healthy-ink" role="status">
          {copy.periksa.locationPicker.created}
        </p>
      ) : null}

      <button
        type="button"
        onClick={() => setCreateOpen(true)}
        className="flex min-h-touch w-full items-center justify-center gap-2 whitespace-nowrap rounded-item px-4 py-2 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-100 active:bg-brand-100 motion-reduce:transition-none"
      >
        <Plus className="h-5 w-5 shrink-0" aria-hidden="true" />
        {copy.periksa.locationPicker.createForInspection}
      </button>

      <CreateLocationDialog
        open={createOpen}
        requiredPlantCode={plantCode}
        returnFocusRef={createLocationTriggerRef}
        onClose={() => setCreateOpen(false)}
        onCreated={handleCreated}
      />
    </section>
  );
}
