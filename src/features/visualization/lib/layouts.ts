import { CITIES } from '@/data/cities'
import { DELIVERY_STATUSES, type Delivery } from '@/domain/delivery'
import { getTimestamps } from '@/domain/timestamps'
import { formatAxisNumber, formatShortDate } from '@/utils/format'
import { createScale, extent, type Scale } from '@/utils/scale'
import { axisLabel, SCATTER_AXES, type AxisKey } from './axes'
import type { Vec3 } from './camera'
import {
  buildPositions,
  resolveAxisDomain,
  SCENE_HALF,
  SCENE_SIZE,
  scaleFor,
  type AxisConfig,
} from './pointBuffers'
import { renderStats } from './renderStats'
import { linearTicks, logTicks, timeTicks } from './ticks'
import type { VisualizationMode } from './viewOptions'

/** A tick on an axis: `at` is the world coordinate along that axis. */
export type AxisTick = { at: number; label: string }
export type AxisGuide = { label: string; ticks: readonly AxisTick[] }
/** A text label placed in the scene (status band names, city names). */
export type SceneLabel = { text: string; position: Vec3 }

export type Layout = {
  mode: VisualizationMode
  /** Flat `[x, y, z, …]` per record, inside the `[-SCENE_HALF, SCENE_HALF]³` cube. */
  positions: Float32Array
  axes: Record<AxisKey, AxisGuide>
  labels: readonly SceneLabel[]
  /** Short phrase for the accessible summary, e.g. "3D map". */
  description: string
}

const guide = (
  label: string,
  scale: (value: number) => number,
  values: readonly number[],
  format: (v: number) => string = formatAxisNumber,
): AxisGuide => ({ label, ticks: values.map((v) => ({ at: scale(v), label: format(v) })) })

/** Guide for a field-based axis: log or linear ticks within the resolved domain. */
function fieldGuide(records: readonly Delivery[], axis: AxisConfig): AxisGuide {
  const domain = resolveAxisDomain(records, axis)
  const values =
    domain.scale === 'log' ? logTicks(domain.min, domain.max) : linearTicks(domain.min, domain.max)
  return guide(axisLabel(axis), scaleFor(domain), values)
}

function fieldScale(records: readonly Delivery[], axis: AxisConfig): Scale {
  return scaleFor(resolveAxisDomain(records, axis))
}

/** Mode 1 — distance × delivery time × price, every axis logarithmic. */
function scatterLayout(records: readonly Delivery[]): Layout {
  return {
    mode: 'scatter',
    positions: buildPositions(records, SCATTER_AXES).positions,
    axes: {
      x: fieldGuide(records, SCATTER_AXES.x),
      y: fieldGuide(records, SCATTER_AXES.y),
      z: fieldGuide(records, SCATTER_AXES.z),
    },
    labels: [],
    description: '3D scatter plot',
  }
}

/** Gap between status bands, world units. */
const BAND_GAP = 0.6

/**
 * Mode 2 — one band per status along X. Inside a band, X still encodes distance (log), so
 * each band is a small scatter plot that can be compared side by side.
 */
function statusLayout(records: readonly Delivery[]): Layout {
  const bands = DELIVERY_STATUSES.length
  const bandWidth = (SCENE_SIZE - BAND_GAP * (bands - 1)) / bands
  const bandStart = (b: number) => -SCENE_HALF + b * (bandWidth + BAND_GAP)
  const bandIndex = new Map(DELIVERY_STATUSES.map((s, i) => [s, i]))

  const distanceAxis: AxisConfig = { field: 'distance', scale: 'log' }
  const domain = resolveAxisDomain(records, distanceAxis)
  const inBand = createScale([domain.min, domain.max], [0, bandWidth], {
    clampOutput: true,
    type: 'log',
  })
  const sy = fieldScale(records, SCATTER_AXES.y)
  const sz = fieldScale(records, SCATTER_AXES.z)

  const positions = new Float32Array(records.length * 3)
  for (let i = 0; i < records.length; i++) {
    const r = records[i]!
    positions[i * 3] = bandStart(bandIndex.get(r.status) ?? 0) + inBand(r.distance)
    positions[i * 3 + 1] = sy(r.deliveryTime)
    positions[i * 3 + 2] = sz(r.price)
  }

  return {
    mode: 'status',
    positions,
    axes: {
      x: { label: 'Status · distance (km, log)', ticks: [] },
      y: fieldGuide(records, SCATTER_AXES.y),
      z: fieldGuide(records, SCATTER_AXES.z),
    },
    labels: DELIVERY_STATUSES.map((s, b) => ({
      text: s.charAt(0).toUpperCase() + s.slice(1),
      // Along the X axis line, where tick labels sit in other modes.
      position: [bandStart(b) + bandWidth / 2, -SCENE_HALF - 0.35, -SCENE_HALF - 0.6],
    })),
    description: '3D scatter plot grouped by status',
  }
}

/** Cities with at least this weight get a label on the map. */
const MAP_LABEL_MIN_WEIGHT = 4
const DEGREE_PADDING = 0.5

