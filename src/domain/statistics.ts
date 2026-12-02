import type { DeliveryStatus } from './delivery'

/** Headline numbers for the records that pass the current filters. */
export type DeliveryStatistics = {
  count: number
  /** Means are `null` when there are no records. */
  avgDistance: number | null
  avgDeliveryTime: number | null
  avgPrice: number | null
  /** Share of deliveries with status `completed`, 0–1. */
  completionRate: number | null
}

export type StatusCount = { status: DeliveryStatus; count: number }

export type CountryPrice = { country: string; avgPrice: number; count: number }

export type WeeklyCount = {
  /** Monday 00:00 UTC that starts the week (epoch ms). */
  weekStart: number
  count: number
}

export type ScatterPoint = {
  id: string
  distance: number
  price: number
  status: DeliveryStatus
}

export type DistanceBand = {
  /** Inclusive lower bound, km. */
  from: number
  /** Exclusive upper bound, km; `null` = open-ended. */
  to: number | null
  count: number
  avgPrice: number | null
}

export type Analytics = {
  statistics: DeliveryStatistics
  byStatus: StatusCount[]
  /** Sorted by average price, highest first. Countries with no visible records are omitted. */
  priceByCountry: CountryPrice[]
  /** Every week between the first and last record of the dataset, zero-filled. */
  perWeek: WeeklyCount[]
  /** Average price per distance band — the table twin of the distance/price scatter. */
  distanceBands: DistanceBand[]
  /** Evenly spaced sample of the visible records (charts can't draw 100k SVG nodes). */
  scatterSample: ScatterPoint[]
}
