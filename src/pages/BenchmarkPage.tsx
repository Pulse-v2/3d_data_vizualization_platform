import { ArrowLeftIcon, CopyIcon, PlayIcon } from 'lucide-react'
import { lazy, Suspense, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Logo } from '@/components/layout/Logo'
import { SegmentedControl } from '@/components/SegmentedControl'
import { Button } from '@/components/ui/button'
import { generateInWorker } from '@/data/generateInWorker'
import type { Delivery } from '@/domain/delivery'
import { CPU_STEPS, runCpuSuite, type CpuStepId } from '@/features/benchmark/lib/cpuSuite'
import { sampleFrames, type FrameStats } from '@/features/benchmark/lib/frameSampler'
import {
  RENDER_SCENARIO_LABELS,
  RENDER_SCENARIOS,
  type RenderScenario,
} from '@/features/benchmark/lib/scenarios'
import { formatCompact, formatInteger } from '@/utils/format'

const BenchmarkScene = lazy(async () => ({
  default: (await import('@/features/benchmark/components/BenchmarkScene')).BenchmarkScene,
}))

const SIZES = [10_000, 50_000, 100_000] as const
const SEED = 42
const WARMUP_MS = 600
const SAMPLE_MS = 2_000

type SizeResult = {
  size: number
  generateMs: number
  cpu: Partial<Record<CpuStepId, number>>
  render: Partial<Record<RenderScenario, FrameStats>>
}

type Environment = {
  gpu: string
  devicePixelRatio: number
  canvas: string
  cores: number
  userAgent: string
}

export type BenchmarkReport = { environment: Environment; results: SizeResult[] }

declare global {
  interface Window {
    /** Set when a run finishes; read by automation to record results. */
    __benchmark?: BenchmarkReport
  }
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

function readEnvironment(canvas: HTMLElement | null): Environment {
  let gpu = 'unknown'
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    const info = gl?.getExtension('WEBGL_debug_renderer_info')
    if (gl && info) gpu = String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
  } catch {
    // Some browsers hide the renderer string.
  }
  const rect = canvas?.getBoundingClientRect()
  return {
    gpu,
    devicePixelRatio: window.devicePixelRatio,
    canvas: rect ? `${Math.round(rect.width)}×${Math.round(rect.height)} CSS px` : 'n/a',
    cores: navigator.hardwareConcurrency ?? 0,
    userAgent: navigator.userAgent,
  }
}

const ms = (v: number | undefined) =>
  v === undefined ? '—' : v < 10 ? `${v.toFixed(2)} ms` : `${formatInteger(v)} ms`

/** Per-frame CPU time: `performance.now()` is coarsened to 0.1 ms in browsers. */
const frameMs = (v: number) => `${v.toFixed(1)} ms`

function Th({ children }: { children: ReactNode }) {
  return (
    <th scope="col" className="px-3 py-2 text-right font-medium first:text-left">
      {children}
    </th>
  )
}

