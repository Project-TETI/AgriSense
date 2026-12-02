'use client';

import { useEffect, useId, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { AlertTriangle, CircleHelp, WifiOff, ServerOff, Info, RotateCcw, X, type LucideIcon } from 'lucide-react';
import { copy } from '@/lib/copy/id';
import { routes } from '@/config/routes';
import { SamplePhotos } from '@/components/periksa/SamplePhotos';
import type { InspectionErrorKind } from '@/types/inspection';

interface FailureDialogProps {
  kind: InspectionErrorKind;
  previewUrl: string | null;
  /** Dipanggil tombol utama: kembali memilih foto atau kirim ulang berkas yang sama. */
  onAction: () => void;
  /** Menutup dialog tanpa mengubah foto, tanaman, atau lokasi yang sudah dipilih. */
  onClose: () => void;
}

interface FailureStyle {
  icon: LucideIcon;
  ring: string;
  iconColor: string;
  title: string;
  body: string;
}

const NO_THUMBNAIL: InspectionErrorKind[] = ['not_leaf', 'unauthorized'];
/** Galat layanan: tampilan dan tombol kirim ulang sama seperti 'service'. */
const SERVICE_KINDS: InspectionErrorKind[] = ['service', 'ml_unavailable', 'ml_invalid_response'];
const RESEND: InspectionErrorKind[] = ['network', ...SERVICE_KINDS];
const CAUTION_RING = 'border-status-caution-line bg-status-caution-soft';
const CAUTION_ICON = 'text-ink';

function styleFor(kind: InspectionErrorKind): FailureStyle {
  const texts = copy.periksa.failures;
  const caution = { ring: CAUTION_RING, iconColor: CAUTION_ICON };
  if (kind === 'blurry') return { icon: AlertTriangle, ...caution, title: texts.blurry.title, body: texts.blurry.body };
  if (kind === 'not_leaf') return { icon: CircleHelp, ...caution, title: texts.notLeaf.title, body: texts.notLeaf.body };
  if (kind === 'network') return { icon: WifiOff, ...caution, title: texts.network.title, body: texts.network.body };
  if (kind === 'unauthorized') {
    return { icon: CircleHelp, ...caution, title: texts.unauthorized.title, body: texts.unauthorized.body };
  }
  if (kind === 'invalid_plant') {
    return { icon: CircleHelp, ...caution, title: texts.invalidPlant.title, body: texts.invalidPlant.body };
  }
  if (kind === 'invalid_coordinates') {
    return { icon: CircleHelp, ...caution, title: texts.invalidCoordinates.title, body: texts.invalidCoordinates.body };
  }
  const serviceText =
    kind === 'ml_unavailable'
      ? texts.mlUnavailable
      : kind === 'ml_invalid_response'
        ? texts.mlInvalidResponse
        : texts.service;
  return {
    icon: ServerOff,
    ring: 'border-status-danger-line bg-status-danger-soft',
    iconColor: 'text-status-danger',
    title: serviceText.title,
    body: serviceText.body,
  };
}

export function FailureDialog({ kind, previewUrl, onAction, onClose }: FailureDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const actionRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const bodyId = useId();

  const style = styleFor(kind);
  const Icon = style.icon;
  const isService = SERVICE_KINDS.includes(kind);
  const showThumbnail = previewUrl !== null && !NO_THUMBNAIL.includes(kind);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    actionRef.current?.focus();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={bodyId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
      className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-card bg-transparent p-0 shadow-2 backdrop:bg-ink/40 backdrop:backdrop-blur-sm"
    >
      <div className="relative flex flex-col items-center gap-4 rounded-card bg-white p-5 text-center sm:gap-5 sm:p-6">
        <button
          type="button"
          onClick={onClose}
          aria-label={copy.periksa.failures.close}
          className="glass-2 absolute right-3 top-3 flex h-11 w-11 shrink-0 items-center justify-center rounded-pill text-ink"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        <span className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-pill border ${style.ring}`}>
          <Icon className={`h-7 w-7 ${style.iconColor}`} aria-hidden="true" />
        </span>

        {showThumbnail ? (
          <Image
            src={previewUrl}
            alt={copy.periksa.failures.photoAlt}
            width={96}
            height={96}
            unoptimized
            className="h-24 w-24 rounded-card border border-line object-cover"
          />
        ) : null}

        <div className="flex flex-col gap-2">
          <h2 id={titleId} className={`text-balance font-bold text-ink ${isService ? 'text-lg' : 'text-heading'}`}>
            {style.title}
          </h2>
          <p id={bodyId} className={`text-balance text-ink-muted ${isService ? 'text-sm' : 'text-base'}`}>
            {style.body}
          </p>
        </div>

        {kind === 'blurry' ? (
          <p className="flex w-full items-center justify-center gap-2 rounded-card border border-line bg-brand-50 px-4 py-2.5 text-sm text-ink-muted">
            <Info className="h-5 w-5 shrink-0 text-brand-700" aria-hidden="true" />
            {copy.periksa.failures.blurry.note}
          </p>
        ) : null}

        {kind === 'not_leaf' ? (
          <div className="w-full">
            <SamplePhotos />
          </div>
        ) : null}

        {kind === 'unauthorized' ? (
          <Link href={routes.login} className="btn-primary h-control w-full px-6 text-base">
            {copy.periksa.failures.unauthorized.action}
          </Link>
        ) : (
          <button
            ref={actionRef}
            type="button"
            onClick={onAction}
            className="btn-primary h-control w-full px-6 text-base"
          >
            <RotateCcw className="h-5 w-5 shrink-0" aria-hidden="true" />
            {copy.periksa.failures.retry}
          </button>
        )}
      </div>
    </dialog>
  );
}

export function isResendFailure(kind: InspectionErrorKind): boolean {
  return RESEND.includes(kind);
}
