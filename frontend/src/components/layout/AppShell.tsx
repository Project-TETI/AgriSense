'use client';

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { SidebarNav } from '@/components/layout/SidebarNav';
import { MobileTopBar } from '@/components/layout/MobileTopBar';
import { MobileDrawer } from '@/components/layout/MobileDrawer';
import { readSidebarState, writeSidebarState } from '@/lib/sidebar-state';
import { useAuth } from '@/components/auth/AuthProvider';

interface AppShellProps {
  activeId: string;
  children: ReactNode;
}

export function AppShell({ activeId, children }: AppShellProps) {
  const [isOpen, setIsOpen] = useState(true);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const drawerId = useId();
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  const { user } = useAuth();

  useEffect(() => {
    setIsOpen(readSidebarState());
  }, []);

  useEffect(() => {
    setIsDrawerOpen(false);
  }, [pathname]);

  const setOpen = useCallback((next: boolean) => {
    setIsOpen(next);
    writeSidebarState(next);
  }, []);

  const closeDrawer = useCallback(() => {
    setIsDrawerOpen(false);
    menuButtonRef.current?.focus();
  }, []);

  return (
    <>
      <MobileTopBar
        ref={menuButtonRef}
        drawerId={drawerId}
        isDrawerOpen={isDrawerOpen}
        onOpen={() => setIsDrawerOpen(true)}
      />

      <div className="flex min-h-screen lg:gap-6 lg:pl-6 xl:gap-8 xl:pl-8 2xl:gap-10 2xl:pl-10">
        <SidebarNav activeId={activeId} isOpen={isOpen} onToggle={() => setOpen(!isOpen)} />

        <button
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          onClick={() => setOpen(false)}
          className="app-sidebar-backdrop fixed inset-0 z-40 bg-brand-900/30"
        />

        <div className="min-w-0 flex-1 px-4 lg:px-0 lg:pr-6 xl:pr-8 2xl:pr-10">{children}</div>
      </div>

      <MobileDrawer
        id={drawerId}
        open={isDrawerOpen}
        activeId={activeId}
        userName={user?.name ?? ''}
        onClose={closeDrawer}
      />
    </>
  );
}
