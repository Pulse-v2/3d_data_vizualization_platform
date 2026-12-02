import { DATASET_SIZES, type DatasetSize } from '@/domain/dataset'
import { DEFAULT_FILTERS, type FilterState, type NumericRange } from '@/domain/filters'
import type {
  ClusteringMode,
  ColorMode,
  VisualizationMode,
} from '@/features/visualization/lib/viewOptions'
import { DEFAULT_DATASET_SIZE } from '@/services/datasetService'
import {
  DEFAULT_VIEW_SETTINGS,
  sanitizeCountries,
  sanitizeFilters,
  sanitizeViewSettings,
} from './sanitize'

/**
 * The part of the dashboard state a link can share:
 *
 *   /dashboard?mode=geographic&color=vehicleType&status=completed&price=100..500&selected=DLV-1
 *
 * Personal preferences (point size, opacity) stay in localStorage only.
 */
export type UrlState = {
  mode: VisualizationMode
  colorMode: ColorMode
  clustering: ClusteringMode
  filters: FilterState
  selectedId: string | null
  size: DatasetSize
}

export const DEFAULT_URL_STATE: UrlState = {
  mode: DEFAULT_VIEW_SETTINGS.mode,
  colorMode: DEFAULT_VIEW_SETTINGS.colorMode,
  clustering: DEFAULT_VIEW_SETTINGS.clustering,
  filters: DEFAULT_FILTERS,
  selectedId: null,
  size: DEFAULT_DATASET_SIZE,
}

/** Query parameters owned by the dashboard, in the order they are written. */
export const URL_PARAMS = [
  'mode',
  'color',
  'clusters',
  'status',
  'vehicle',
  'country',
  'price',
  'distance',
  'time',
  'selected',
  'size',
] as const

const RANGE_PARAMS = { price: 'price', distance: 'distance', deliveryTime: 'time' } as const

const ID_PATTERN = /^[\w-]{1,64}$/

/** `true` when the query string carries any dashboard state. */
export function hasUrlState(params: URLSearchParams): boolean {
  return URL_PARAMS.some((key) => params.has(key))
}

/** `"100..500"`, `"..500"` or `"100.."`; `null` for anything else. */
function parseRange(value: string | null): NumericRange | null {
  const match = value === null ? null : /^([\d.]*)\.\.([\d.]*)$/.exec(value)
  if (!match) return null
  const bound = (s: string) => (s === '' ? null : Number(s))
  return { min: bound(match[1]!), max: bound(match[2]!) }
}

const formatRange = ({ min, max }: NumericRange) => `${min ?? ''}..${max ?? ''}`

/**
 * Reads the state from a query string. Parameters that are missing or invalid take their
 * defaults, so a link always describes one complete view.
 */
export function parseUrlState(params: URLSearchParams): UrlState {
  const view = sanitizeViewSettings({
    mode: params.get('mode'),
    colorMode: params.get('color'),
    clustering: params.get('clusters'),
  })
  const country = params.get('country')
  const filters = sanitizeFilters({
    status: params.get('status'),
    vehicle: params.get('vehicle'),
    countries: country ? sanitizeCountries(country.split(',')) : [],
    ranges: Object.fromEntries(
      Object.entries(RANGE_PARAMS).map(([field, key]) => [field, parseRange(params.get(key))]),
    ),
  })
  const selected = params.get('selected')
  const size = Number(params.get('size'))
  return {
    mode: view.mode,
    colorMode: view.colorMode,
    clustering: view.clustering,
    filters,
    selectedId: selected !== null && ID_PATTERN.test(selected) ? selected : null,
    size: (DATASET_SIZES as readonly number[]).includes(size)
      ? (size as DatasetSize)
      : DEFAULT_URL_STATE.size,
  }
}

/** Keeps `,` and `.` readable in lists and ranges; everything else is percent-encoded. */
const encode = (value: string) => encodeURIComponent(value).replace(/%2C/g, ',')

/**
 * Writes the state as a query string (without `?`). Default values are left out, so the
 * default view is plain `/dashboard`.
 */
export function serializeUrlState(state: UrlState): string {
  const d = DEFAULT_URL_STATE
  const entries: [string, string][] = []
  if (state.mode !== d.mode) entries.push(['mode', state.mode])
  if (state.colorMode !== d.colorMode) entries.push(['color', state.colorMode])
  if (state.clustering !== d.clustering) entries.push(['clusters', state.clustering])
  const { filters } = state
  if (filters.status) entries.push(['status', filters.status])
  if (filters.vehicle) entries.push(['vehicle', filters.vehicle])
  if (filters.countries.length > 0) entries.push(['country', filters.countries.join(',')])
  for (const [field, key] of Object.entries(RANGE_PARAMS) as [
    keyof typeof RANGE_PARAMS,
    string,
  ][]) {
    const range = filters.ranges[field]
    if (range.min !== null || range.max !== null) entries.push([key, formatRange(range)])
  }
  if (state.selectedId) entries.push(['selected', state.selectedId])
  if (state.size !== d.size) entries.push(['size', String(state.size)])
  return entries.map(([k, v]) => `${k}=${encode(v)}`).join('&')
}

/**
 * Replaces the dashboard's parameters in a query string and keeps any others (for
 * example `?dev`), so the URL can be updated without dropping unrelated flags.
 */
export function mergeQuery(search: string, state: UrlState): string {
  const others = new URLSearchParams(search)
  for (const key of URL_PARAMS) others.delete(key)
  const own = serializeUrlState(state)
  const rest = others.toString()
  return [own, rest].filter(Boolean).join('&')
}
