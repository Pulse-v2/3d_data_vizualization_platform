import { expect, test } from '@playwright/test'
import { findHoverablePoint, sceneCanvas } from './helpers.ts'

// Software WebGL (SwiftShader) in headless CI is slow, and the pointer sweep takes a while.
// Several WebGL pages rendering at once on the CPU starve each other's frames, so the
// tests in this file run one after another in a single worker.
test.describe.configure({ mode: 'default', timeout: 60_000 })

test('hover shows a tooltip; click opens details; drag keeps the selection', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))

  await page.goto('/dashboard')
  const hit = await findHoverablePoint(page)
  expect(hit.id).toMatch(/^DLV-\d+$/)
  await expect(page.getByTestId('point-tooltip')).toContainText('→')

  await page.mouse.click(hit.x, hit.y)
  const details = page.getByTestId('delivery-details')
  await expect(details).toContainText(hit.id)
  for (const label of ['Route', 'Country', 'Distance', 'Delivery time', 'Price', 'Vehicle']) {
    await expect(details.getByText(label, { exact: true })).toBeVisible()
  }

  // An orbit drag must keep the current selection.
  const cx = hit.box.x + hit.box.width / 2
  const cy = hit.box.y + hit.box.height / 2
  await page.mouse.move(cx, cy)
  await page.mouse.down()
  await page.mouse.move(cx + 150, cy + 40, { steps: 10 })
  await page.mouse.up()
  await expect(details).toContainText(hit.id)

  await page.keyboard.press('Escape')
  await expect(details).toBeHidden()
  await expect(page.getByText(/select a delivery/i)).toBeVisible()

  expect(errors).toEqual([])
})

test('camera can focus the selected delivery and reset', async ({ page }) => {
  await page.goto('/dashboard')
  const hit = await findHoverablePoint(page)
  await page.mouse.click(hit.x, hit.y)
  await expect(page.getByTestId('delivery-details')).toContainText(hit.id)

  const focusSelected = page.getByRole('button', { name: 'Focus selected' })
  await expect(focusSelected).toBeEnabled()
  await page.getByRole('button', { name: 'Focus camera' }).click()

  // After focusing, the selected point sits near the centre of the canvas, so hovering
  // there shows that same delivery. Hover is picked on pointer moves only, and software
  // WebGL can take a few slow frames to finish the flight, so keep nudging the pointer.
  const centre = { x: hit.box.x + hit.box.width / 2, y: hit.box.y + hit.box.height / 2 }
  const tooltip = page.getByTestId('point-tooltip')
  const hoverCentre = async () => {
    await page.mouse.move(centre.x + 1, centre.y)
    await page.mouse.move(centre.x, centre.y)
  }
  await expect(async () => {
    await hoverCentre()
    await expect(tooltip).toContainText(hit.id, { timeout: 1_000 })
  }).toPass({ timeout: 15_000 })

  await page.getByRole('button', { name: 'Reset view' }).click()
  await expect(async () => {
    await hoverCentre()
    await page.waitForTimeout(300)
    await expect(tooltip).not.toContainText(hit.id, { timeout: 1_000 })
  }).toPass({ timeout: 15_000 })
})

