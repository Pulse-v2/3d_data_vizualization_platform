import type { Delivery } from '@/domain/delivery'

export const SEARCH_FIELDS = ['id', 'customer', 'city', 'country'] as const
export type SearchField = (typeof SEARCH_FIELDS)[number]

export type SearchMatch = {
  index: number
  record: Delivery
  /** The field that matched best; shown so the user knows why a result is listed. */
  field: SearchField
}

export type SearchResult = { matches: SearchMatch[]; total: number }

/** Shortest query that searches; one character would match most of the dataset. */
export const MIN_QUERY_LENGTH = 2
export const DEFAULT_LIMIT = 8

/** Lower case, accents removed: "Zürich" and "zurich" match. */
export function normalize(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()
}

type IndexedRecord = {
  id: string
  customer: string
  city: string
  originCity: string
  country: string
}

// Normalizing 100k × 5 strings per keystroke would dominate the search; do it once per dataset.
const indexCache = new WeakMap<readonly Delivery[], IndexedRecord[]>()

function getIndex(records: readonly Delivery[]): IndexedRecord[] {
  let index = indexCache.get(records)
  if (!index) {
    index = records.map((r) => ({
      id: normalize(r.id),
      customer: normalize(r.customer),
      city: normalize(r.city),
      originCity: normalize(r.originCity),
      country: normalize(r.country),
    }))
    indexCache.set(records, index)
  }
  return index
}

/** Lower is better. Exact > starts with > a word starts with > contains anywhere. */
function rank(value: string, query: string): number {
  if (value === query) return 0
  if (value.startsWith(query)) return 1
  if (value.includes(` ${query}`) || value.includes(`-${query}`)) return 2
  if (value.includes(query)) return 3
  return Infinity
}

/**
 * Finds deliveries by id, customer, city (destination or origin) or country. Results are
 * ordered by match quality, then field (id first), then dataset order; `total` counts every
 * match so the UI can say how many more there are.
 */
export function searchDeliveries(
  records: readonly Delivery[],
  query: string,
  limit = DEFAULT_LIMIT,
): SearchResult {
  const q = normalize(query)
  if (q.length < MIN_QUERY_LENGTH) return { matches: [], total: 0 }

  const index = getIndex(records)
  const hits: { index: number; score: number; field: SearchField }[] = []
  for (let i = 0; i < index.length; i++) {
    const r = index[i]!
    const candidates: [SearchField, number][] = [
      ['id', rank(r.id, q)],
      ['customer', rank(r.customer, q)],
      ['city', Math.min(rank(r.city, q), rank(r.originCity, q))],
      ['country', rank(r.country, q)],
    ]
    let best: [SearchField, number] | null = null
    for (const c of candidates) if (c[1] !== Infinity && (!best || c[1] < best[1])) best = c
    // Field order breaks ties: an id match outranks a country match of the same quality.
    if (best)
      hits.push({ index: i, field: best[0], score: best[1] * 4 + SEARCH_FIELDS.indexOf(best[0]) })
  }

  hits.sort((a, b) => a.score - b.score || a.index - b.index)
  return {
    total: hits.length,
    matches: hits
      .slice(0, limit)
      .map((h) => ({ index: h.index, record: records[h.index]!, field: h.field })),
  }
}
