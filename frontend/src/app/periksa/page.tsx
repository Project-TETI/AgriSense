import { AppShell } from "@/components/layout/AppShell";
import { ConnectionBanner } from "@/components/periksa/ConnectionBanner";
import { PeriksaFlow } from "@/components/periksa/PeriksaFlow";

const ACTIVE_NAV_ID = "inspect";

export default async function PeriksaPage() {
  return (
    <>
      <ConnectionBanner />
      <AppShell activeId={ACTIVE_NAV_ID}>
        <main
          id="konten-utama"
          className="w-full max-w-shell space-y-5 pb-8 pt-4 md:pb-6 lg:pt-5"
        >
          <PeriksaFlow />
        </main>
      </AppShell>
    </>
  );
}
