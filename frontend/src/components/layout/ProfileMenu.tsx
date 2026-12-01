'use client';

import { useCallback, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronDown, LogOut, UserRound } from 'lucide-react';
import { copy } from '@/lib/copy/id';
import { accountNav } from '@/config/nav';
import { useOnClickOutside } from '@/hooks/useOnClickOutside';
import { useLogout } from '@/hooks/useLogout';
import { useAuth } from '@/components/auth/AuthProvider';

interface ProfileMenuProps {
  userName?: string;
}

const ITEM_CLASS =
  'flex min-h-touch w-full items-center gap-3 rounded-item px-3 text-sm font-semibold transition-colors';

export function ProfileMenu({ userName }: ProfileMenuProps) {
  const { user } = useAuth();
  const displayName = user?.name ?? userName ?? '';
  const [isOpen, setIsOpen] = useState(false);
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const close = useCallback((returnFocus = false) => {
    setIsOpen(false);
    if (returnFocus) triggerRef.current?.focus();
  }, []);

  const closeMenu = useCallback(() => close(), [close]);
  const { logout, pending: isLoggingOut, error: hasError } = useLogout(closeMenu);

  useOnClickOutside(rootRef, () => close(), isOpen);

  function moveFocus(step: number) {
    const items = rootRef.current?.querySelectorAll<HTMLElement>('[data-menu-item]');
    if (!items || items.length === 0) return;
    const current = Array.from(items).indexOf(document.activeElement as HTMLElement);
    const next = (current + step + items.length) % items.length;
    items[current === -1 && step < 0 ? items.length - 1 : next]?.focus();
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.preventDefault();
      close(true);
      return;
    }
    if (!isOpen) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      moveFocus(event.key === 'ArrowDown' ? 1 : -1);
    }
  }

  return (
    <div ref={rootRef} className="relative" onKeyDown={onKeyDown}>
      <button
        ref={triggerRef}
        type="button"
        aria-label={copy.actions.profileMenu}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={menuId}
        onClick={() => setIsOpen((open) => !open)}
        className="glass-2 flex min-h-touch items-center gap-2 rounded-pill px-3 text-sm font-semibold text-ink transition-colors"
      >
        <UserRound className="h-5 w-5 shrink-0" aria-hidden="true" />
        <span className="hidden sm:inline">{displayName}</span>
        <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
      </button>

      {isOpen ? (
        <div id={menuId} role="menu" className="glass-2 absolute right-0 z-40 mt-2 w-56 rounded-card p-1">
          {accountNav.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.id}
                href={item.href}
                role="menuitem"
                data-menu-item
                onClick={() => close()}
                className={`${ITEM_CLASS} text-ink hover:bg-brand-50`}
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}

          <div className="my-1 border-t border-line" />

          <button
            type="button"
            role="menuitem"
            data-menu-item
            disabled={isLoggingOut}
            onClick={logout}
            className={`${ITEM_CLASS} text-status-danger-ink hover:bg-status-danger-soft disabled:opacity-70`}
          >
            <LogOut className="h-5 w-5 shrink-0" aria-hidden="true" />
            {isLoggingOut ? copy.actions.loggingOut : copy.actions.logout}
          </button>

          {hasError ? (
            <p role="alert" className="px-3 pb-2 pt-1 text-xs text-status-danger-ink">
              {copy.states.logoutError}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
