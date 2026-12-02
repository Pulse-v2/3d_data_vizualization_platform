import { lazy, Suspense } from 'react'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useDatasetStore } from '@/store/datasetStore'
import { MetricCards } from './MetricCards'

// Recharts is the second-largest dependency after three.js; load it with the charts.
const ChartsSection = lazy(() => import('./ChartsSection'))

function ChartsFallback() {
  return (
    <div className="grid gap-3 md:grid-cols-2" aria-hidden="true">
      {Array.from({ length: 4 }, (_, i) => (
        <Skeleton key={i} className="h-[300px] rounded-xl" />
      ))}
    </div>
  )
}

/** Metric cards and 2D charts for the records that pass the current filters. */
export function AnalyticsSection() {
  const hasData = useDatasetStore((s) => s.dataset !== null)
  const failed = useDatasetStore((s) => s.status === 'error' && s.dataset === null)

  return (
    <section aria-labelledby="analytics-title" className="flex flex-col gap-3 px-3 pb-3">
      <h2
        id="analytics-title"
        className="px-1 pt-1 text-xs font-medium tracking-wide text-muted-foreground uppercase"
      >
        Analytics
      </h2>
      {hasData ? (
        <>
          <MetricCards />
          <ErrorBoundary
            fallback={({ reset }) => (
              <div
                role="alert"
                className="flex flex-col items-center gap-3 rounded-xl border bg-card p-6 text-center"
              >
                <p className="text-sm font-medium">The charts could not be displayed.</p>
                <Button size="sm" variant="outline" onClick={reset}>
                  Try again
                </Button>
              </div>
            )}
          >
            <Suspense fallback={<ChartsFallback />}>
              <ChartsSection />
            </Suspense>
          </ErrorBoundary>
        </>
      ) : failed ? (
        <p className="rounded-xl border bg-card p-6 text-center text-sm text-muted-foreground">
          Analytics appear once the dataset loads.
        </p>
      ) : (
        <ChartsFallback />
      )}
    </section>
  )
}