test('filters narrow the 3D view, keep the selection and can be cleared', async ({ page }) => {
  await page.goto('/dashboard')
  const count = page.getByTestId('record-count')
  await expect(count).toHaveText('10,000')

  const status = page.getByRole('radiogroup', { name: 'Status' })
  await status.getByRole('radio', { name: 'pending' }).click()
  await expect(count).toContainText('of 10,000')

  // Metric cards and charts read the same filtered slice as the 3D view.
  const shown = (await count.textContent())!.split(' of ')[0]!
  const cards = page.getByTestId('metric-cards')
  await expect(cards.getByText('Deliveries').locator('..')).toContainText(shown)
  await expect(cards.getByText('Completion rate').locator('..')).toContainText('0.0%')
  const statusChart = page.getByRole('region', { name: 'Deliveries by status' })
  await statusChart.getByRole('button', { name: 'Table' }).click()
  await expect(statusChart.getByRole('row', { name: /pending/i })).toContainText(shown)

  // Only pending deliveries are drawn, so only they can be hovered.
  const hit = await findHoverablePoint(page)
  await expect(page.getByTestId('point-tooltip')).toContainText(/pending/i)
  await page.mouse.click(hit.x, hit.y)
  const details = page.getByTestId('delivery-details')
  await expect(details).toContainText(hit.id)

  // Switching the filter hides the selected point but keeps it selected.
  await status.getByRole('radio', { name: 'completed' }).click()
  await expect(details).toContainText(hit.id)
  await expect(details).toContainText('Hidden by the current filters.')

  // The most expensive deliveries are never the quickest: nothing matches.
  // PageUp/PageDown move a thumb by 1% of the track. (Home/End would move the outer
  // thumbs of a Radix range slider, not the focused one.)
  const priceMin = page.getByRole('slider', { name: 'Price minimum' })
  const timeMax = page.getByRole('slider', { name: 'Delivery time maximum' })
  for (let i = 0; i < 95; i++) {
    await priceMin.press('PageUp')
    await timeMax.press('PageDown')
  }
  await expect(page.getByText('No deliveries match the selected filters.')).toBeVisible()

  await page.getByRole('button', { name: 'Clear filters' }).click()
  await expect(count).toHaveText('10,000')
  await expect(page.getByText('No deliveries match the selected filters.')).toBeHidden()
  await expect(details).not.toContainText('Hidden by the current filters.')
})

test('view modes, colour modes and clustering by zoom level', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  await page.goto('/dashboard')

  const view = page.getByRole('img', { name: /^3D .* deliveries/ })
  await expect(view).toHaveAccessibleName(/^3D scatter plot of 10,000 deliveries/)

  await page.getByRole('radio', { name: 'Map' }).click()
  await expect(view).toHaveAccessibleName(/^3D map of 10,000 deliveries: Longitude/)
  await expect(page.getByRole('definition').filter({ hasText: 'Latitude (°)' })).toBeVisible()

  await page.getByRole('radio', { name: 'Timeline' }).click()
  await expect(view).toHaveAccessibleName(/^3D timeline of .*Created \(UTC\) on X/)

  await page.getByRole('combobox', { name: 'Colour by' }).click()
  await page.getByRole('option', { name: 'Country' }).click()
  await expect(view).toHaveAccessibleName(/coloured by country\.$/)
  const legend = page.getByRole('list', { name: 'Point colour legend' })
  await expect(legend.getByRole('listitem')).toHaveCount(4)
  await expect(legend).toContainText(/Other \(\d+ countries\)/)

  // Zooming far out swaps points for clusters; clicking a cluster zooms back in.
  await page.getByRole('radio', { name: 'Scatter' }).click()
  const lod = page.getByTestId('lod-indicator')
  await expect(lod).toHaveText('Points')
  await page.evaluate('window.scrollTo(0, 0)')
  const box = (await sceneCanvas(page).boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  for (let i = 0; i < 12; i++) await page.mouse.wheel(0, 300)
  await expect(lod).toHaveText(/^Clusters · \d+ groups$/)

  const tooltip = page.getByTestId('cluster-tooltip')
  let hit: { x: number; y: number } | null = null
  for (let fy = 0.3; fy < 0.7 && !hit; fy += 0.03) {
    for (let fx = 0.35; fx < 0.7 && !hit; fx += 0.03) {
      const x = box.x + box.width * fx
      const y = box.y + box.height * fy
      await page.mouse.move(x, y)
      await page.waitForTimeout(60)
      if (await tooltip.isVisible()) hit = { x, y }
    }
  }
  expect(hit).not.toBeNull()
  await expect(tooltip).toContainText(/\d+ deliver(y|ies)Mostly /)
  await page.mouse.click(hit!.x, hit!.y)
  await expect(lod).not.toHaveText(/Clusters/)

  expect(errors).toEqual([])
})

test('points can be hovered and selected again once a layout transition lands', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  await page.goto('/dashboard')
  await expect(sceneCanvas(page)).toBeVisible()

  // Switch twice in a row: the second switch interrupts the first transition mid-flight.
  await page.getByRole('radio', { name: 'Timeline' }).click()
  await page.getByRole('radio', { name: 'By status' }).click()

  const hit = await findHoverablePoint(page)
  await page.mouse.click(hit.x, hit.y)
  await expect(page.getByTestId('delivery-details')).toContainText(hit.id)

  expect(errors).toEqual([])
})
