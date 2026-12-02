/**
 * Mutable, non-reactive performance counters written by the renderer and read by the
 * dev stats overlay. Kept outside React state so measuring never causes re-renders.
 */
export const renderStats = {
  /** Last layout (positions) build time, ms. Layouts are cached per dataset and mode. */
  bufferBuildMs: 0,
  /** Last colour scheme build time, ms. Cached per dataset and colour mode. */
  colorBuildMs: 0,
  /** Last clustering pass, ms (runs when the filter mask or cluster level changes). */
  clusterBuildMs: 0,
  /** Moving average of main-thread time spent issuing a pick (render + async readback), ms. */
  pickMs: 0,
  /** Moving average of time until the picked pixel is available, ms. */
  pickLatencyMs: 0,
  pickCount: 0,
}

const ema = (prev: number, next: number, first: boolean) => (first ? next : prev * 0.9 + next * 0.1)

export function recordPick(blockingMs: number, latencyMs: number) {
  renderStats.pickCount++
  const first = renderStats.pickCount === 1
  renderStats.pickMs = ema(renderStats.pickMs, blockingMs, first)
  renderStats.pickLatencyMs = ema(renderStats.pickLatencyMs, latencyMs, first)
}

export function resetPickStats() {
  renderStats.pickMs = 0
  renderStats.pickLatencyMs = 0
  renderStats.pickCount = 0
}
