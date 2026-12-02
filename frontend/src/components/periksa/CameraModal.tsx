'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, RefreshCw, X } from 'lucide-react';
import { fetchWithAuth } from '@/services/auth';
import { isMockMode } from '@/lib/mock-mode';

interface CameraModalProps {
  open: boolean;
  onClose: () => void;
  onCapture: (file: File) => void;
}

interface LiveDetection {
  detected: boolean;
  bbox?: [number, number, number, number];
  confidence?: number;
  frameW: number;
  frameH: number;
}

const DETECT_DELAY_MS = 600;
const DETECT_MAX_DIM = 320;

export function CameraModal({ open, onClose, onCapture }: CameraModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const inFlightRef = useRef(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [detection, setDetection] = useState<LiveDetection | null>(null);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setReady(false);
    setDetection(null);
  }, []);

  useEffect(() => {
    if (!open) {
      stopStream();
      setErrorMsg(null);
      return;
    }

    let cancelled = false;

    async function startCamera() {
      stopStream();
      setErrorMsg(null);

      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setErrorMsg('Browser tidak mendukung akses kamera langsung. Gunakan tombol Pilih Foto.');
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facingMode } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setReady(true);
        }
      } catch (err) {
        const name = err instanceof Error ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setErrorMsg('Izin kamera ditolak. Aktifkan izin kamera di browser atau gunakan Pilih Foto.');
        } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          setErrorMsg('Kamera tidak ditemukan pada perangkat ini. Gunakan tombol Pilih Foto.');
        } else {
          setErrorMsg('Gagal membuka kamera. Pastikan halaman diakses melalui HTTPS atau localhost.');
        }
      }
    }

    startCamera();
    return () => {
      cancelled = true;
      stopStream();
    };
  }, [open, facingMode, stopStream]);

  useEffect(() => {
    if (!open || !ready || isMockMode(false)) return;

    let active = true;
    let timerId: number | undefined;
    const controller = new AbortController();
    const probeCanvas = document.createElement('canvas');

    const scheduleNext = () => {
      if (active) {
        timerId = window.setTimeout(detectFrame, DETECT_DELAY_MS);
      }
    };

    const detectFrame = async () => {
      const video = videoRef.current;
      if (!active || inFlightRef.current || !video || !video.videoWidth || !video.videoHeight) {
        scheduleNext();
        return;
      }

      const scale = Math.min(1, DETECT_MAX_DIM / Math.max(video.videoWidth, video.videoHeight));
      const frameW = Math.max(1, Math.round(video.videoWidth * scale));
      const frameH = Math.max(1, Math.round(video.videoHeight * scale));
      probeCanvas.width = frameW;
      probeCanvas.height = frameH;

      const ctx = probeCanvas.getContext('2d');
      if (!ctx) {
        scheduleNext();
        return;
      }
      ctx.drawImage(video, 0, 0, frameW, frameH);

      inFlightRef.current = true;
      try {
        const blob = await new Promise<Blob | null>((resolve) =>
          probeCanvas.toBlob(resolve, 'image/jpeg', 0.6),
        );
        if (!blob || !active) return;

        const form = new FormData();
        form.append('image', blob, 'frame.jpg');
        const res = await fetchWithAuth('/api/v1/inspections/detect-leaf', {
          method: 'POST',
          body: form,
          signal: controller.signal,
        });
        if (!res.ok || !active) return;

        const data = (await res.json()) as {
          detected?: boolean;
          bbox?: number[];
          confidence?: number;
        };
        if (!active) return;

        const bbox =
          Array.isArray(data.bbox) && data.bbox.length === 4
            ? (data.bbox as [number, number, number, number])
            : undefined;
        setDetection({
          detected: data.detected === true,
          bbox,
          confidence: typeof data.confidence === 'number' ? data.confidence : undefined,
          frameW,
          frameH,
        });
      } catch {
        // Ignore transient network/abort errors during live viewfinder polling.
      } finally {
        inFlightRef.current = false;
        scheduleNext();
      }
    };

    detectFrame();

    return () => {
      active = false;
      if (timerId !== undefined) window.clearTimeout(timerId);
      controller.abort();
      inFlightRef.current = false;
    };
  }, [open, ready]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const handleSnap = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `leaf-capture-${Date.now()}.jpg`, { type: 'image/jpeg' });
        stopStream();
        onCapture(file);
        onClose();
      },
      'image/jpeg',
      0.92,
    );
  };

  if (!open) return null;

  const bboxStyle =
    detection?.detected && detection.bbox
      ? {
          left: `${(detection.bbox[0] / detection.frameW) * 100}%`,
          top: `${(detection.bbox[1] / detection.frameH) * 100}%`,
          width: `${((detection.bbox[2] - detection.bbox[0]) / detection.frameW) * 100}%`,
          height: `${((detection.bbox[3] - detection.bbox[1]) / detection.frameH) * 100}%`,
        }
      : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Kamera langsung"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-line bg-white shadow-2xl ring-1 ring-black/10">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <h2 className="text-base font-bold text-ink">Ambil Foto Daun</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup kamera"
            className="flex h-9 w-9 items-center justify-center rounded-pill text-ink-muted hover:bg-brand-50 hover:text-ink"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="relative flex min-h-[260px] w-full items-center justify-center bg-black">
          {errorMsg ? (
            <div className="flex h-full flex-col items-center justify-center p-6 text-center text-sm font-medium text-white">
              <p>{errorMsg}</p>
            </div>
          ) : (
            <div className="relative w-full">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="block h-auto max-h-[60vh] w-full"
              />
              {bboxStyle ? (
                <div
                  aria-label="Daun terdeteksi"
                  className="pointer-events-none absolute rounded-md border-2 border-white bg-white/10 shadow-[0_0_0_1px_rgba(0,0,0,0.35)] transition-all duration-150"
                  style={bboxStyle}
                >
                  {typeof detection?.confidence === 'number' ? (
                    <span className="inline-block rounded-br bg-white px-1.5 py-0.5 text-[11px] font-bold leading-none text-ink">
                      Daun {Math.round(detection.confidence * 100)}%
                    </span>
                  ) : null}
                </div>
              ) : null}
              {ready && !isMockMode(false) ? (
                <span
                  className={`pointer-events-none absolute left-3 top-3 rounded-pill px-2.5 py-1 text-xs font-semibold shadow ${
                    detection?.detected
                      ? 'bg-white text-ink'
                      : 'bg-black/65 text-white'
                  }`}
                >
                  {detection?.detected ? 'Daun terdeteksi' : 'Arahkan kamera ke daun'}
                </span>
              ) : null}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-3">
          <button
            type="button"
            onClick={() => setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))}
            className="btn-secondary h-control px-4 text-sm"
          >
            <RefreshCw className="h-4 w-4 shrink-0" aria-hidden="true" />
            Ganti Kamera
          </button>

          <button
            type="button"
            onClick={handleSnap}
            disabled={!ready || Boolean(errorMsg)}
            className="btn-primary h-control px-5 text-sm disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Camera className="h-4 w-4 shrink-0" aria-hidden="true" />
            Jepret Foto
          </button>
        </div>
      </div>
    </div>
  );
}
