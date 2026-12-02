// Runs the /benchmark page in Chromium against the production build and prints the
// results as Markdown tables (paste-ready for the README).
//
//   npm run benchmark                     # hardware GPU, headless
//   npm run benchmark -- --software       # SwiftShader: CPU-emulated WebGL (worst case / CI)
//   npm run benchmark -- --headed --only 100k --json results.json
//
// Expects a fresh `npm run build` (the npm script does that first).
import { spawn } from 'node:child_process'
import { writeFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'

const PORT = 4175
const args = process.argv.slice(2)
const flag = (name) => args.includes(name)
const option = (name) => {
  const i = args.indexOf(name)
  return i === -1 ? null : args[i + 1]
}

const software = flag('--software')
const jsonPath = option('--json')

const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], {
  shell: true,
  stdio: 'ignore',
})
const stopServer = () => {
  if (process.platform === 'win32') spawn('taskkill', ['/pid', String(server.pid), '/T', '/F'])
  else server.kill()
}

async function waitForServer(url, timeoutMs = 30_000) {
  const started = Date.now()
  while (Date.now() - started < timeoutMs) {
    try {
      if ((await fetch(url)).ok) return
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 300))
  }
  throw new Error(`Preview server did not start on ${url}`)
}

const ms = (v) => (v === undefined ? '—' : v < 10 ? `${v.toFixed(1)} ms` : `${Math.round(v)} ms`)
const STEP_LABELS = {
  'layout-scatter': 'Layout · scatter',
  'layout-map': 'Layout · map',
  'layout-time': 'Layout · timeline',
  'color-status': 'Colours · status',
  'color-price': 'Colours · price (quantiles)',
  filter: 'Apply filters',
  analytics: 'Analytics (one pass)',
  'clusters-8': 'Clusters · 8³',
  'clusters-32': 'Clusters · 32³',
  retarget: 'Interrupt a transition',
}
const SCENARIOS = ['idle', 'orbit', 'hover', 'morph', 'filter', 'clusters']

function toMarkdown({ environment, results }) {
  const head = `| | ${results.map((r) => r.size.toLocaleString('en-US')).join(' | ')} |`
  const rule = `| --- | ${results.map(() => '---:').join(' | ')} |`
  const pipeline = [
    head,
    rule,
    `| Generate dataset (worker, wall-clock) | ${results.map((r) => ms(r.generateMs)).join(' | ')} |`,
    ...Object.entries(STEP_LABELS).map(
      ([id, label]) => `| ${label} | ${results.map((r) => ms(r.cpu[id])).join(' | ')} |`,
    ),
  ]
  const render = [
    head,
    rule,
    ...SCENARIOS.map((s) => {
      const cells = results.map((r) => {
        const f = r.render[s]
        if (!f) return '—'
        const gpu = f.gpuMs === null ? '' : ` / ${f.gpuMs.toFixed(2)} ms GPU`
        return `${f.cpuMs.toFixed(1)} ms CPU${gpu}, ${Math.round(f.fps)} fps`
      })
      return `| ${s} | ${cells.join(' | ')} |`
    }),
  ]
  return [
    `GPU: ${environment.gpu} · canvas ${environment.canvas} at DPR ${environment.devicePixelRatio}`,
    '',
    '**Data pipeline (median of 5 runs)**',
    '',
    ...pipeline,
    '',
    '**Per-frame cost (median)**',
    '',
    ...render,
  ].join('\n')
}

let browser
try {
  const url = `http://localhost:${PORT}/benchmark`
  await waitForServer(url)
  browser = await chromium.launch({
    headless: !flag('--headed'),
    args: software
      ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']
      : ['--enable-gpu', '--ignore-gpu-blocklist'],
  })
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await page.goto(url)
  const only = option('--only') // '10k' | '100k'
  if (only) await page.getByRole('radio', { name: `${only} only` }).click()
  await page.getByRole('button', { name: 'Run benchmark' }).click()
  console.error('Running… (≈1 min on a GPU, several minutes with --software)')
  await page.waitForFunction(() => window.__benchmark, null, { timeout: 15 * 60_000 })
  const report = await page.evaluate(() => window.__benchmark)
  console.log(toMarkdown(report))
  if (jsonPath) await writeFile(jsonPath, JSON.stringify(report, null, 2))
} finally {
  await browser?.close()
  stopServer()
}
