import { DELIVERY_STATUSES, VEHICLE_TYPES } from '@/domain/delivery'
import {
  DEFAULT_FILTERS,
  OPEN_RANGE,
  RANGE_FILTER_FIELDS,
  type FilterState,
  type NumericRange,
  type RangeFilterField,
} from '@/domain/filters'
import {
  CLUSTERING_MODES,
  COLOR_MODES,
  isOneOf,
  VISUALIZATION_MODES,
  type ClusteringMode,
  type ColorMode,
  type VisualizationMode,
} from '@/features/visualization/lib/viewOptions'
import { clamp } from '@/utils/scale'

/**
 * Validation for state that comes from outside the app — localStorage and the URL. Both
 * can hold anything (an old version, a hand-edited link), so every value is checked and
 * anything unusable falls back to its default instead of breaking the dashboard.
 */

export type ViewSettings = {
  mode: VisualizationMode
  colorMode: ColorMode
  clustering: ClusteringMode
  pointSize: number
  opacity: number
}

export const POINT_SIZE_RANGE = [0.02, 0.3] as const
export const OPACITY_RANGE = [0.15, 1] as const

export const DEFAULT_VIEW_SETTINGS: ViewSettings = {
  mode: 'scatter',
  colorMode: 'status',
  clustering: 'auto',
  pointSize: 0.08,
  opacity: 0.9,
}

const MAX_COUNTRIES = 64
const MAX_COUNTRY_LENGTH = 64

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value)

const oneOf = <T extends string>(options: readonly T[], value: unknown, fallback: T): T =>
  typeof value === 'string' && isOneOf(options, value) ? value : fallback

const nullableOneOf = <T extends string>(options: readonly T[], value: unknown): T | null =>
  typeof value === 'string' && isOneOf(options, value) ? value : null

/** A range with finite, non-negative bounds in order; anything else is open. */
export function sanitizeRange(value: unknown): NumericRange {
  if (!isRecord(value)) return OPEN_RANGE
  const bound = (v: unknown) => (isFiniteNumber(v) && v >= 0 ? v : null)
  const min = bound(value.min)
  const max = bound(value.max)
  if (min === null && max === null) return OPEN_RANGE
  if (min !== null && max !== null && min > max) return { min: max, max: min }
  return { min, max }
}

export function sanitizeCountries(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  const valid = value.filter(
    (c): c is string =>
      typeof c === 'string' && c.trim().length > 0 && c.length <= MAX_COUNTRY_LENGTH,
  )
  return [...new Set(valid.map((c) => c.trim()))].sort().slice(0, MAX_COUNTRIES)
}

/** A complete, valid filter state from anything; unusable fields take their defaults. */
export function sanitizeFilters(value: unknown): FilterState {
  if (!isRecord(value)) return DEFAULT_FILTERS
  const ranges = isRecord(value.ranges) ? value.ranges : {}
  return {
    status: nullableOneOf(DELIVERY_STATUSES, value.status),
    vehicle: nullableOneOf(VEHICLE_TYPES, value.vehicle),
    countries: sanitizeCountries(value.countries),
    ranges: Object.fromEntries(
      RANGE_FILTER_FIELDS.map((field) => [field, sanitizeRange(ranges[field])]),
    ) as Record<RangeFilterField, NumericRange>,
  }
}

/** Complete, valid view settings from anything; unusable fields take their defaults. */
export function sanitizeViewSettings(value: unknown): ViewSettings {
  const v = isRecord(value) ? value : {}
  const d = DEFAULT_VIEW_SETTINGS
  return {
    mode: oneOf(VISUALIZATION_MODES, v.mode, d.mode),
    colorMode: oneOf(COLOR_MODES, v.colorMode, d.colorMode),
    clustering: oneOf(CLUSTERING_MODES, v.clustering, d.clustering),
    pointSize: isFiniteNumber(v.pointSize) ? clamp(v.pointSize, ...POINT_SIZE_RANGE) : d.pointSize,
    opacity: isFiniteNumber(v.opacity) ? clamp(v.opacity, ...OPACITY_RANGE) : d.opacity,
  }
}
