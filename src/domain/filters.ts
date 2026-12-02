import type { DeliveryStatus, VehicleType } from './delivery'

/** Numeric fields that can be filtered with a range slider. */
export const RANGE_FILTER_FIELDS = ['price', 'distance', 'deliveryTime'] as const
export type RangeFilterField = (typeof RANGE_FILTER_FIELDS)[number]

/**
 * Inclusive bounds. `null` means "unbounded on this side", so a range dragged back to
 * the data's edge stays open and keeps working when another dataset is loaded.
 */
export type NumericRange = {
  min: number | null
  max: number | null
}

export type FilterState = {
  /** `null` = all statuses. */
  status: DeliveryStatus | null
  /** `null` = all vehicle types. */
  vehicle: VehicleType | null
  /** Destination countries; empty = all countries. */
  countries: readonly string[]
  ranges: Record<RangeFilterField, NumericRange>
}

export const OPEN_RANGE: NumericRange = { min: null, max: null }

export const DEFAULT_FILTERS: FilterState = {
  status: null,
  vehicle: null,
  countries: [],
  ranges: { price: OPEN_RANGE, distance: OPEN_RANGE, deliveryTime: OPEN_RANGE },
}

export const isRangeActive = (range: NumericRange) => range.min !== null || range.max !== null

export const sameRange = (a: NumericRange, b: NumericRange) => a.min === b.min && a.max === b.max

/** Number of filter groups that currently narrow the data. */
export function countActiveFilters(filters: FilterState): number {
  let count = 0
  if (filters.status !== null) count++
  if (filters.vehicle !== null) count++
  if (filters.countries.length > 0) count++
  for (const field of RANGE_FILTER_FIELDS) if (isRangeActive(filters.ranges[field])) count++
  return count
}
