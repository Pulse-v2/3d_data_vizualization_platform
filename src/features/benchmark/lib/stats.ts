export type Summary = { median: number; p95: number; max: number; mean: number; count: number }

/** Value at quantile `q` (0–1) of an ascending array, nearest-rank. */
export function quantile(sorted: readonly number[], q: number): number {
  if (sorted.length === 0) return NaN
  const rank = Math.ceil(q * sorted.length) - 1
  return sorted[Math.min(sorted.length - 1, Math.max(0, rank))]!
}

export function summarize(samples: readonly number[]): Summary {
  const sorted = [...samples].sort((a, b) => a - b)
  const sum = sorted.reduce((s, v) => s + v, 0)
  return {
    median: quantile(sorted, 0.5),
    p95: quantile(sorted, 0.95),
    max: sorted.at(-1) ?? NaN,
    mean: sorted.length ? sum / sorted.length : NaN,
    count: sorted.length,
  }
}

/** Runs `fn` once to warm up, then `runs` times; returns the median duration in ms. */
export async function timeIt(fn: () => unknown, runs = 5): Promise<number> {
  fn()
  const times: number[] = []
  for (let i = 0; i < runs; i++) {
    const started = performance.now()
    fn()
    times.push(performance.now() - started)
    // Let the page breathe between runs (progress text, spinner).
    await new Promise((resolve) => setTimeout(resolve, 0))
  }
  return summarize(times).median
}
