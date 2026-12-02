'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useId, useRef, useState, type RefObject } from 'react';
import { X } from 'lucide-react';
import { copy } from '@/lib/copy/id';
import { createLocation, getPlants } from '@/services/location-monitoring';
import type { MonitoringLocationDto, PlantDto } from '@/types/monitoring';

interface CreateLocationDialogProps {
  open: boolean;
  requiredPlantCode?: string;
  returnFocusRef?: RefObject<HTMLElement>;
  onClose: () => void;
  onCreated: (location: MonitoringLocationDto) => void;
}

type PlantState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'empty' }
  | { status: 'ready'; plants: PlantDto[] };

const LocationCoordinatePicker = dynamic(
  () => import('@/components/monitoring/LocationCoordinatePicker').then((module) => module.LocationCoordinatePicker),
  { ssr: false },
);

export function CreateLocationDialog({
  open,
  requiredPlantCode,
  returnFocusRef,
  onClose,
  onCreated,
}: CreateLocationDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const pointSectionRef = useRef<HTMLElement>(null);
  const submitInFlightRef = useRef(false);
  const requestRef = useRef<AbortController | null>(null);
  const titleId = useId();
  const plantLabelId = useId();
  const [plantsState, setPlantsState] = useState<PlantState>({ status: 'loading' });
  const [plantsRetry, setPlantsRetry] = useState(0);
  const [plantCode, setPlantCode] = useState('');
  const [name, setName] = useState('');
  const [point, setPoint] = useState<[number, number] | null>(null);
  const [saving, setSaving] = useState(false);
  const [nameError, setNameError] = useState(false);
  const [pointError, setPointError] = useState(false);
  const [saveError, setSaveError] = useState(false);

  /** Titik baru menghapus pesan galat yang sudah tampil. */
  const handlePointChange = useCallback((next: [number, number]) => {
    setPoint(next);
    setPointError(false);
    setSaveError(false);
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return;

    const activeElement = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousFocus = returnFocusRef?.current ?? activeElement;
    if (!dialog.open) dialog.showModal();
    nameRef.current?.focus();

    return () => {
      requestRef.current?.abort();
      if (dialog.open) dialog.close();
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, [open, returnFocusRef]);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    let active = true;
    setPlantsState({ status: 'loading' });
    setSaveError(false);

    getPlants(controller.signal)
      .then((plants) => {
        if (!active) return;
        const availablePlants = requiredPlantCode
          ? plants.filter((plant) => plant.name === requiredPlantCode)
          : plants;
        setPlantsState(
          availablePlants.length > 0
            ? { status: 'ready', plants: availablePlants }
            : { status: 'empty' },
        );
        setPlantCode((current) =>
          availablePlants.some((plant) => plant.name === current)
            ? current
            : (availablePlants[0]?.name ?? ''),
        );
      })
      .catch(() => {
        if (!active || controller.signal.aborted) return;
        setPlantsState({ status: 'error' });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [open, plantsRetry, requiredPlantCode]);

  async function saveLocation() {
    if (submitInFlightRef.current) return;
    const normalizedName = name.trim();
    if (!normalizedName || Array.from(normalizedName).length > 100) {
      setNameError(true);
      nameRef.current?.focus();
      return;
    }
    if (point === null) {
      setPointError(true);
      pointSectionRef.current?.scrollIntoView({ block: 'center' });
      return;
    }
    if (plantCode === '') return;

    submitInFlightRef.current = true;
    setSaving(true);
    setSaveError(false);
    const controller = new AbortController();
    requestRef.current = controller;
    try {
      const location = await createLocation(
        {
          name: normalizedName,
          plant: plantCode,
          latitude: point[0],
          longitude: point[1],
        },
        controller.signal,
      );
      onCreated(location);
      onClose();
    } catch {
      if (!controller.signal.aborted) setSaveError(true);
    } finally {
      if (requestRef.current === controller) requestRef.current = null;
      submitInFlightRef.current = false;
      setSaving(false);
    }
  }

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      role="dialog"
      aria-labelledby={titleId}
      aria-modal="true"
      onCancel={(event) => {
        event.preventDefault();
        if (!saving) onClose();
      }}
      className="dialog-sheet fixed inset-0 m-0 h-dvh max-h-dvh w-full max-w-none overflow-hidden rounded-none bg-white p-0 shadow-2 backdrop:bg-ink/40 backdrop:backdrop-blur-sm sm:inset-0 sm:m-auto sm:h-fit sm:max-h-[90dvh] sm:w-[calc(100%-2rem)] sm:max-w-2xl sm:rounded-card"
    >
      <div className="flex h-full max-h-dvh flex-col sm:max-h-[90dvh]">
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-line bg-white px-4 py-4 sm:px-6">
          <h2 id={titleId} className="text-lg font-bold text-ink sm:text-xl">
            {copy.monitoring.createLocationTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label={copy.monitoring.closeDialog}
            className="glass-2 flex h-control w-control shrink-0 items-center justify-center rounded-pill text-ink disabled:opacity-50"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>

        <div className="dialog-scroll min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-4 sm:p-6">
          <div>
            <label htmlFor={`${titleId}-name`} className="mb-1.5 block text-sm font-semibold text-ink">
              {copy.monitoring.locationNameLabel}
            </label>
            <input
              ref={nameRef}
              id={`${titleId}-name`}
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setNameError(false);
                setSaveError(false);
              }}
              maxLength={100}
              autoComplete="off"
              placeholder={copy.monitoring.locationNamePlaceholder}
              aria-invalid={nameError}
              className="glass-2 h-control w-full rounded-item px-4 text-base text-ink placeholder:text-ink-muted/70"
            />
            {nameError ? (
              <p className="mt-1 text-sm text-status-danger-ink" role="alert">
                {copy.monitoring.locationNameInvalid}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor={`${titleId}-plant`} id={plantLabelId} className="mb-1.5 block text-sm font-semibold text-ink">
              {copy.monitoring.locationPlantLabel}
            </label>
            {plantsState.status === 'loading' ? (
              <div className="glass-2 flex min-h-control items-center rounded-item px-4 text-sm text-ink-muted" aria-busy="true">
                {copy.monitoring.plantListLoading}
              </div>
            ) : plantsState.status === 'error' ? (
              <div className="rounded-item border border-status-danger-line bg-status-danger-soft p-3" role="alert">
                <p className="text-sm text-status-danger-ink">{copy.monitoring.plantListError}</p>
                <button
                  type="button"
                  onClick={() => setPlantsRetry((value) => value + 1)}
                  className="btn-secondary mt-2 min-h-control px-3 py-2 text-sm"
                >
                  {copy.monitoring.retryPlantList}
                </button>
              </div>
            ) : plantsState.status === 'empty' ? (
              <p className="rounded-item bg-brand-50 p-3 text-sm text-ink-muted" role="status">
                {requiredPlantCode ? copy.monitoring.noPlantForInspection : copy.monitoring.plantListEmpty}
              </p>
            ) : (
              <select
                id={`${titleId}-plant`}
                aria-labelledby={plantLabelId}
                value={plantCode}
                onChange={(event) => {
                  setPlantCode(event.target.value);
                  setSaveError(false);
                }}
                disabled={saving || Boolean(requiredPlantCode)}
                className="glass-2 h-control w-full rounded-item px-4 text-base text-ink disabled:opacity-75"
              >
                {plantsState.plants.map((plant) => (
                  <option key={plant.id} value={plant.name}>
                    {plant.display_name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <section
            ref={pointSectionRef}
            aria-label={copy.monitoring.coordinateMapLabel}
            className="space-y-2"
          >
            <h3 className="text-sm font-semibold text-ink">{copy.monitoring.locationPointLabel}</h3>
            <LocationCoordinatePicker point={point} onChange={handlePointChange} />
            {pointError ? (
              <p className="text-sm text-status-danger-ink" role="alert">{copy.monitoring.pointRequired}</p>
            ) : null}
          </section>

          {saveError ? (
            <p className="rounded-item border border-status-danger-line bg-status-danger-soft p-3 text-sm text-status-danger-ink" role="alert">
              {copy.monitoring.locationSaveError}
            </p>
          ) : null}
        </div>

        <footer className="dialog-footer-safe flex shrink-0 items-center gap-3 border-t border-line bg-white p-4 sm:justify-end sm:px-6">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="btn-secondary min-h-control flex-1 border-2 px-5 py-2 text-base disabled:opacity-60 sm:flex-none"
          >
            {copy.monitoring.cancelLocation}
          </button>
          <button
            type="button"
            onClick={() => void saveLocation()}
            disabled={saving || plantsState.status !== 'ready'}
            className="btn-primary min-h-control flex-[1.2] px-5 py-2 text-base disabled:cursor-wait disabled:opacity-75 sm:flex-none"
          >
            {saving ? copy.monitoring.savingLocation : copy.monitoring.saveLocation}
          </button>
        </footer>
      </div>
    </dialog>
  );
}
