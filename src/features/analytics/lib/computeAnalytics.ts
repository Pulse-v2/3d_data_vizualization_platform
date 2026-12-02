import { DELIVERY_STATUSES, type Delivery, type DeliveryStatus } from '@/domain/delivery'
import type { Analytics, ScatterPoint } from '@/domain/statistics'
import { getTimestamps } from '@/domain/timestamps'

const DAY_MS = 86_400_000
/** 1970-01-01 was a Thursday; shifting by 3 days makes week boundaries fall on Mondays. */
const MONDAY_OFFSET_DAYS = 3

export const SCATTER_SAMPLE_SIZE = 1_500

/** Lower edges (km) of the distance bands; the last band is open-ended. */
export const DISTANCE_BAND_EDGES = [0, 100, 250, 500, 1_000, 2_000] as const

const bandOf = (distance: number) => {
  let band = 0
  while (band + 1 < DISTANCE_BAND_EDGES.length && distance >= DISTANCE_BAND_EDGES[band + 1]!) band++
  return band
}

/** Monday-based week number (UTC) of an epoch-ms timestamp. */
export const weekIndexOf = (time: number) =>
  Math.floor((Math.floor(time / DAY_MS) + MONDAY_OFFSET_DAYS) / 7)

/** Epoch ms of the Monday 00:00 UTC that starts week `index`. */
export const weekStartOf = (index: number) => (index * 7 - MONDAY_OFFSET_DAYS) * DAY_MS

// `createdAt` never changes for a loaded dataset — so the week of each record is computed once.
const weekCache = new WeakMap<readonly Delivery[], Int32Array>()
function getWeekIndices(records: readonly Delivery[]): Int32Array {
  let weeks = weekCache.get(records)
  if (!weeks) {
    const times = getTimestamps(records)
    weeks = new Int32Array(records.length)
    for (let i = 0; i < records.length; i++) weeks[i] = weekIndexOf(times[i]!)
    weekCache.set(records, weeks)
  }
  return weeks
}

/**
 * Aggregates everything the analytics section shows, in a single pass over the records
 * that pass the filter `mask` (one byte per record, as produced by `applyFilters`).
 * The 3D view consumes the very same mask, so charts and points always agree.
 */
export function computeAnalytics(
  records: readonly Delivery[],
  mask: Uint8Array,
  { sampleSize = SCATTER_SAMPLE_SIZE }: { sampleSize?: number } = {},
): Analytics {
  const weeks = getWeekIndices(records)

  let firstWeek = Infinity
  let lastWeek = -Infinity
  for (let i = 0; i < weeks.length; i++) {
    const w = weeks[i]!
    if (w < firstWeek) firstWeek = w
    if (w > lastWeek) lastWeek = w
  }
  const weekCounts = new Uint32Array(records.length > 0 ? lastWeek - firstWeek + 1 : 0)

  const statusCounts: Record<DeliveryStatus, number> = { completed: 0, pending: 0, cancelled: 0 }
  const bandCounts = new Uint32Array(DISTANCE_BAND_EDGES.length)
  const bandPrices = new Float64Array(DISTANCE_BAND_EDGES.length)
  const countries = new Map<string, { sum: number; count: number }>()
  let count = 0
  let distanceSum = 0
  let timeSum = 0
  let priceSum = 0

  for (let i = 0; i < records.length; i++) {
    if (mask[i] !== 1) continue
    const r = records[i]!
    count++
    distanceSum += r.distance
    timeSum += r.deliveryTime
    priceSum += r.price
    statusCounts[r.status]++
    weekCounts[weeks[i]! - firstWeek]!++
    const band = bandOf(r.distance)
    bandCounts[band]!++
    bandPrices[band]! += r.price
    const c = countries.get(r.country)
    if (c) {
      c.sum += r.price
      c.count++
    } else {
      countries.set(r.country, { sum: r.price, count: 1 })
    }
  }

  // Second, cheap pass: every `step`-th visible record, so the sample spans the whole set.
  const scatterSample: ScatterPoint[] = []
  if (count > 0) {
    const step = Math.max(1, Math.ceil(count / sampleSize))
    let seen = 0
    for (let i = 0; i < records.length && scatterSample.length < sampleSize; i++) {
      if (mask[i] !== 1) continue
      if (seen++ % step !== 0) continue
      const r = records[i]!
      scatterSample.push({ id: r.id, distance: r.distance, price: r.price, status: r.status })
    }
  }

  const mean = (sum: number) => (count > 0 ? sum / count : null)

  return {
    statistics: {
      count,
      avgDistance: mean(distanceSum),
      avgDeliveryTime: mean(timeSum),
      avgPrice: mean(priceSum),
      completionRate: count > 0 ? statusCounts.completed / count : null,
    },
    byStatus: DELIVERY_STATUSES.map((status) => ({ status, count: statusCounts[status] })),
    priceByCountry: [...countries]
      .map(([country, { sum, count: n }]) => ({ country, avgPrice: sum / n, count: n }))
      .sort((a, b) => b.avgPrice - a.avgPrice),
    distanceBands: DISTANCE_BAND_EDGES.map((from, b) => ({
      from,
      to: DISTANCE_BAND_EDGES[b + 1] ?? null,
      count: bandCounts[b]!,
      avgPrice: bandCounts[b]! > 0 ? bandPrices[b]! / bandCounts[b]! : null,
    })),
    perWeek: Array.from(weekCounts, (n, k) => ({
      weekStart: weekStartOf(firstWeek + k),
      count: n,
    })),
    scatterSample,
  }
}
