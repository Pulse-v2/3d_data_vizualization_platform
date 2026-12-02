import { RotateCcwIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { DELIVERY_STATUSES, VEHICLE_TYPES } from '@/domain/delivery'
import { countActiveFilters, RANGE_FILTER_FIELDS } from '@/domain/filters'
import { STATUS_COLORS } from '@/features/visualization/lib/colors'
import { useDatasetStore } from '@/store/datasetStore'
import { useFilterResult, useFilterStore } from '@/store/filterStore'
import { formatInteger } from '@/utils/format'
import { getCountries } from '../lib/applyFilters'
import { CountryFilter } from './CountryFilter'
import { OptionFilter } from './OptionFilter'
import { RangeFilter } from './RangeFilter'

export function FiltersPanel() {
  const records = useDatasetStore((s) => s.dataset?.records)
  const failed = useDatasetStore((s) => s.status === 'error')
  const status = useFilterStore((s) => s.status)
  const vehicle = useFilterStore((s) => s.vehicle)
  const countries = useFilterStore((s) => s.countries)
  const ranges = useFilterStore((s) => s.ranges)
  const setStatus = useFilterStore((s) => s.setStatus)
  const setVehicle = useFilterStore((s) => s.setVehicle)
  const reset = useFilterStore((s) => s.reset)
  const { count, total } = useFilterResult()

  if (!records) {
    return failed ? (
      <p className="p-4 text-sm text-muted-foreground">Filters appear once the dataset loads.</p>
    ) : (
      <div className="flex flex-col gap-5 p-4" role="status">
        <span className="sr-only">Loading filters…</span>
        {[2, 1, 4].map((rows, i) => (
          <div key={i} className="flex flex-col gap-2" aria-hidden="true">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="w-full" style={{ height: `${rows * 1.75}rem` }} />
          </div>
        ))}
      </div>
    )
  }

  const active = countActiveFilters({ status, vehicle, countries, ranges })

  return (
    <div className="flex h-full flex-col" data-testid="filters-panel">
      <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-4 py-4">
        <OptionFilter
          label="Status"
          options={DELIVERY_STATUSES}
          value={status}
          onChange={setStatus}
          swatches={STATUS_COLORS}
        />
        <OptionFilter
          label="Vehicle"
          options={VEHICLE_TYPES}
          value={vehicle}
          onChange={setVehicle}
        />
        <CountryFilter countries={getCountries(records)} />
        <Separator />
        {RANGE_FILTER_FIELDS.map((field) => (
          <RangeFilter key={field} field={field} records={records} />
        ))}
      </div>

      <div className="flex items-center justify-between gap-2 border-t px-4 py-3">
        <p className="text-xs text-muted-foreground" aria-live="polite">
          <span
            className="font-medium text-foreground tabular-nums"
            data-testid="filter-match-count"
          >
            {formatInteger(count)}
          </span>{' '}
          of {formatInteger(total)} match
        </p>
        <Button size="sm" variant="outline" onClick={reset} disabled={active === 0}>
          <RotateCcwIcon />
          Reset filters{active > 0 && ` (${active})`}
        </Button>
      </div>
    </div>
  )
}
