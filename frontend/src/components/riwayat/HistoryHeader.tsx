import type { ReactNode } from 'react';
import { ProfileMenu } from '@/components/layout/ProfileMenu';
import { PageTitle } from '@/components/ui/PageTitle';
import { copy } from '@/lib/copy/id';

interface HistoryHeaderProps {
  /** Navigasi kembali satu tingkat; halaman daftar ke Beranda, halaman detail ke Riwayat. */
  backNav: ReactNode;
}

export function HistoryHeader({ backNav }: HistoryHeaderProps) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        {backNav}
        <PageTitle>{copy.riwayat.title}</PageTitle>
        <p className="mt-1 text-base text-ink-muted">{copy.riwayat.subtitle}</p>
      </div>
      <span className="hidden lg:block">
        <ProfileMenu />
      </span>
    </header>
  );
}
