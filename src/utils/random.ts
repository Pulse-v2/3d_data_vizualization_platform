/** A seeded pseudo-random generator returning floats in `[0, 1)`. */
export type Random = () => number

/**
 * Mulberry32 — a tiny, fast, deterministic PRNG. Good enough for demo data;
 * not suitable for anything security-related.
 */
export function createRandom(seed: number): Random {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function randomBetween(random: Random, min: number, max: number): number {
  return min + random() * (max - min)
}

export function randomItem<T>(random: Random, items: readonly T[]): T {
  const item = items[Math.floor(random() * items.length)]
  if (item === undefined) throw new Error('randomItem: empty list')
  return item
}

/** Picks a key from a `{ key: weight }` map proportionally to its weight. */
export function randomWeighted<K extends string>(random: Random, weights: Record<K, number>): K {
  const entries = Object.entries(weights) as [K, number][]
  const total = entries.reduce((sum, [, w]) => sum + w, 0)
  let roll = random() * total
  for (const [key, weight] of entries) {
    roll -= weight
    if (roll < 0) return key
  }
  const last = entries[entries.length - 1]
  if (!last) throw new Error('randomWeighted: empty weights')
  return last[0]
}

/**
 * Approximately normal noise with mean 0 and sd 1: the sum of 6 uniforms has
 * variance 6/12 = 0.5, so it is scaled by √2. Bounded to roughly ±4.24.
 */
export function randomNormal(random: Random): number {
  return (random() + random() + random() + random() + random() + random() - 3) * Math.SQRT2
}
