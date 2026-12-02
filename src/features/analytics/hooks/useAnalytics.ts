import { useDeferredValue } from 'react'
import type { Delivery } from '@/domain/delivery'
import type { Analytics } from '@/domain/statistics'
import { useDatasetStore } from '@/store/datasetStore'
import { useFilterResult } from '@/store/filterStore'
import { computeAnalytics } from '../lib/computeAnalytics'

// A mask belongs to exactly one (records, filters) pair and is never mutated, so it is a
// safe cache key: metric cards and every chart share one aggregation per filter change.
const cache = new WeakMap<Uint8Array, { records: readonly Delivery[]; analytics: Analytics }>()

function getAnalytics(records: readonly Delivery[], mask: Uint8Array): Analytics {
  const hit = cache.get(mask)
  if (hit && hit.records === records) return hit.analytics
  const analytics = computeAnalytics(records, mask)
  cache.set(mask, { records, analytics })
  return analytics
}

const EMPTY: readonly Delivery[] = []

/**
 * Analytics for the current filters. The input is deferred, so dragging a filter slider
 * keeps the 3D view and the slider at full speed while charts catch up in the background.
 */
export function useAnalytics(): { analytics: Analytics; total: number; stale: boolean } {
  const records = useDatasetStore((s) => s.dataset?.records ?? EMPTY)
  const { mask } = useFilterResult()
  // Deferred separately (stable references); both update in the same background render.
  const deferredRecords = useDeferredValue(records)
  const deferredMask = useDeferredValue(mask)
  return {
    analytics: getAnalytics(deferredRecords, deferredMask),
    total: deferredRecords.length,
    stale: deferredMask !== mask,
  }
}
