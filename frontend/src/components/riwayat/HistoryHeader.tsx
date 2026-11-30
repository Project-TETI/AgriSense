import { ProfileMenu } from '@/components/layout/ProfileMenu';
import { copy } from '@/lib/copy/id';

interface HistoryHeaderProps {
  userName?: string;
}

export function HistoryHeader({ userName }: HistoryHeaderProps) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-xl font-bold tracking-tight text-ink">{copy.riwayat.title}</h1>
        <p className="mt-1 text-base text-ink-muted">{copy.riwayat.subtitle}</p>
      </div>
      {userName ? (
        <span className="hidden lg:block">
          <ProfileMenu userName={userName} />
        </span>
      ) : null}
    </header>
  );
}
