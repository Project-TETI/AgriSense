import { copy } from '@/lib/copy/id';
import { features } from '@/config/features';
import { formatToday, greetingFor } from '@/lib/format';
import { ProfileMenu } from '@/components/layout/ProfileMenu';
import { WeatherPill } from '@/components/layout/WeatherPill';
import { NotificationBell } from '@/components/layout/NotificationBell';
import type { FieldCondition } from '@/types/inspection';

interface TopBarProps {
  userName: string;
  now: Date;
  condition: FieldCondition;
}

export function TopBar({ userName, now, condition }: TopBarProps) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        <h1 className="truncate text-lg font-bold tracking-tight text-ink">
          {greetingFor(now)}, {userName}
        </h1>
        <p className="mt-0.5 text-sm text-ink-muted">{formatToday(now)}</p>
      </div>
      <div className="flex items-center gap-2">
        {features.weatherCard ? (
          <span className="hidden md:inline-flex">
            <WeatherPill condition={condition} />
          </span>
        ) : null}
        {features.notifications ? <NotificationBell /> : null}
        <span className="hidden lg:block">
          <ProfileMenu userName={userName} />
        </span>
      </div>
    </header>
  );
}