export default function BenchmarkPage() {
  const [mode, setMode] = useState<'all' | '10k' | '100k'>('all')
  const [running, setRunning] = useState(false)
  const [progress, setProgress] = useState('Not started.')
  const [records, setRecords] = useState<readonly Delivery[] | null>(null)
  const [scenario, setScenario] = useState<RenderScenario | null>(null)
  const [report, setReport] = useState<BenchmarkReport | null>(null)
  const [copied, setCopied] = useState(false)

  const sizes = mode === 'all' ? SIZES : mode === '10k' ? ([10_000] as const) : ([100_000] as const)

  async function run() {
    setRunning(true)
    setCopied(false)
    delete window.__benchmark
    const results: SizeResult[] = []
    const environment = readEnvironment(document.querySelector('[data-benchmark-canvas]'))
    try {
      for (const size of sizes) {
        const label = formatCompact(size)
        setProgress(`${label}: generating in a worker…`)
        const started = performance.now()
        const data = await generateInWorker(size, SEED)
        const generateMs = performance.now() - started
        setScenario(null)
        setRecords(data)
        // First frame: buffers uploaded, shaders compiled.
        await sleep(1_000)

        const cpu = await runCpuSuite(data, (step) => setProgress(`${label}: ${step}…`))
        const result: SizeResult = { size, generateMs, cpu, render: {} }
        results.push(result)
        setReport({ environment, results: [...results] })

        for (const s of RENDER_SCENARIOS) {
          setProgress(`${label}: rendering — ${RENDER_SCENARIO_LABELS[s].label}…`)
          setScenario(s)
          await sleep(WARMUP_MS)
          result.render[s] = await sampleFrames(SAMPLE_MS)
          setReport({ environment, results: [...results] })
        }
        setScenario(null)
      }
      const final = {
        environment: readEnvironment(document.querySelector('[data-benchmark-canvas]')),
        results,
      }
      setReport(final)
      window.__benchmark = final
      setProgress('Done.')
    } catch (err) {
      setProgress(`Failed: ${err instanceof Error ? err.message : String(err)}`)
    } finally {
      setScenario(null)
      setRunning(false)
    }
  }

  const results = report?.results ?? []

  return (
    <div className="flex min-h-full flex-col">
      <header className="flex h-14 shrink-0 items-center gap-3 border-b px-4">
        <Link to="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <Logo />
          VizSpace
        </Link>
        <span className="text-sm text-muted-foreground">/ Benchmark</span>
        <Button asChild variant="ghost" size="sm" className="ml-auto">
          <Link to="/dashboard">
            <ArrowLeftIcon />
            Dashboard
          </Link>
        </Button>
      </header>

      <main id="main" className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6">
        <title>Benchmark · VizSpace</title>
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">Performance benchmark</h1>
          <p className="max-w-3xl text-sm text-pretty text-muted-foreground">
            Generates the dataset at each size, times every step of the data → GPU pipeline with the
            production code (median of 5 runs), then measures {SAMPLE_MS / 1000} s of frames in each
            rendering scenario. Frame rate is capped by the display, so the cost of each frame is
            measured instead: main-thread time (every per-frame callback plus the render call, at
            the browser&apos;s 0.1 ms timer resolution) and, where the browser exposes timer
            queries, GPU time of the render pass.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <SegmentedControl
            label="Sizes"
            options={['all', '10k', '100k'] as const}
            labels={{ all: '10k · 50k · 100k', '10k': '10k only', '100k': '100k only' }}
            value={mode}
            onChange={setMode}
          />
          <Button onClick={() => void run()} disabled={running}>
            <PlayIcon />
            {running ? 'Running…' : 'Run benchmark'}
          </Button>
          <p role="status" className="text-sm text-muted-foreground" data-testid="benchmark-status">
            {progress}
          </p>
        </div>

        <div
          data-benchmark-canvas
          className="h-[420px] w-full overflow-hidden rounded-xl border bg-[#0d1117]"
        >
          {records ? (
            <Suspense fallback={null}>
              <BenchmarkScene records={records} scenario={scenario} />
            </Suspense>
          ) : (
            <p className="flex h-full items-center justify-center text-sm text-muted-foreground">
              The scene appears here while the benchmark runs.
            </p>
          )}
        </div>

        {report && (
          <>
            <section aria-labelledby="pipeline-title" className="flex flex-col gap-2">
              <h2 id="pipeline-title" className="text-sm font-medium">
                Data pipeline (main thread, median ms)
              </h2>
              <div className="overflow-x-auto rounded-xl border bg-card">
                <table className="w-full text-sm" data-testid="pipeline-table">
                  <thead className="text-muted-foreground">
                    <tr>
                      <Th>Step</Th>
                      {results.map((r) => (
                        <Th key={r.size}>{formatInteger(r.size)}</Th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="tabular-nums">
                    <tr className="border-t">
                      <th scope="row" className="px-3 py-2 text-left font-normal">
                        Generate dataset
                        <span className="block text-xs text-muted-foreground">
                          Web Worker, wall-clock (UI stays responsive)
                        </span>
                      </th>
                      {results.map((r) => (
                        <td key={r.size} className="px-3 py-2 text-right">
                          {ms(r.generateMs)}
                        </td>
                      ))}
                    </tr>
                    {CPU_STEPS.map((step) => (
                      <tr key={step.id} className="border-t">
                        <th scope="row" className="px-3 py-2 text-left font-normal">
                          {step.label}
                          <span className="block text-xs text-muted-foreground">{step.detail}</span>
                        </th>
                        {results.map((r) => (
                          <td key={r.size} className="px-3 py-2 text-right">
                            {ms(r.cpu[step.id])}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section aria-labelledby="render-title" className="flex flex-col gap-2">
              <h2 id="render-title" className="text-sm font-medium">
                Rendering (median work per frame; 16.7 ms is the budget at 60 Hz)
              </h2>
              <div className="overflow-x-auto rounded-xl border bg-card">
                <table className="w-full text-sm" data-testid="render-table">
                  <thead className="text-muted-foreground">
                    <tr>
                      <Th>Scenario</Th>
                      {results.map((r) => (
                        <Th key={r.size}>{formatInteger(r.size)}</Th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="tabular-nums">
                    {RENDER_SCENARIOS.map((s) => (
                      <tr key={s} className="border-t">
                        <th scope="row" className="px-3 py-2 text-left font-normal">
                          {RENDER_SCENARIO_LABELS[s].label}
                          <span className="block text-xs text-muted-foreground">
                            {RENDER_SCENARIO_LABELS[s].detail}
                          </span>
                        </th>
                        {results.map((r) => {
                          const f = r.render[s]
                          return (
                            <td key={r.size} className="px-3 py-2 text-right whitespace-nowrap">
                              {f ? (
                                <>
                                  <span className="font-medium">
                                    {frameMs(f.cpuMs)} CPU
                                    {f.gpuMs !== null && ` · ${f.gpuMs.toFixed(2)} ms GPU`}
                                  </span>
                                  <span className="block text-xs text-muted-foreground">
                                    {Math.round(f.fps)} fps · p95 CPU {frameMs(f.cpuP95Ms)} ·{' '}
                                    {f.longestTaskMs
                                      ? `longest task ${Math.round(f.longestTaskMs)} ms`
                                      : 'no long tasks'}
                                  </span>
                                </>
                              ) : (
                                '—'
                              )}
                            </td>
                          )
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section aria-labelledby="env-title" className="flex flex-col gap-2">
              <div className="flex items-center gap-3">
                <h2 id="env-title" className="text-sm font-medium">
                  Environment
                </h2>
                <Button
                  variant="outline"
                  size="xs"
                  disabled={running}
                  onClick={() => {
                    void navigator.clipboard
                      ?.writeText(JSON.stringify(report, null, 2))
                      .then(() => setCopied(true))
                  }}
                >
                  <CopyIcon />
                  {copied ? 'Copied' : 'Copy results as JSON'}
                </Button>
              </div>
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                <dt className="text-muted-foreground">GPU</dt>
                <dd>{report.environment.gpu}</dd>
                <dt className="text-muted-foreground">Canvas</dt>
                <dd>
                  {report.environment.canvas} at DPR {report.environment.devicePixelRatio}
                </dd>
                <dt className="text-muted-foreground">CPU threads</dt>
                <dd>{report.environment.cores}</dd>
                <dt className="text-muted-foreground">Browser</dt>
                <dd className="break-all">{report.environment.userAgent}</dd>
              </dl>
            </section>
          </>
        )}
      </main>
    </div>
  )
}
