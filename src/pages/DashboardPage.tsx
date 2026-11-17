import { useEffect } from 'react'
import { AppHeader } from '@/components/layout/AppHeader'
import { Panel } from '@/components/layout/Panel'
import { DatasetStatusBar } from '@/features/dashboard/DatasetStatusBar'
import { VisualizationPanel } from '@/features/visualization/components/VisualizationPanel'
import { useDatasetStore } from '@/store/datasetStore'

function Placeholder({ children }: { children: string }) {
  return <p className="p-4 text-sm text-muted-foreground">{children}</p>
}

export default function DashboardPage() {
  const status = useDatasetStore((s) => s.status)
  const load = useDatasetStore((s) => s.load)

  useEffect(() => {
    if (status === 'idle') void load()
  }, [status, load])

  return (
    <div className="flex min-h-full flex-col">
      <AppHeader />
      <main className="dashboard-grid flex-1">
        <h1 className="sr-only">Logistics dashboard</h1>
        <Panel title="Filters" area="filters">
          <Placeholder>Filters will appear here.</Placeholder>
        </Panel>
        <Panel area="viz" className="bg-[#0d1117]">
          <VisualizationPanel />
        </Panel>
        <Panel title="Details" area="details">
          <Placeholder>Select a delivery in the 3D view to see its details.</Placeholder>
        </Panel>
        <Panel area="stats">
          <DatasetStatusBar />
        </Panel>
      </main>
    </div>
  )
}
