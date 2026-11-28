import { AppShell } from "@/components/layout/AppShell";
import { ConnectionBanner } from "@/components/periksa/ConnectionBanner";
import { PeriksaFlow } from "@/components/periksa/PeriksaFlow";
import { getCurrentUser } from "@/services/dashboard";

const ACTIVE_NAV_ID = "inspect";

export default async function PeriksaPage() {
  const user = await getCurrentUser();

  return (
    <>
      <ConnectionBanner />
      <AppShell activeId={ACTIVE_NAV_ID} userName={user.name}>
        <main
          id="konten-utama"
          className="w-full max-w-shell space-y-5 pb-8 pt-4 md:pb-6 lg:pt-5"
        >
          <PeriksaFlow userName={user.name} />
        </main>
      </AppShell>
    </>
  );
}
