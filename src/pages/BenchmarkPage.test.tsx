import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { generateInWorker } from '@/data/generateInWorker'
import type * as CpuSuite from '@/features/benchmark/lib/cpuSuite'
import { makeDelivery } from '@/test/helpers'
import BenchmarkPage from './BenchmarkPage'

// The run itself is orchestration: every measuring function is replaced by a fast fake
// with known results, so this test checks sequencing and the report. Real measurements
// run in the Playwright suite.
vi.mock('@/data/generateInWorker', () => ({
  generateInWorker: vi.fn(async (size: number) => [makeDelivery({ id: `size-${size}` })]),
}))
vi.mock('@/features/benchmark/lib/cpuSuite', async (importOriginal) => {
  const actual = await importOriginal<typeof CpuSuite>()
  return {
    ...actual,
    runCpuSuite: vi.fn(async () =>
      Object.fromEntries(actual.CPU_STEPS.map((s, i) => [s.id, i + 0.5])),
    ),
  }
})
vi.mock('@/features/benchmark/lib/frameSampler', () => ({
  sampleFrames: vi.fn(async () => ({
    fps: 60,
    frameMs: 16.7,
    p95Ms: 17.2,
    cpuMs: 0.3,
    cpuP95Ms: 0.5,
    gpuMs: 0.12,
    longestTaskMs: 0,
    frames: 120,
  })),
}))
vi.mock('@/features/benchmark/components/BenchmarkScene', () => ({
  BenchmarkScene: ({ scenario }: { scenario: string | null }) => (
    <div data-testid="scene" data-scenario={scenario ?? ''} />
  ),
}))

beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }))
afterEach(() => {
  vi.useRealTimers()
  delete window.__benchmark
})

describe('BenchmarkPage', () => {
  it('runs the selected sizes and reports pipeline and rendering results', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(
      <MemoryRouter>
        <BenchmarkPage />
      </MemoryRouter>,
    )
    expect(screen.getByText('The scene appears here while the benchmark runs.')).toBeVisible()

    await user.click(screen.getByRole('radio', { name: '10k only' }))
    await user.click(screen.getByRole('button', { name: 'Run benchmark' }))
    expect(screen.getByRole('button', { name: 'Running…' })).toBeDisabled()

    // Warm-up, sampling and settle delays are timers: run them all.
    await vi.runAllTimersAsync()
    expect(await screen.findByText('Done.')).toBeInTheDocument()
    expect(generateInWorker).toHaveBeenCalledExactlyOnceWith(10_000, 42)

    const pipeline = screen.getByTestId('pipeline-table')
    expect(
      within(pipeline)
        .getAllByRole('columnheader')
        .map((c) => c.textContent),
    ).toEqual(['Step', '10,000'])
    expect(within(pipeline).getByRole('row', { name: /Apply filters/ })).toHaveTextContent(
      '5.50 ms',
    )

    const renderTable = screen.getByTestId('render-table')
    expect(within(renderTable).getByRole('row', { name: /Layout morph/ })).toHaveTextContent(
      '0.3 ms CPU · 0.12 ms GPU',
    )
    expect(window.__benchmark?.results).toHaveLength(1)
    expect(window.__benchmark?.results[0]?.render.clusters?.fps).toBe(60)
    expect(screen.getByTestId('scene')).toHaveAttribute('data-scenario', '')
  })
})
