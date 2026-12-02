import { useEffect } from 'react'
import { AppHeader } from '@/components/layout/AppHeader'
import { Panel } from '@/components/layout/Panel'
import { AnalyticsSection } from '@/features/analytics/components/AnalyticsSection'
import { DatasetStatusBar } from '@/features/dashboard/DatasetStatusBar'
import { DeliveryDetails } from '@/features/details/DeliveryDetails'
import { FiltersPanel } from '@/features/filters/components/FiltersPanel'
import { useKeyboardShortcuts } from '@/features/shortcuts/hooks/useKeyboardShortcuts'
import { useUrlStateSync } from '@/features/viewState/hooks/useUrlStateSync'
import { VisualizationPanel } from '@/features/visualization/components/VisualizationPanel'
import { useDatasetStore } from '@/store/datasetStore'

export default function DashboardPage() {
  const status = useDatasetStore((s) => s.status)
  const load = useDatasetStore((s) => s.load)
  // First: a shared link sets the view (and dataset size) before the data starts loading.
  useUrlStateSync()
  useKeyboardShortcuts()

  useEffect(() => {
    if (status === 'idle') void load()
  }, [status, load])

  return (
    <div className="flex min-h-full flex-col">
      <AppHeader />
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        <title>Dashboard · VizSpace</title>
        <h1 className="sr-only">Logistics dashboard</h1>
        <div className="dashboard-grid">
          <Panel title="Filters" area="filters">
            <FiltersPanel />
          </Panel>
          <Panel area="viz" className="bg-[#0d1117]">
            <VisualizationPanel />
          </Panel>
          <Panel title="Details" area="details">
            <DeliveryDetails />
          </Panel>
          <Panel area="stats">
            <DatasetStatusBar />
          </Panel>
        </div>
        <AnalyticsSection />
      </main>
    </div>
  )
}
