'use client';

import { AlertTriangle, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { copy } from '@/lib/copy/id';

interface ErrorStateCopy {
  title?: string;
  body?: string;
}

type ErrorStateProps = ErrorStateCopy & (
  | { variant?: 'error'; onRetry: () => void; action?: never; icon?: never }
  | { variant: 'info'; onRetry?: never; action: { href: string; label: string }; icon: LucideIcon }
);

export function ErrorState(props: ErrorStateProps) {
  const title = props.title ?? copy.states.errorTitle;
  const body = props.body ?? copy.states.errorBody;
  const isInfo = props.variant === 'info';
  const Icon = isInfo ? props.icon : AlertTriangle;

  return (
    <div
      role={isInfo ? 'status' : 'alert'}
      className={`flex flex-col items-start gap-3 rounded-card border p-4 ${
        isInfo ? 'border-[#D7E8E0] bg-[#F1F8F5]' : 'border-status-danger-line bg-status-danger-soft'
      }`}
    >
      <p
        className={`flex items-center gap-2 text-base font-bold ${
          isInfo ? 'text-[#174B3E]' : 'text-status-danger-ink'
        }`}
      >
        <Icon
          className={`h-5 w-5 shrink-0 ${isInfo ? 'text-[#174B3E]' : ''}`}
          aria-hidden="true"
        />
        {title}
      </p>
      <p className={`text-sm ${isInfo ? 'text-[#526B63]' : 'text-status-danger-ink'}`}>{body}</p>
      {isInfo ? (
        <Link href={props.action.href} className="btn-primary min-h-touch px-5 text-sm">
          {props.action.label}
        </Link>
      ) : (
        <button
          type="button"
          onClick={props.onRetry}
          className="btn-primary min-h-touch px-5 text-sm"
        >
          {copy.actions.retry}
        </button>
      )}
    </div>
  );
}
