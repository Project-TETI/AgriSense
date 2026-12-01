import { AppShell } from '@/components/layout/AppShell';
import { ProfileMenu } from '@/components/layout/ProfileMenu';
import { OfflineBanner } from '@/components/layout/OfflineBanner';
import { DiseaseDetailView } from '@/components/penyakit/DiseaseDetailView';
import { getCurrentUser } from '@/services/dashboard';
import { copy } from '@/lib/copy/id';

export const dynamic = 'force-dynamic';

const ACTIVE_NAV_ID = 'diseases';

interface PageProps {
  params: Promise<{ plant: string; class: string }>;
}

export default async function PenyakitDetailPage({ params }: PageProps) {
  const { plant, class: className } = await params;
  const user = await getCurrentUser();

  return (
    <AppShell activeId={ACTIVE_NAV_ID} userName={user.name}>
      <main id="konten-utama" className="w-full max-w-shell space-y-5 pb-8 pt-4 md:pb-6 lg:pt-5">
        <OfflineBanner />

        <header className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="sr-only">{copy.penyakit.title}</h1>
          </div>
          <span className="hidden lg:block">
            <ProfileMenu userName={user.name} />
          </span>
        </header>

        <DiseaseDetailView plant={decodeURIComponent(plant)} className={decodeURIComponent(className)} />
      </main>
    </AppShell>
  );
}
