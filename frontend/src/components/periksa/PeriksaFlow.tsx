'use client';

import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { DEFAULT_PLANT_CODE, PLANT_OPTIONS, upload } from '@/config/upload';
import { copy } from '@/lib/copy/id';
import { usePhotoPicker } from '@/hooks/usePhotoPicker';
import { submitInspection } from '@/services/inspection';
import { InspectionError, type InspectionErrorKind, type InspectionResult } from '@/types/inspection';
import { ProfileMenu } from '@/components/layout/ProfileMenu';
import { StepIndicator, type StepNumber } from '@/components/periksa/StepIndicator';
import { UploadDropzone } from '@/components/periksa/UploadDropzone';
import { CameraModal } from '@/components/periksa/CameraModal';
import { PhotoPreview } from '@/components/periksa/PhotoPreview';
import { PhotoTips } from '@/components/periksa/PhotoTips';
import { CheckingState } from '@/components/periksa/CheckingState';
import { ResultView } from '@/components/periksa/ResultView';
import { FailureDialog, isResendFailure } from '@/components/periksa/FailureDialog';

type Stage = 'pick' | 'checking' | 'result' | 'failed';

const STEP_OF: Record<Stage, StepNumber> = { pick: 1, checking: 2, result: 3, failed: 1 };
const INLINE_KINDS: InspectionErrorKind[] = ['size', 'format'];

export function PeriksaFlow() {
  const { file, previewUrl, error, select, clear } = usePhotoPicker();
  const [stage, setStage] = useState<Stage>('pick');
  const [result, setResult] = useState<InspectionResult | null>(null);
  const [failure, setFailure] = useState<InspectionErrorKind | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [selectedPlant, setSelectedPlant] = useState<string>(DEFAULT_PLANT_CODE);
  const pickRef = useRef<HTMLInputElement>(null);
  const captureRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const submitInFlightRef = useRef(false);
  const mountedRef = useRef(true);

  const isResult = stage === 'result' && result !== null;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      abortRef.current?.abort();
    };
  }, []);

  function onInputChange(event: ChangeEvent<HTMLInputElement>) {
    select(event.target.files?.[0] ?? null);
    event.target.value = '';
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    select(event.dataTransfer.files?.[0] ?? null);
  }

  function resetToPick() {
    setFailure(null);
    setResult(null);
    setStage('pick');
    clear();
  }

  async function submit(target: File) {
    if (submitInFlightRef.current) return;

    const controller = new AbortController();
    submitInFlightRef.current = true;
    abortRef.current = controller;
    setFailure(null);
    setStage('checking');
    try {
      const submitted = await submitInspection(target, controller.signal, selectedPlant);
      if (!mountedRef.current) return;
      if (controller.signal.aborted) {
        setStage('pick');
        return;
      }
      setResult(submitted);
      setStage('result');
    } catch (cause) {
      if (!mountedRef.current) return;
      if (controller.signal.aborted) {
        setStage('pick');
        return;
      }
      const kind = cause instanceof InspectionError ? cause.kind : 'service';
      if (INLINE_KINDS.includes(kind)) {
        clear();
        setStage('pick');
        return;
      }
      setFailure(kind);
      setStage('failed');
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      submitInFlightRef.current = false;
    }
  }

  function onFailureAction() {
    if (failure && isResendFailure(failure) && file) {
      void submit(file);
      return;
    }
    resetToPick();
  }

  return (
    <>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-bold tracking-tight text-ink">
            {isResult ? copy.periksa.result.title : copy.periksa.title}
          </h1>
          <p className="mt-1 text-base text-ink-muted">
            {isResult ? copy.periksa.result.subtitle : copy.periksa.subtitle}
          </p>
          <CameraModal
        open={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCapture={(capturedFile) => select(capturedFile)}
      />
    </div>
        <span className="hidden lg:block">
          <ProfileMenu />
        </span>
      </header>

      <StepIndicator current={STEP_OF[stage]} />

      {isResult && result && previewUrl && file ? (
        <ResultView
          result={result}
          previewUrl={previewUrl}
          fileName={file.name}
          fileSize={file.size}
          onRetry={resetToPick}
        />
      ) : stage === 'checking' && previewUrl && file ? (
        <CheckingState
          previewUrl={previewUrl}
          fileName={file.name}
          fileSize={file.size}
          onCancel={() => abortRef.current?.abort()}
        />
      ) : (
        <div className="grid grid-cols-1 items-stretch gap-5 xl:grid-cols-12">
          <div
            className="glass-1 flex min-h-panel flex-col gap-4 rounded-card p-4 md:p-5 xl:col-span-7"
            onDragOver={(event) => {
              event.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={onDrop}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
              <span className="text-sm font-semibold text-ink">Jenis Tanaman</span>
              <div role="radiogroup" aria-label="Pilih jenis tanaman" className="flex flex-wrap gap-2">
                {PLANT_OPTIONS.map((plant) => {
                  const selected = selectedPlant === plant.code;
                  return (
                    <button
                      key={plant.code}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      disabled={!plant.available}
                      onClick={() => setSelectedPlant(plant.code)}
                      className={`h-9 rounded-pill px-4 text-sm font-semibold transition-colors ${
                        !plant.available
                          ? 'cursor-not-allowed border border-line bg-brand-50/50 text-ink-muted opacity-60'
                          : selected
                            ? 'bg-brand-700 text-white shadow-sm'
                            : 'border border-line bg-white text-ink hover:bg-brand-50'
                      }`}
                    >
                      {plant.label}
                      {!plant.available ? ' (Segera)' : ''}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex-1">
              {file && previewUrl ? (
                <PhotoPreview
                  previewUrl={previewUrl}
                  fileName={file.name}
                  fileSize={file.size}
                  onContinue={() => void submit(file)}
                  onChange={clear}
                />
              ) : (
                <UploadDropzone
                  error={error}
                  isDragging={isDragging}
                  onPick={() => pickRef.current?.click()}
                  onCapture={() => setCameraOpen(true)}
                />
              )}
            </div>
            <CameraModal
        open={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCapture={(capturedFile) => select(capturedFile)}
      />
    </div>

          <div className="xl:col-span-5">
            <PhotoTips />
            <CameraModal
        open={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCapture={(capturedFile) => select(capturedFile)}
      />
    </div>
          <CameraModal
        open={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCapture={(capturedFile) => select(capturedFile)}
      />
    </div>
      )}

      {stage === 'failed' && failure ? (
        <FailureDialog kind={failure} previewUrl={previewUrl} onAction={onFailureAction} />
      ) : null}

      <input ref={pickRef} type="file" accept={upload.accept} onChange={onInputChange} className="hidden" />
      <input
        ref={captureRef}
        type="file"
        accept={upload.accept}
        capture="environment"
        onChange={onInputChange}
        className="hidden"
      />
    </>
  );
}
