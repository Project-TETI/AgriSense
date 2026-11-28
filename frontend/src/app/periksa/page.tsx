import { AppShell } from '@/components/layout/AppShell';
import { ProfileMenu } from '@/components/layout/ProfileMenu';
import { PeriksaFlow } from '@/components/periksa/PeriksaFlow';
import { copy } from '@/lib/copy/id';
import { getCurrentUser } from '@/services/dashboard';

const ACTIVE_NAV_ID = 'inspect';

export default async function PeriksaPage() {
  const user = await getCurrentUser();

  return (
    <AppShell activeId={ACTIVE_NAV_ID}>
      <main id="konten-utama" className="w-full max-w-shell space-y-5 pb-24 pt-4 md:pb-6 lg:pt-5">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl font-bold tracking-tight text-ink">{copy.periksa.title}</h1>
            <p className="mt-1 text-base text-ink-muted">{copy.periksa.subtitle}</p>
          </div>
          <ProfileMenu userName={user.name} />
        </header>

        <PeriksaFlow />
      </main>
    </AppShell>
  );
}
