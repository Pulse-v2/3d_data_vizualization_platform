import type { Delivery } from './delivery'

// Parsing 100k ISO strings costs more than most passes over the data, and `createdAt`
// never changes for a loaded dataset — so every record's timestamp is parsed once.
const cache = new WeakMap<readonly Delivery[], Float64Array>()

/** `createdAt` of every record as epoch ms, cached per records array. */
export function getTimestamps(records: readonly Delivery[]): Float64Array {
  let times = cache.get(records)
  if (!times) {
    times = new Float64Array(records.length)
    for (let i = 0; i < records.length; i++) times[i] = Date.parse(records[i]!.createdAt)
    cache.set(records, times)
  }
  return times
}

/**
 * Seeds the cache with timestamps computed elsewhere (e.g. by the generator worker, which
 * already has them as numbers), sparing 100k `Date.parse` calls on the main thread.
 */
export function primeTimestamps(records: readonly Delivery[], times: Float64Array): void {
  if (times.length === records.length) cache.set(records, times)
}
