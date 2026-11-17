import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { DATASET_SIZES, isDatasetSize } from '@/domain/dataset'
import { DELIVERY_STATUSES } from '@/domain/delivery'
import { STATUS_COLORS } from '@/features/visualization/lib/colors'
import { useDatasetStore } from '@/store/datasetStore'
import { formatCompact, formatInteger } from '@/utils/format'

export function DatasetStatusBar() {
  const dataset = useDatasetStore((s) => s.dataset)
  const size = useDatasetStore((s) => s.size)
  const status = useDatasetStore((s) => s.status)
  const load = useDatasetStore((s) => s.load)

  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 text-sm">
      <dl className="flex flex-wrap gap-x-6 gap-y-1">
        <div className="flex items-baseline gap-2">
          <dt className="text-muted-foreground">Records</dt>
          <dd className="font-medium tabular-nums" data-testid="record-count">
            {dataset ? formatInteger(dataset.records.length) : '—'}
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

      <ul className="flex items-center gap-4" aria-label="Point colour legend">
        {DELIVERY_STATUSES.map((s) => (
          <li
            key={s}
            className="flex items-center gap-1.5 text-xs text-muted-foreground capitalize"
          >
            <span className="size-2 rounded-full" style={{ background: STATUS_COLORS[s] }} />
            {s}
          </li>
        ))}
      </ul>

      {import.meta.env.DEV && (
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
