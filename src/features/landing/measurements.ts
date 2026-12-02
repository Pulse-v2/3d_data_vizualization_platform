/**
 * Results of `npm run benchmark` (and `-- --software`) on the production build, copied from
 * the README's Performance section. Measured, not estimated: update both together after a
 * new run.
 */
export const MEASURED_ON = {
  date: '2 Dec 2026',
  machine: 'Windows, Chromium 158, 16 threads, canvas 1120 × 420 at DPR 1',
  gpu: 'NVIDIA GeForce RTX 4070',
} as const

export const SIZES = ['10,000', '50,000', '100,000'] as const

export interface MeasuredRow {
  label: string
  detail: string
  values: readonly [string, string, string]
}

export const PIPELINE: readonly MeasuredRow[] = [
  {
    label: 'Generate dataset',
    detail: 'in a Web Worker, wall-clock',
    values: ['79 ms', '388 ms', '798 ms'],
  },
  {
    label: 'Build a layout',
    detail: 'scatter positions, cached per mode',
    values: ['1.5 ms', '16 ms', '36 ms'],
  },
  {
    label: 'Apply filters',
    detail: 'records → visibility mask',
    values: ['0.3 ms', '2.2 ms', '5.1 ms'],
  },
  {
    label: 'Analytics',
    detail: 'one pass for cards and charts',
    values: ['1.0 ms', '5.7 ms', '11 ms'],
  },
]

export const FRAMES: readonly MeasuredRow[] = [
  {
    label: 'GPU time per frame',
    detail: 'RTX 4070, while orbiting',
    values: ['0.02 ms', '0.08 ms', '0.09 ms'],
  },
  {
    label: 'GPU time per frame',
    detail: 'no GPU (SwiftShader), all points',
    values: ['10.8 ms', '22.5 ms', '40.8 ms'],
  },
  {
    label: 'GPU time per frame',
    detail: 'no GPU (SwiftShader), clusters',
    values: ['6.5 ms', '6.7 ms', '5.9 ms'],
  },
]

/** Before/after numbers from profiling fixes (README → "What was found and fixed"). */
export const FIXES = [
  {
    value: '0.2 ms',
    before: '6.9 ms',
    label: 'per pick at 100k',
    detail: 'GPU picking read back asynchronously instead of a blocking readPixels',
  },
  {
    value: '< 50 ms',
    before: '250–300 ms',
    label: 'longest task per filter change at 100k',
    detail: 'charts memoized; the 1,500-dot scatter drawn on one canvas',
  },
  {
    value: '≈250 ms',
    before: '752 ms',
    label: 'longest task while loading 100k',
    detail: 'generation and date parsing moved to a Web Worker',
  },
] as const
