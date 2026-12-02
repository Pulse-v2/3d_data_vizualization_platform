import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { Delivery, DeliveryStatus, VehicleType } from '@/domain/delivery'
import {
  DEFAULT_FILTERS,
  sameRange,
  type FilterState,
  type NumericRange,
  type RangeFilterField,
} from '@/domain/filters'
import { applyFilters, type FilterResult } from '@/features/filters/lib/applyFilters'
import { sanitizeFilters } from '@/features/viewState/lib/sanitize'
import { useDatasetStore } from './datasetStore'
import { getIdIndex } from './recordLookup'

type FilterStore = FilterState & {
  setStatus: (status: DeliveryStatus | null) => void
  setVehicle: (vehicle: VehicleType | null) => void
  setCountries: (countries: readonly string[]) => void
  toggleCountry: (country: string) => void
  setRange: (field: RangeFilterField, range: NumericRange) => void
  reset: () => void
}

export const FILTERS_STORAGE_KEY = 'vizspace:filters'

export const useFilterStore = create<FilterStore>()(
  persist(
    (set) => ({
      ...DEFAULT_FILTERS,
      setStatus: (status) => set({ status }),
      setVehicle: (vehicle) => set({ vehicle }),
      setCountries: (countries) => set({ countries: [...countries].sort() }),
      toggleCountry: (country) =>
        set((s) => ({
          countries: s.countries.includes(country)
            ? s.countries.filter((c) => c !== country)
            : [...s.countries, country].sort(),
        })),
      // Dragging often yields the same whole-unit bounds; skip those so the mask isn't recomputed.
      setRange: (field, range) =>
        set((s) =>
          sameRange(s.ranges[field], range) ? s : { ranges: { ...s.ranges, [field]: range } },
        ),
      reset: () => set(DEFAULT_FILTERS),
    }),
    {
      name: FILTERS_STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: ({ status, vehicle, countries, ranges }): FilterState => ({
        status,
        vehicle,
        countries,
        ranges,
      }),
      // Stored values may be from another version or edited by hand.
      merge: (stored, current) => ({ ...current, ...sanitizeFilters(stored) }),
    },
  ),
)

// The canvas, status bar and empty state all need the same result; compute it once per
// (records, filter values) pair. Every filter field is replaced, never mutated, so
// reference equality is enough.
let cache: { records: readonly Delivery[]; filters: FilterState; result: FilterResult } | null =
  null

export function getFilterResult(records: readonly Delivery[], filters: FilterState): FilterResult {
  if (
    cache &&
    cache.records === records &&
    cache.filters.status === filters.status &&
    cache.filters.vehicle === filters.vehicle &&
    cache.filters.countries === filters.countries &&
    cache.filters.ranges === filters.ranges
  ) {
    return cache.result
  }
  const result = applyFilters(records, filters)
  cache = { records, filters, result }
  return result
}

const EMPTY_RECORDS: readonly Delivery[] = []

/** Filter mask and count for the current dataset. Re-renders only when either changes. */
export function useFilterResult(): FilterResult & { total: number } {
  const records = useDatasetStore((s) => s.dataset?.records ?? EMPTY_RECORDS)
  const status = useFilterStore((s) => s.status)
  const vehicle = useFilterStore((s) => s.vehicle)
  const countries = useFilterStore((s) => s.countries)
  const ranges = useFilterStore((s) => s.ranges)
  const result = getFilterResult(records, { status, vehicle, countries, ranges })
  return { ...result, total: records.length }
}

/** `true` when the record with this id exists but is hidden by the current filters. */
export function useIsFilteredOut(id: string | null): boolean {
  const records = useDatasetStore((s) => s.dataset?.records ?? EMPTY_RECORDS)
  const { mask } = useFilterResult()
  if (id === null) return false
  const index = getIdIndex(records).get(id)
  return index !== undefined && mask[index] === 0
}
