'use client';

import { AlertTriangle } from 'lucide-react';
import { copy } from '@/lib/copy/id';

interface ErrorStateProps {
  onRetry: () => void;
}

export function ErrorState({ onRetry }: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-card border border-status-danger-line bg-status-danger-soft p-4"
    >
      <p className="flex items-center gap-2 text-base font-bold text-status-danger-ink">
        <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
        {copy.states.errorTitle}
      </p>
      <p className="text-sm text-status-danger-ink">{copy.states.errorBody}</p>
      <button
        type="button"
        onClick={onRetry}
        className="btn-primary min-h-touch px-5 text-sm"
      >
        {copy.actions.retry}
      </button>
    </div>
  );
}
