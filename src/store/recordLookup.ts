import type { Delivery } from '@/domain/delivery'
import { useDatasetStore } from './datasetStore'

// One id → index map per records array. Records are immutable and replaced wholesale on
// load, so the array reference is a safe cache key; old maps are garbage-collected with it.
const cache = new WeakMap<readonly Delivery[], ReadonlyMap<string, number>>()

export function getIdIndex(records: readonly Delivery[]): ReadonlyMap<string, number> {
  let index = cache.get(records)
  if (!index) {
    index = new Map(records.map((r, i) => [r.id, i]))
    cache.set(records, index)
  }
  return index
}

export function findRecord(records: readonly Delivery[], id: string | null): Delivery | null {
  if (id === null) return null
  const i = getIdIndex(records).get(id)
  return i === undefined ? null : (records[i] ?? null)
}

/** The current dataset's record with this id, or `null`. Re-renders only when the result changes. */
export function useDeliveryById(id: string | null): Delivery | null {
  return useDatasetStore((s) => (s.dataset ? findRecord(s.dataset.records, id) : null))
}
