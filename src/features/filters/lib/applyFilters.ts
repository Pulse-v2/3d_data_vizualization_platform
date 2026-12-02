import type { Delivery } from '@/domain/delivery'
import { RANGE_FILTER_FIELDS, type FilterState } from '@/domain/filters'

export type FilterResult = {
  /** One byte per record, in record order: 1 = passes all filters, 0 = filtered out. */
  mask: Uint8Array
  /** Number of records that pass. */
  count: number
  /** Wall-clock milliseconds spent evaluating the filters. */
  durationMs: number
}

/** Builds a single predicate with the inactive checks left out. */
export function createFilterPredicate(filters: FilterState): (record: Delivery) => boolean {
  const { status, vehicle } = filters
  const countries = filters.countries.length > 0 ? new Set(filters.countries) : null
  const ranges = RANGE_FILTER_FIELDS.map((field) => ({
    field,
    min: filters.ranges[field].min ?? -Infinity,
    max: filters.ranges[field].max ?? Infinity,
  })).filter((r) => r.min !== -Infinity || r.max !== Infinity)

  return (record) => {
    if (status !== null && record.status !== status) return false
    if (vehicle !== null && record.vehicleType !== vehicle) return false
    if (countries !== null && !countries.has(record.country)) return false
    for (const { field, min, max } of ranges) {
      const value = record[field]
      if (value < min || value > max) return false
    }
    return true
  }
}

/**
 * Evaluates the filters over every record. The renderer consumes the mask directly as
 * a per-point attribute, so filtering never rebuilds positions or colours.
 */
export function applyFilters(records: readonly Delivery[], filters: FilterState): FilterResult {
  const started = performance.now()
  const matches = createFilterPredicate(filters)
  const mask = new Uint8Array(records.length)
  let count = 0
  for (let i = 0; i < records.length; i++) {
    if (matches(records[i]!)) {
      mask[i] = 1
      count++
    }
  }
  return { mask, count, durationMs: performance.now() - started }
}

/** Unique destination countries present in the data, sorted alphabetically. */
const countriesCache = new WeakMap<readonly Delivery[], readonly string[]>()
export function getCountries(records: readonly Delivery[]): readonly string[] {
  let countries = countriesCache.get(records)
  if (!countries) {
    countries = [...new Set(records.map((r) => r.country))].sort()
    countriesCache.set(records, countries)
  }
  return countries
}
