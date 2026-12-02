import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { DATASET_SIZES, isDatasetSize } from '@/domain/dataset'
import { ColorLegend } from '@/features/visualization/components/ColorLegend'
import { useDatasetStore } from '@/store/datasetStore'
import { useFilterResult } from '@/store/filterStore'
import { formatCompact, formatInteger } from '@/utils/format'
import { DEV_TOOLS_ENABLED } from '@/utils/env'

export function DatasetStatusBar() {
  const dataset = useDatasetStore((s) => s.dataset)
  const size = useDatasetStore((s) => s.size)
  const status = useDatasetStore((s) => s.status)
  const load = useDatasetStore((s) => s.load)
  const filter = useFilterResult()
  const filtered = dataset !== null && filter.count !== filter.total

  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 text-sm">
      <dl className="flex flex-wrap gap-x-6 gap-y-1">
        <div className="flex items-baseline gap-2">
          <dt className="text-muted-foreground">{filtered ? 'Showing' : 'Records'}</dt>
          <dd className="font-medium tabular-nums" data-testid="record-count">
            {!dataset ? (
              '—'
            ) : filtered ? (
              <>
                {formatInteger(filter.count)}
                <span className="font-normal text-muted-foreground">
                  {' '}
                  of {formatInteger(filter.total)}
                </span>
              </>
            ) : (
              formatInteger(dataset.records.length)
            )}
          </dd>
        </div>
        <div className="flex items-baseline gap-2">
          <dt className="text-muted-foreground">Generated in</dt>
          <dd className="font-medium tabular-nums">
            {dataset ? `${formatInteger(dataset.loadTimeMs)} ms` : '—'}
          </dd>
        </div>
        <div className="flex items-baseline gap-2">
          <dt className="text-muted-foreground">Seed</dt>
          <dd className="font-medium tabular-nums">{dataset?.options.seed ?? '—'}</dd>
        </div>
      </dl>

      <ColorLegend />

      {DEV_TOOLS_ENABLED && (
        <div className="ml-auto flex items-center gap-2">
          <span id="dataset-size-label" className="text-xs text-muted-foreground">
            Dataset size
          </span>
          <ToggleGroup
            type="single"
            size="sm"
            variant="outline"
            value={String(size)}
            aria-labelledby="dataset-size-label"
            disabled={status === 'loading'}
            onValueChange={(value) => {
              const next = Number(value)
              if (isDatasetSize(next)) void load({ size: next })
            }}
          >
            {DATASET_SIZES.map((s) => (
              <ToggleGroupItem key={s} value={String(s)} className="px-2.5 tabular-nums">
                {formatCompact(s)}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
      )}
    </div>
  )
}
