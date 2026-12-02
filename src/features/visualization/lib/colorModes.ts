import {
  DELIVERY_STATUSES,
  VEHICLE_TYPES,
  type Delivery,
  type VehicleType,
} from '@/domain/delivery'
import { formatDuration, formatEuro } from '@/utils/format'
import { hexToRgb, STATUS_COLORS, type RGB } from './colors'
import { renderStats } from './renderStats'
import type { ColorMode } from './viewOptions'

/*
 * Colours were checked with the dataviz palette validator against the scene background
 * (#0d1117):
 * - categorical slots 1–3 pass every pair (CVD ΔE ≥ 12.8, normal ΔE ≥ 19.4, ≥ 3:1 contrast).
 *   A scatter puts every pair next to each other, so no more than three hues are used;
 *   further categories fold into a neutral "Other" that recedes (≥ 3:1, ΔE ≥ 19 vs slots);
 * - the sequential ramp is one hue, monotone in lightness, darkest step ≥ 2.7:1.
 */
export const CATEGORICAL_SLOTS = ['#338ced', '#e76624', '#00a888'] as const
export const OTHER_COLOR = '#5f6672'
/** Low → high. On the dark background the brightest step marks the largest values. */
export const SEQUENTIAL_RAMP = [
  '#1757ac',
  '#2370cd',
  '#338ced',
  '#6aabf1',
  '#9dc8f7',
  '#cce3fd',
] as const

export const VEHICLE_COLORS: Record<VehicleType, string> = {
  car: CATEGORICAL_SLOTS[0],
  van: CATEGORICAL_SLOTS[1],
  truck: CATEGORICAL_SLOTS[2],
}

export type LegendEntry = { label: string; color: string }

