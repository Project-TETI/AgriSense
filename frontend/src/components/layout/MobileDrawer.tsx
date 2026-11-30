'use client';

import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { UserRound, X } from 'lucide-react';
import { copy } from '@/lib/copy/id';
import { NavList, AccountList } from '@/components/layout/NavMenu';

interface MobileDrawerProps {
  id: string;
  open: boolean;
  activeId: string;
  userName: string;
  onClose: () => void;
}

export function MobileDrawer({ id, open, activeId, userName, onClose }: MobileDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [isClosing, setIsClosing] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  function requestClose() {
    setIsClosing(true);
  }

  function onAnimationEnd() {
    if (!isClosing) return;
    setIsClosing(false);
    onClose();
  }

  function onBackdropClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === dialogRef.current) requestClose();
  }

  return (
    <dialog
      id={id}
      ref={dialogRef}
      aria-label={copy.nav.primary}
      onClick={onBackdropClick}
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
      onAnimationEnd={onAnimationEnd}
      className={`app-drawer ${isClosing ? 'is-closing' : ''} m-0 h-full max-h-none w-sidebar max-w-[calc(100%-3rem)] bg-transparent p-0 backdrop:bg-ink/40 backdrop:backdrop-blur-sm lg:hidden`}
    >
      <div className="glass-1 flex h-full flex-col gap-5 rounded-none border-y-0 border-l-0 p-4">
        <div className="flex items-start justify-between gap-3">
          <span className="flex min-w-0 items-center gap-3">
            <span className="glass-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-pill">
              <UserRound className="h-5 w-5 text-brand-700" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-base font-bold text-ink">{userName}</span>
              <span className="block truncate text-xs text-ink-muted">{copy.app.tagline}</span>
            </span>
          </span>

          <button
            type="button"
            onClick={requestClose}
            aria-label={copy.nav.close}
            className="glass-2 flex min-h-touch min-w-touch items-center justify-center rounded-pill text-ink"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <NavList
          activeId={activeId}
          className="min-h-0 flex-1 overflow-y-auto"
          onNavigate={requestClose}
        />
        <AccountList className="shrink-0 border-t border-line pt-3" onNavigate={requestClose} />
      </div>
    </dialog>
  );
}