const formatLongitude = (v: number) => `${Math.abs(v)}°${v < 0 ? 'W' : 'E'}`
const formatLatitude = (v: number) => `${Math.abs(v)}°${v < 0 ? 'S' : 'N'}`

/**
 * Mode 3 — destination on the ground plane, price (log) as height.
 *
 * Equirectangular projection around the mean latitude, keeping east–west and north–south
 * distances in proportion: longitude → X (east to +X), latitude → Z (north to −Z, away
 * from the default camera). Swapping the axes, as a literal "latitude → X" would, mirrors
 * and rotates the map.
 */
function geographicLayout(records: readonly Delivery[]): Layout {
  const [lonMin, lonMax] = extent(records, (r) => r.longitude)
  const [latMin, latMax] = extent(records, (r) => r.latitude)
  const lonMid = (lonMin + lonMax) / 2
  const latMid = (latMin + latMax) / 2
  const k = Math.cos((latMid * Math.PI) / 180)
  const span = Math.max(
    (lonMax - lonMin + 2 * DEGREE_PADDING) * k,
    latMax - latMin + 2 * DEGREE_PADDING,
    1e-6,
  )
  const unitsPerDegree = SCENE_SIZE / span
  const toX = (lon: number) => (lon - lonMid) * k * unitsPerDegree
  const toZ = (lat: number) => -(lat - latMid) * unitsPerDegree
  const sy = fieldScale(records, SCATTER_AXES.z)

  const positions = new Float32Array(records.length * 3)
  for (let i = 0; i < records.length; i++) {
    const r = records[i]!
    positions[i * 3] = toX(r.longitude)
    positions[i * 3 + 1] = sy(r.price)
    positions[i * 3 + 2] = toZ(r.latitude)
  }

  const lonTicks = linearTicks(lonMin, lonMax, 5)
  const latTicks = linearTicks(latMin, latMax, 4)

  const present = new Set(records.map((r) => r.city))
  const labels = CITIES.filter((c) => c.weight >= MAP_LABEL_MIN_WEIGHT && present.has(c.name)).map(
    (c): SceneLabel => ({
      text: c.name,
      position: [toX(c.longitude), -SCENE_HALF + 0.05, toZ(c.latitude) + 0.3],
    }),
  )

  return {
    mode: 'geographic',
    positions,
    axes: {
      x: guide('Longitude (°)', toX, lonTicks, formatLongitude),
      y: fieldGuide(records, SCATTER_AXES.z),
      z: guide('Latitude (°)', toZ, latTicks, formatLatitude),
    },
    labels,
    description: '3D map',
  }
}

/** Mode 4 — creation time on X (linear), price (log) on Y, distance (log) on Z. */
function timeLayout(records: readonly Delivery[]): Layout {
  const times = getTimestamps(records)
  let min = Infinity
  let max = -Infinity
  for (let i = 0; i < times.length; i++) {
    if (times[i]! < min) min = times[i]!
    if (times[i]! > max) max = times[i]!
  }
  if (times.length === 0) min = max = 0
  const sx = createScale([min, max], [-SCENE_HALF, SCENE_HALF], { clampOutput: true })
  const yAxis: AxisConfig = { field: 'price', scale: 'log' }
  const zAxis: AxisConfig = { field: 'distance', scale: 'log' }
  const sy = fieldScale(records, yAxis)
  const sz = fieldScale(records, zAxis)

  const positions = new Float32Array(records.length * 3)
  for (let i = 0; i < records.length; i++) {
    const r = records[i]!
    positions[i * 3] = sx(times[i]!)
    positions[i * 3 + 1] = sy(r.price)
    positions[i * 3 + 2] = sz(r.distance)
  }

  return {
    mode: 'time',
    positions,
    axes: {
      x: guide('Created (UTC)', sx, timeTicks(min, max), formatShortDate),
      y: fieldGuide(records, yAxis),
      z: fieldGuide(records, zAxis),
    },
    labels: [],
    description: '3D timeline',
  }
}

export function buildLayout(records: readonly Delivery[], mode: VisualizationMode): Layout {
  switch (mode) {
    case 'scatter':
      return scatterLayout(records)
    case 'status':
      return statusLayout(records)
    case 'geographic':
      return geographicLayout(records)
    case 'time':
      return timeLayout(records)
  }
}

// Layouts depend only on the dataset and the mode, so switching back is instant.
const cache = new WeakMap<readonly Delivery[], Map<VisualizationMode, Layout>>()

export function getLayout(records: readonly Delivery[], mode: VisualizationMode): Layout {
  let byMode = cache.get(records)
  if (!byMode) cache.set(records, (byMode = new Map()))
  let layout = byMode.get(mode)
  if (!layout) {
    const started = performance.now()
    layout = buildLayout(records, mode)
    renderStats.bufferBuildMs = performance.now() - started
    byMode.set(mode, layout)
  }
  return layout
}

/** Plain-language axis list for screen readers: "Distance (km, log) on X, …". */
export function describeAxes(layout: Layout): string {
  return (['x', 'y', 'z'] as const)
    .map((k) => `${layout.axes[k].label} on ${k.toUpperCase()}`)
    .join(', ')
}
