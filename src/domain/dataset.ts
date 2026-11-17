import type { Delivery } from './delivery'

export const DATASET_IDS = ['logistics', 'sales', 'users'] as const
export type DatasetId = (typeof DATASET_IDS)[number]

export const DATASET_SIZES = [1_000, 10_000, 50_000, 100_000] as const
export type DatasetSize = (typeof DATASET_SIZES)[number]

export type DatasetLoadOptions = {
  size: DatasetSize
  seed: number
}

/**
 * Describes a dataset source. The rest of the app talks to datasets only through
 * this interface, so the generated logistics data can later be swapped for an API.
 */
export interface DatasetAdapter<TRecord> {
  id: DatasetId
  label: string
  description: string
  /** `false` for datasets that are listed but not implemented yet. */
  available: boolean
  load(options: DatasetLoadOptions): Promise<TRecord[]>
}

/** A loaded dataset together with load metadata. */
export type Dataset = {
  id: DatasetId
  records: readonly Delivery[]
  options: DatasetLoadOptions
  /** Wall-clock milliseconds spent producing the records (measured, not estimated). */
  loadTimeMs: number
}

export const isDatasetSize = (value: number): value is DatasetSize =>
  (DATASET_SIZES as readonly number[]).includes(value)
