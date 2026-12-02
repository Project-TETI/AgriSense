import { AppShell } from '@/components/layout/AppShell';
import { MonitoringView } from '@/components/monitoring/MonitoringView';

const ACTIVE_NAV_ID = 'monitoring';

export default function MonitoringPage() {
  return (
    <AppShell activeId={ACTIVE_NAV_ID}>
      <MonitoringView />
    </AppShell>
  );
}
