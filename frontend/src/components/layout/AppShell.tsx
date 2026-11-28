'use client';

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { SidebarNav } from '@/components/layout/SidebarNav';
import { BottomNav } from '@/components/layout/BottomNav';
import { readSidebarState, writeSidebarState } from '@/lib/sidebar-state';

interface AppShellProps {
  activeId: string;
  children: ReactNode;
}

export function AppShell({ activeId, children }: AppShellProps) {
  const [isOpen, setIsOpen] = useState(true);

  useEffect(() => {
    setIsOpen(readSidebarState());
  }, []);

  const setOpen = useCallback((next: boolean) => {
    setIsOpen(next);
    writeSidebarState(next);
  }, []);

  return (
    <div className="flex min-h-screen md:gap-6 md:pl-6 xl:gap-8 xl:pl-8">
      <SidebarNav activeId={activeId} isOpen={isOpen} onToggle={() => setOpen(!isOpen)} />

      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        onClick={() => setOpen(false)}
        className="app-sidebar-backdrop fixed inset-0 z-40 bg-brand-900/30"
      />

      <div className="min-w-0 flex-1 px-4 md:px-0 md:pr-6 xl:pr-8">{children}</div>

      <BottomNav activeId={activeId} />
    </div>
  );
}
