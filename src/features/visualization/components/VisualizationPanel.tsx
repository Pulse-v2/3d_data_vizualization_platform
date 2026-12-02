import { lazy, Suspense, useState, type ReactNode } from 'react'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { Button } from '@/components/ui/button'
import { useDatasetStore } from '@/store/datasetStore'
import { useFilterResult, useFilterStore } from '@/store/filterStore'
import { useVisualizationStore } from '@/store/visualizationStore'
import { formatInteger } from '@/utils/format'
import { AXIS_COLORS, AXIS_KEYS } from '../lib/axes'
import { describeAxes, getLayout } from '../lib/layouts'
import { COLOR_MODE_LABELS } from '../lib/viewOptions'
import { isWebGLAvailable } from '../lib/webgl'
import { CameraToolbar } from './CameraToolbar'
import { LodIndicator } from './LodIndicator'
import { PointAppearanceControls } from './PointAppearanceControls'
import { ViewControls } from './ViewControls'

// three.js is the largest dependency; keep it out of the initial bundle.
const VisualizationCanvas = lazy(() => import('./VisualizationCanvas'))

function Message({
  title,
  role,
  children,
}: {
  title: string
  role?: 'status' | 'alert'
  children?: ReactNode
}) {
  return (
    <div
      role={role}
      className="flex h-full animate-in flex-col items-center justify-center gap-3 p-6 text-center duration-300 fade-in-0"
    >
      <p className="text-sm font-medium">{title}</p>
      {children}
    </div>
  )
}

const Spinner = ({ className }: { className?: string }) => (
  <span
    aria-hidden="true"
    className={`inline-block animate-spin rounded-full border-2 border-muted border-t-primary ${className ?? 'size-5'}`}
  />
)

export function VisualizationPanel() {
  const status = useDatasetStore((s) => s.status)
  const dataset = useDatasetStore((s) => s.dataset)
  const error = useDatasetStore((s) => s.error)
  const size = useDatasetStore((s) => s.size)
  const load = useDatasetStore((s) => s.load)
  const resetFilters = useFilterStore((s) => s.reset)
  const filter = useFilterResult()
  const mode = useVisualizationStore((s) => s.mode)
  const colorMode = useVisualizationStore((s) => s.colorMode)
  const [webgl] = useState(isWebGLAvailable)
  // Changing the key mounts a fresh canvas (and WebGL context) after a failure.
  const [canvasKey, setCanvasKey] = useState(0)
  const restartCanvas = () => setCanvasKey((k) => k + 1)

  if (status === 'error') {
    return (
      <Message title="Unable to load dataset." role="alert">
        {error && <p className="text-xs text-muted-foreground">{error}</p>}
        <Button size="sm" variant="outline" onClick={() => void load()}>
          Retry
        </Button>
      </Message>
    )
  }

  if (!dataset) {
    return (
      <Message title={`Generating ${formatInteger(size)} deliveries…`} role="status">
        <Spinner />
      </Message>
    )
  }

  const layout = getLayout(dataset.records, mode)
  const total = dataset.records.length
  const shown =
    filter.count === total
      ? `${formatInteger(total)} deliveries`
      : `${formatInteger(filter.count)} of ${formatInteger(total)} deliveries (filtered)`
  const summary = `${layout.description} of ${shown}: ${describeAxes(layout)}, coloured by ${COLOR_MODE_LABELS[colorMode].toLowerCase()}.`

  if (!webgl) {
    return (
      <Message title="WebGL is not available in this browser.">
        <p className="max-w-sm text-xs text-muted-foreground">{summary}</p>
      </Message>
    )
  }

  return (
    <div className="flex h-full w-full flex-col">
      <ViewControls />
      <div className="relative min-h-0 flex-1">
        <div role="img" aria-label={summary} className="h-full w-full">
          <ErrorBoundary
            fallback={({ reset }) => (
              <Message title="The 3D view stopped working." role="alert">
                <p className="max-w-sm text-xs text-muted-foreground">
                  Filters, search and analytics still work. {summary}
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    restartCanvas()
                    reset()
                  }}
                >
                  Restart 3D view
                </Button>
              </Message>
            )}
          >
            <Suspense
              fallback={
                <Message title="Preparing 3D view…" role="status">
                  <Spinner />
                </Message>
              }
            >
              <VisualizationCanvas
                key={canvasKey}
                records={dataset.records}
                filter={filter}
                onRestart={restartCanvas}
              />
            </Suspense>
          </ErrorBoundary>
        </div>
        <dl
          aria-label="Axes"
          className="pointer-events-none absolute top-3 right-3 hidden flex-col gap-1 rounded-md bg-background/70 px-2.5 py-2 text-xs ring-1 ring-border backdrop-blur-sm sm:flex"
        >
          {AXIS_KEYS.map((k) => (
            <div key={k} className="flex items-center gap-2">
              <dt className="font-medium uppercase" style={{ color: AXIS_COLORS[k] }}>
                {k}
              </dt>
              <dd className="text-muted-foreground">{layout.axes[k].label}</dd>
            </div>
          ))}
        </dl>
        <div className="absolute top-3 left-3 flex flex-col items-start gap-2">
          <PointAppearanceControls />
          <CameraToolbar />
        </div>
        <div className="absolute right-3 bottom-3">
          <LodIndicator />
        </div>
        {filter.count === 0 && total > 0 && (
          <div className="absolute inset-0 flex items-center justify-center p-6">
            <div
              role="status"
              className="flex animate-in flex-col items-center gap-3 rounded-lg bg-background/85 px-5 py-4 text-center ring-1 ring-border backdrop-blur-sm duration-200 fade-in-0 zoom-in-95"
            >
              <p className="text-sm font-medium">No deliveries match the selected filters.</p>
              <Button size="sm" variant="outline" onClick={resetFilters}>
                Clear filters
              </Button>
            </div>
          </div>
        )}
        {status === 'loading' && (
          <div
            role="status"
            className="absolute top-3 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-md bg-background/80 px-2 py-1 text-xs whitespace-nowrap text-muted-foreground ring-1 ring-border"
          >
            <Spinner className="size-3" />
            Generating {formatInteger(size)} deliveries…
          </div>
        )}
      </div>
    </div>
  )
}
