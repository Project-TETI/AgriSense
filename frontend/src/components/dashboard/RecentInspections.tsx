import { copy } from '@/lib/copy/id';
import { Panel } from '@/components/ui/Panel';
import { PanelLink } from '@/components/ui/PanelLink';
import { InspectionRow } from '@/components/dashboard/InspectionRow';
import { EmptyState } from '@/components/dashboard/EmptyState';
import type { Inspection } from '@/types/inspection';

interface RecentInspectionsProps {
  inspections: Inspection[];
}

export function RecentInspections({ inspections }: RecentInspectionsProps) {
  return (
    <Panel
      title={copy.history.heading}
      titleId="recent-inspections-title"
      action={<PanelLink href="/riwayat" label={copy.actions.seeAllHistory} />}
    >
      {inspections.length === 0 ? (
        <EmptyState />
      ) : (
        <ul className="flex flex-col gap-3">
          {inspections.map((inspection) => (
            <InspectionRow key={inspection.id} inspection={inspection} />
          ))}
        </ul>
      )}
    </Panel>
  );
}
