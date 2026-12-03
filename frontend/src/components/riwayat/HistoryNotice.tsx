'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { Camera, LogIn, SearchX, ServerOff, type LucideIcon } from 'lucide-react';
import { routes } from '@/config/routes';
import { copy } from '@/lib/copy/id';

type NoticeTone = 'brand' | 'danger';

interface NoticeShellProps {
  icon: LucideIcon;
  tone: NoticeTone;
  title: string;
  body?: string;
  /** Lebar sedang untuk layar kosong, lebih kecil untuk pesan lain. */
  wide?: boolean;
  children: ReactNode;
}

const ICON_TONE: Record<NoticeTone, string> = {
  brand: 'bg-brand-100 text-brand-700',
  danger: 'bg-status-danger-soft text-status-danger-ink',
};

function NoticeShell({ icon: Icon, tone, title, body, wide = false, children }: NoticeShellProps) {
  return (
    <div className="flex min-h-panel items-center justify-center">
      <section
        className={`glass-1 flex w-full flex-col items-center gap-4 rounded-card px-5 py-8 text-center md:px-8 md:py-10 ${
          wide ? 'max-w-xl' : 'max-w-md'
        }`}
      >
        <span className={`flex h-20 w-20 items-center justify-center rounded-pill ${ICON_TONE[tone]}`}>
          <Icon className="h-9 w-9" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-heading font-bold text-ink">{title}</h2>
          {body ? <p className="mt-2 text-base text-ink-muted">{body}</p> : null}
        </div>
        {children}
      </section>
    </div>
  );
}

/** Belum pernah memeriksa daun sama sekali. */
export function HistoryEmpty() {
  return (
    <NoticeShell icon={Camera} tone="brand" title={copy.riwayat.empty.title} body={copy.riwayat.empty.body} wide>
      <Link href={routes.periksa} className="btn-primary h-control w-full px-6 text-base sm:w-auto">
        <Camera className="h-5 w-5 shrink-0" aria-hidden="true" />
        {copy.riwayat.empty.action}
      </Link>
    </NoticeShell>
  );
}

interface HistoryNoResultsProps {
  onReset: () => void;
}

/** Ada riwayat, tetapi saringan yang aktif tidak menghasilkan baris. */
export function HistoryNoResults({ onReset }: HistoryNoResultsProps) {
  return (
    <NoticeShell icon={Camera} tone="brand" title={copy.riwayat.noResults.title}>
      <button type="button" onClick={onReset} className="btn-secondary h-control w-full px-6 text-base sm:w-auto">
        {copy.riwayat.noResults.action}
      </button>
    </NoticeShell>
  );
}

/** Id pemeriksaan tidak ada (404), termasuk tautan lama yang sudah tidak berlaku. */
export function HistoryNotFound() {
  return (
    <div role="alert">
      <NoticeShell
        icon={SearchX}
        tone="brand"
        title={copy.riwayat.notFound.title}
        body={copy.riwayat.notFound.body}
      >
        <Link href={routes.riwayat} className="btn-primary h-control w-full px-6 text-base sm:w-auto">
          {copy.riwayat.notFound.action}
        </Link>
      </NoticeShell>
    </div>
  );
}

/** Sesi berakhir atau belum masuk (401). */
export function HistoryUnauthorized() {
  return (
    <div role="alert">
      <NoticeShell
        icon={LogIn}
        tone="brand"
        title={copy.riwayat.unauthorized.title}
        body={copy.riwayat.unauthorized.body}
      >
        <Link href={routes.login} className="btn-primary h-control w-full px-6 text-base sm:w-auto">
          {copy.riwayat.unauthorized.action}
        </Link>
      </NoticeShell>
    </div>
  );
}

interface HistoryErrorProps {
  onRetry: () => void;
}

export function HistoryError({ onRetry }: HistoryErrorProps) {
  return (
    <div role="alert">
      <NoticeShell
        icon={ServerOff}
        tone="danger"
        title={copy.riwayat.error.title}
        body={copy.riwayat.error.body}
      >
        <button type="button" onClick={onRetry} className="btn-primary h-control w-full px-6 text-base sm:w-auto">
          {copy.riwayat.error.action}
        </button>
      </NoticeShell>
    </div>
  );
}
