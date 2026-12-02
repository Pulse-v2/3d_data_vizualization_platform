import type { Delivery } from '@/domain/delivery'
import { DEFAULT_FILTERS, type FilterState } from '@/domain/filters'
import { computeAnalytics } from '@/features/analytics/lib/computeAnalytics'
import { applyFilters } from '@/features/filters/lib/applyFilters'
import { buildClusters } from '@/features/visualization/lib/clustering'
import { buildColorScheme } from '@/features/visualization/lib/colorModes'
import { buildLayout } from '@/features/visualization/lib/layouts'
import { AttributeTransition } from '@/features/visualization/lib/transitions'
import { timeIt } from './stats'

/** A typical multi-field filter: one status, one vehicle, a price range. */
export const BENCHMARK_FILTERS: FilterState = {
  ...DEFAULT_FILTERS,
  status: 'completed',
  vehicle: 'van',
  ranges: { ...DEFAULT_FILTERS.ranges, price: { min: 20, max: 800 } },
}

/** The data → GPU pipeline steps, in table order. */
export const CPU_STEPS = [
  { id: 'layout-scatter', label: 'Layout · scatter', detail: 'records → positions' },
  { id: 'layout-map', label: 'Layout · map', detail: 'projection + ticks' },
  { id: 'layout-time', label: 'Layout · timeline', detail: 'cached timestamps' },
  { id: 'color-status', label: 'Colours · status', detail: 'categorical' },
  { id: 'color-price', label: 'Colours · price', detail: 'quantile bins (sort)' },
  { id: 'filter', label: 'Apply filters', detail: 'status + vehicle + price range' },
  { id: 'analytics', label: 'Analytics', detail: 'one pass over the mask' },
  { id: 'clusters-8', label: 'Clusters · 8³', detail: 'grid aggregation' },
  { id: 'clusters-32', label: 'Clusters · 32³', detail: 'grid aggregation' },
  { id: 'retarget', label: 'Interrupt a transition', detail: 'bake on-screen positions' },
] as const

export type CpuStepId = (typeof CPU_STEPS)[number]['id']

/**
 * A runner per step, each calling the production function directly (not through the
 * caches the app uses), so every run measures the real work.
 */
export function cpuRunners(records: readonly Delivery[]): Record<CpuStepId, () => unknown> {
  const scatter = buildLayout(records, 'scatter').positions
  const map = buildLayout(records, 'geographic').positions
  const status = buildColorScheme(records, 'status')
  const { mask } = applyFilters(records, BENCHMARK_FILTERS)
  const transition = new AttributeTransition(scatter, 3, true)
  const clusters = (divisions: number) => () =>
    buildClusters({
      positions: scatter,
      visibility: mask,
      keys: status.keys,
      palette: status.palette,
      divisions,
    })

  return {
    'layout-scatter': () => buildLayout(records, 'scatter'),
    'layout-map': () => buildLayout(records, 'geographic'),
    'layout-time': () => buildLayout(records, 'time'),
    'color-status': () => buildColorScheme(records, 'status'),
    'color-price': () => buildColorScheme(records, 'price'),
    filter: () => applyFilters(records, BENCHMARK_FILTERS),
    analytics: () => computeAnalytics(records, mask),
    'clusters-8': clusters(8),
    'clusters-32': clusters(32),
    retarget: () => {
      transition.retarget(map, true)
      transition.advance(0.3, 0.9)
      transition.retarget(scatter, true)
      transition.advance(0.3, 0.9)
    },
  }
}

export async function runCpuSuite(
  records: readonly Delivery[],
  onStep?: (label: string) => void,
): Promise<Partial<Record<CpuStepId, number>>> {
  const runners = cpuRunners(records)
  const results: Partial<Record<CpuStepId, number>> = {}
  for (const step of CPU_STEPS) {
    onStep?.(step.label)
    results[step.id] = await timeIt(runners[step.id])
  }
  return results
}
