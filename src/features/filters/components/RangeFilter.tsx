import { useId, useMemo, useState } from 'react'
import { Slider } from '@/components/ui/slider'
import type { Delivery } from '@/domain/delivery'
import { isRangeActive, sameRange, type RangeFilterField } from '@/domain/filters'
import { NUMERIC_FIELD_LABELS } from '@/domain/fields'
import { useFilterStore } from '@/store/filterStore'
import { formatDuration, formatEuro, formatKm } from '@/utils/format'
import { extent } from '@/utils/scale'
import { createRangeMapping, SLIDER_STEPS } from '../lib/rangeMapping'

const FORMATTERS: Record<RangeFilterField, (value: number) => string> = {
  price: formatEuro,
  distance: formatKm,
  deliveryTime: formatDuration,
}

export function RangeFilter({
  field,
  records,
}: {
  field: RangeFilterField
  records: readonly Delivery[]
}) {
  const labelId = useId()
  const range = useFilterStore((s) => s.ranges[field])
  const setRange = useFilterStore((s) => s.setRange)

  const mapping = useMemo(
    () => createRangeMapping(extent(records, (r) => r[field])),
    [records, field],
  )
  // Bounds are whole units, so several track positions can map to the same stored value.
  // Keep the exact thumb positions locally while they still describe the stored range;
  // otherwise (reset, another dataset) derive them from the store.
  const [local, setLocal] = useState<[number, number] | null>(null)
  const positions =
    local && sameRange(mapping.toRange(local), range) ? local : mapping.fromRange(range)
  const format = FORMATTERS[field]
  const label = NUMERIC_FIELD_LABELS[field]
  const lo = range.min ?? mapping.domain[0]
  const hi = range.max ?? mapping.domain[1]

  return (
    <div role="group" aria-labelledby={labelId} className="flex flex-col gap-2.5">
      <div className="flex items-baseline justify-between gap-2">
        <span id={labelId} className="text-xs font-medium">
          {label}
        </span>
        <span
          className={
            isRangeActive(range)
              ? 'text-xs text-foreground tabular-nums'
              : 'text-xs text-muted-foreground tabular-nums'
          }
        >
          {format(lo)} – {format(hi)}
        </span>
      </div>
      <Slider
        min={0}
        max={SLIDER_STEPS}
        step={1}
        minStepsBetweenThumbs={1}
        value={positions}
        thumbLabels={[`${label} minimum`, `${label} maximum`]}
        thumbValueTexts={[format(lo), format(hi)]}
        onValueChange={([a, b]) => {
          if (a === undefined || b === undefined) return
          setLocal([a, b])
          setRange(field, mapping.toRange([a, b]))
        }}
      />
    </div>
  )
}
