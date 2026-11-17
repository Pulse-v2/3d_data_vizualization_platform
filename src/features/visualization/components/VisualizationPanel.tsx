import { lazy, Suspense, useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { useDatasetStore } from '@/store/datasetStore'
import { AXIS_COLORS, AXIS_KEYS, axisLabel, SCATTER_AXES } from '../lib/axes'
import { isWebGLAvailable } from '../lib/webgl'

// three.js is the largest dependency; keep it out of the initial bundle.
const VisualizationCanvas = lazy(() => import('./VisualizationCanvas'))

function Message({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
      <p className="text-sm font-medium">{title}</p>
      {children}
    </div>
  )
}

export function VisualizationPanel() {
  const status = useDatasetStore((s) => s.status)
  const dataset = useDatasetStore((s) => s.dataset)
  const error = useDatasetStore((s) => s.error)
  const load = useDatasetStore((s) => s.load)
  const [webgl] = useState(isWebGLAvailable)

  if (status === 'error') {
    return (
      <Message title="Unable to load dataset.">
        {error && <p className="text-xs text-muted-foreground">{error}</p>}
        <Button size="sm" variant="outline" onClick={() => void load()}>
          Retry
        </Button>
      </Message>
    )
  }

  if (!dataset) {
    return (
      <Message title="Loading dataset…">
        <span className="size-5 animate-spin rounded-full border-2 border-muted border-t-primary" />
      </Message>
    )
  }

  const axes = SCATTER_AXES
  const summary = `3D scatter plot of ${dataset.records.length.toLocaleString('en-US')} deliveries: ${AXIS_KEYS.map((k) => `${axisLabel(axes[k])} on ${k.toUpperCase()}`).join(', ')}, coloured by status.`

  if (!webgl) {
    return (
      <Message title="WebGL is not available in this browser.">
        <p className="max-w-sm text-xs text-muted-foreground">{summary}</p>
      </Message>
    )
  }

  return (
    <div className="relative h-full w-full">
      <div role="img" aria-label={summary} className="h-full w-full">
        <Suspense fallback={<Message title="Preparing 3D view…" />}>
          <VisualizationCanvas records={dataset.records} axes={axes} />
        </Suspense>
      </div>
      <dl
        aria-label="Axes"
        className="pointer-events-none absolute top-3 right-3 flex flex-col gap-1 rounded-md bg-background/70 px-2.5 py-2 text-xs ring-1 ring-border backdrop-blur-sm"
      >
        {AXIS_KEYS.map((k) => (
          <div key={k} className="flex items-center gap-2">
            <dt className="font-medium uppercase" style={{ color: AXIS_COLORS[k] }}>
              {k}
            </dt>
            <dd className="text-muted-foreground">{axisLabel(axes[k])}</dd>
          </div>
        ))}
      </dl>
      {status === 'loading' && (
        <div className="absolute top-3 left-3 rounded-md bg-background/80 px-2 py-1 text-xs text-muted-foreground ring-1 ring-border">
          Loading…
        </div>
      )}
    </div>
  )
}
