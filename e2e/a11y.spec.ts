import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

// WebGL runs in software here; keep these pages from rendering at the same time.
test.describe.configure({ mode: 'default', timeout: 60_000 })

/** WCAG 2.1 A/AA checks by axe-core on the whole page, as it is rendered now. */
async function audit(page: Page) {
  // Mid-animation (a dialog fading in) colours are blended; audit the settled page.
  await page.waitForFunction('document.getAnimations().every((a) => a.playState !== "running")')
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
    .analyze()
  // Readable failures: rule, impact and the offending elements.
  return violations.map((v) => ({
    rule: v.id,
    impact: v.impact,
    nodes: v.nodes.map((n) => n.target.join(' ')).slice(0, 5),
  }))
}

test('landing page', async ({ page }) => {
  await page.goto('/')
  expect(await audit(page)).toEqual([])
})

test('dashboard: loaded, with a selection, and with the shortcuts dialog', async ({ page }) => {
  await page.goto('/dashboard?selected=DLV-100001')
  await expect(page.getByTestId('record-count')).toHaveText('10,000')
  await expect(page.getByTestId('delivery-details')).toBeVisible()
  // Charts load lazily; audit them too.
  await expect(page.getByTestId('metric-cards')).toBeVisible()
  await page.getByRole('heading', { name: 'Analytics' }).scrollIntoViewIfNeeded()
  await expect(page.getByTestId('chart-card').first()).toBeVisible()
  expect(await audit(page)).toEqual([])

  await page.getByRole('button', { name: 'Keyboard shortcuts' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  expect(await audit(page)).toEqual([])
})

test('dashboard: no matches and search results', async ({ page }) => {
  await page.goto('/dashboard?status=cancelled&price=0..1')
  await expect(page.getByText('No deliveries match the selected filters.')).toBeVisible()
  await page.getByRole('combobox', { name: 'Search deliveries' }).fill('berlin')
  await expect(page.getByRole('option').first()).toBeVisible()
  expect(await audit(page)).toEqual([])
})

test('benchmark and not-found pages', async ({ page }) => {
  await page.goto('/benchmark')
  await expect(page.getByRole('button', { name: 'Run benchmark' })).toBeVisible()
  expect(await audit(page)).toEqual([])
  await page.goto('/nope')
  expect(await audit(page)).toEqual([])
})
