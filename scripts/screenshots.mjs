// Captures the README / landing-page screenshots from the production build.
//
//   npm run screenshots                   # hardware GPU, headless
//
// Images are WebP, encoded by Chromium itself (canvas.toDataURL), so no image library is
// needed. Expects a fresh `npm run build` (the npm script does that first).
import { spawn } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'

const PORT = 4176
const BASE = `http://localhost:${PORT}`
const OUT = 'docs/screenshots'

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

/** Screenshot (of the page or one element) → WebP, re-encoded in the page. */
async function save(page, name, element) {
  const png = await (element ?? page).screenshot({ animations: 'disabled' })
  const webp = await page.evaluate(async (b64) => {
    const img = new Image()
    img.src = `data:image/png;base64,${b64}`
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width = img.naturalWidth
    canvas.height = img.naturalHeight
    canvas.getContext('2d').drawImage(img, 0, 0)
    return canvas.toDataURL('image/webp', 0.86).split(',')[1]
  }, png.toString('base64'))
  const file = `${OUT}/${name}.webp`
  await writeFile(file, Buffer.from(webp, 'base64'))
  console.log(`${file}  ${Math.round((webp.length * 3) / 4 / 1024)} KB`)
}

/** Opens a dashboard link and waits until data, charts and camera flights have settled. */
async function openDashboard(page, query, { selected = false } = {}) {
  await page.goto(`${BASE}/dashboard${query}`)
  await page.getByTestId('record-count').waitFor()
  await page.waitForFunction(() =>
    /\d/.test(document.querySelector('[data-testid="record-count"]')?.textContent ?? ''),
  )
  if (selected) {
    await page.getByTestId('delivery-details').waitFor()
    await page.getByText('Points · detail').waitFor()
  }
  // Layout transitions and camera flights take ≈1.2 s.
  await page.waitForTimeout(2_000)
}

/** Wheel-zooms the scene (negative = closer), then parks the pointer off the canvas. */
async function zoom(page, notches) {
  const box = await page.locator('[role="img"][aria-label^="3D "] canvas').boundingBox()
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  for (let i = 0; i < Math.abs(notches); i++) await page.mouse.wheel(0, Math.sign(notches) * 100)
  await page.mouse.move(1, 1)
  await page.waitForTimeout(1_500)
}

let browser
try {
  await mkdir(OUT, { recursive: true })
  await waitForServer(BASE)
  browser = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist'] })
  const desktop = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    colorScheme: 'dark',
    reducedMotion: 'no-preference',
  })
  const page = await desktop.newPage()

  await openDashboard(page, '?mode=status')
  await zoom(page, -3)
  await save(page, 'dashboard')

  await openDashboard(page, '?mode=geographic&color=vehicleType&selected=DLV-100042', {
    selected: true,
  })
  await zoom(page, 12)
  await save(page, 'map-selection')

  await openDashboard(page, '?mode=time&color=price&status=completed')
  await zoom(page, -2)
  await save(page, 'timeline-filtered')

  await openDashboard(page, '?color=country')
  await page.getByRole('heading', { name: 'Analytics' }).scrollIntoViewIfNeeded()
  await page.getByTestId('chart-card').first().waitFor()
  await page.waitForTimeout(1_000)
  await save(page, 'analytics', page.locator('section[aria-labelledby="analytics-title"]'))

  await page.goto(`${BASE}/`)
  await page.waitForTimeout(500)
  await save(page, 'landing')

  const phone = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    colorScheme: 'dark',
  })
  const mobile = await phone.newPage()
  await openDashboard(mobile, '?mode=status')
  await save(mobile, 'mobile')
} finally {
  await browser?.close()
  stopServer()
}