export type ColorScheme = {
  mode: ColorMode
  kind: 'categorical' | 'sequential'
  legend: readonly LegendEntry[]
  /** Hex colour per key; `legend[k].color === palette[k]`. */
  palette: readonly string[]
  /** Palette key of every record — clusters use it to find their dominant colour. */
  keys: Uint8Array
  /** Flat `[r, g, b, …]` per record, 0–1. */
  colors: Float32Array
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

function finish(
  mode: ColorMode,
  kind: ColorScheme['kind'],
  legend: readonly LegendEntry[],
  keys: Uint8Array,
): ColorScheme {
  const palette = legend.map((e) => e.color)
  const rgb: RGB[] = palette.map(hexToRgb)
  const colors = new Float32Array(keys.length * 3)
  for (let i = 0; i < keys.length; i++) {
    const c = rgb[keys[i]!]!
    colors[i * 3] = c[0]
    colors[i * 3 + 1] = c[1]
    colors[i * 3 + 2] = c[2]
  }
  return { mode, kind, legend, palette, keys, colors }
}

function byCategory<T extends string>(
  records: readonly Delivery[],
  values: readonly T[],
  valueOf: (r: Delivery) => T,
  colorOf: (v: T) => string,
  mode: ColorMode,
): ColorScheme {
  const index = new Map(values.map((v, i) => [v, i]))
  const keys = new Uint8Array(records.length)
  for (let i = 0; i < records.length; i++) keys[i] = index.get(valueOf(records[i]!)) ?? 0
  return finish(
    mode,
    'categorical',
    values.map((v) => ({ label: capitalize(v), color: colorOf(v) })),
    keys,
  )
}

/**
 * The three countries with the most deliveries get a hue; the rest share "Other". Ranks
 * come from the whole dataset, so filtering never repaints a country.
 */
function byCountry(records: readonly Delivery[]): ColorScheme {
  const counts = new Map<string, number>()
  for (const r of records) counts.set(r.country, (counts.get(r.country) ?? 0) + 1)
  const ranked = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  const top = ranked.slice(0, CATEGORICAL_SLOTS.length).map(([c]) => c)
  const others = ranked.length - top.length
  const slot = new Map(top.map((c, i) => [c, i]))
  const keys = new Uint8Array(records.length)
  for (let i = 0; i < records.length; i++) keys[i] = slot.get(records[i]!.country) ?? top.length
  const legend: LegendEntry[] = top.map((c, i) => ({ label: c, color: CATEGORICAL_SLOTS[i]! }))
  if (others > 0) {
    legend.push({
      label: `Other (${others} ${others === 1 ? 'country' : 'countries'})`,
      color: OTHER_COLOR,
    })
  }
  return finish('country', 'categorical', legend, keys)
}

/** Rounds to two significant digits, so legend thresholds read as "€45", not "€44.87". */
export function roundSignificant(value: number, digits = 2): number {
  if (value === 0 || !Number.isFinite(value)) return value
  const p = 10 ** (Math.floor(Math.log10(Math.abs(value))) - digits + 1)
  return Math.round(value / p) * p
}

/**
 * Inner edges that split `values` into `bins` groups of roughly equal size, rounded for
 * display. Rounding can merge edges, so fewer than `bins - 1` may come back.
 */
export function quantileEdges(values: Float64Array, bins: number): number[] {
  if (values.length === 0) return []
  const sorted = Float64Array.from(values).sort()
  const edges: number[] = []
  for (let b = 1; b < bins; b++) {
    const edge = roundSignificant(sorted[Math.floor((b / bins) * (sorted.length - 1))]!)
    if (edge > sorted[0]! && (edges.length === 0 || edge > edges[edges.length - 1]!)) {
      edges.push(edge)
    }
  }
  return edges
}

/** Index of the bin `value` falls into: the number of edges at or below it. */
export function binOf(value: number, edges: readonly number[]): number {
  let bin = 0
  while (bin < edges.length && value >= edges[bin]!) bin++
  return bin
}

function byQuantile(
  records: readonly Delivery[],
  field: 'price' | 'deliveryTime',
  format: (v: number) => string,
): ColorScheme {
  const values = new Float64Array(records.length)
  for (let i = 0; i < records.length; i++) values[i] = records[i]![field]
  const edges = quantileEdges(values, SEQUENTIAL_RAMP.length)
  const bins = edges.length + 1
  // Spread the bins over the whole ramp when rounding merged some of them.
  const color = (bin: number) =>
    SEQUENTIAL_RAMP[
      bins === 1
        ? SEQUENTIAL_RAMP.length - 1
        : Math.round((bin * (SEQUENTIAL_RAMP.length - 1)) / (bins - 1))
    ]!
  const legend: LegendEntry[] = Array.from({ length: bins }, (_, b) => ({
    label:
      bins === 1
        ? 'All'
        : b === 0
          ? `< ${format(edges[0]!)}`
          : b === bins - 1
            ? `≥ ${format(edges[b - 1]!)}`
            : `${format(edges[b - 1]!)}–${format(edges[b]!)}`,
    color: color(b),
  }))
  const keys = new Uint8Array(records.length)
  for (let i = 0; i < records.length; i++) keys[i] = binOf(values[i]!, edges)
  return finish(field, 'sequential', legend, keys)
}

export function buildColorScheme(records: readonly Delivery[], mode: ColorMode): ColorScheme {
  switch (mode) {
    case 'status':
      return byCategory(
        records,
        DELIVERY_STATUSES,
        (r) => r.status,
        (s) => STATUS_COLORS[s],
        mode,
      )
    case 'vehicleType':
      return byCategory(
        records,
        VEHICLE_TYPES,
        (r) => r.vehicleType,
        (v) => VEHICLE_COLORS[v],
        mode,
      )
    case 'country':
      return byCountry(records)
    case 'price':
      return byQuantile(records, 'price', formatEuro)
    case 'deliveryTime':
      return byQuantile(records, 'deliveryTime', formatDuration)
  }
}

// Schemes depend only on the dataset, never on filters: computed once per mode.
const cache = new WeakMap<readonly Delivery[], Map<ColorMode, ColorScheme>>()

export function getColorScheme(records: readonly Delivery[], mode: ColorMode): ColorScheme {
  let byMode = cache.get(records)
  if (!byMode) cache.set(records, (byMode = new Map()))
  let scheme = byMode.get(mode)
  if (!scheme) {
    const started = performance.now()
    scheme = buildColorScheme(records, mode)
    renderStats.colorBuildMs = performance.now() - started
    byMode.set(mode, scheme)
  }
  return scheme
}
