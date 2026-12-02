import { expect, test } from '@playwright/test'
import { collectErrors, findHoverablePoint } from './helpers.ts'

// WebGL runs in software here; keep these pages from rendering at the same time.
test.describe.configure({ mode: 'default', timeout: 90_000 })

/**
 * The main user flow from the project spec:
 * open application → load dataset → apply filter → select point → view details →
 * change visualization mode → reset filters.
 */
test('main flow: filter, select, inspect, change mode, reset', async ({ page }) => {
  const errors = collectErrors(page)

  // Open application.
  await page.goto('/')
  await page.getByRole('link', { name: /open dashboard/i }).click()

  // Load dataset.
  const count = page.getByTestId('record-count')
  await expect(count).toHaveText('10,000')
  /** Value of a metric card: the first `<dd>` after its `<dt>` label (a hint may follow). */
  const metric = (label: string) =>
    page
      .getByTestId('metric-cards')
      .getByText(label, { exact: true })
      .locator('xpath=..')
      .locator('dd')
      .first()

  // Apply filter: completed vans only.
  const filters = page.getByTestId('filters-panel')
  await filters.getByRole('radio', { name: 'Completed' }).click()
  await filters.getByRole('radio', { name: 'Van' }).click()
  await expect(count).toHaveText(/^[\d,]+ of 10,000$/)
  const shown = (await count.textContent())!.split(' of ')[0]!
  // 3D view, status bar, filter panel and analytics agree on the filtered slice.
  await expect(filters.getByTestId('filter-match-count')).toContainText(shown)
  await expect(metric('Deliveries')).toHaveText(shown)
  await expect(metric('Completion rate')).toHaveText('100.0%')
  await expect(page.getByRole('img', { name: /^3D scatter plot of .* \(filtered\)/ })).toBeVisible()

  // Select point → view details: only completed vans can be picked now.
  const hit = await findHoverablePoint(page)
  await page.mouse.click(hit.x, hit.y)
  const details = page.getByTestId('delivery-details')
  await expect(details).toContainText(hit.id)
  await expect(details).toContainText(/completed/i)
  await expect(details).toContainText(/van/i)

  // Change visualization mode: the selection and filters survive.
  await page.getByRole('radio', { name: 'Map' }).click()
  await expect(page.getByRole('img', { name: /^3D map of .* \(filtered\)/ })).toBeVisible()
  await expect(page.getByLabel('Axes', { exact: true })).toContainText('Latitude (°)')
  await expect(details).toContainText(hit.id)

  // Reset filters.
  await filters.getByRole('button', { name: /^Reset filters/ }).click()
  await expect(count).toHaveText('10,000')
  await expect(metric('Deliveries')).toHaveText('10,000')
  await expect(page.getByRole('img', { name: /^3D map of 10,000 deliveries:/ })).toBeVisible()
  await expect(details).toContainText(hit.id)

  expect(errors).toEqual([])
})

test('search finds a delivery, selects it and flies the camera to it', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('/dashboard')
  await expect(page.getByTestId('record-count')).toHaveText('10,000')
  const lod = page.getByTestId('lod-indicator')
  await expect(lod).toHaveText('Points')

  // "/" focuses the search from anywhere on the page.
  await page.locator('body').press('/')
  const search = page.getByRole('combobox', { name: 'Search deliveries' })
  await expect(search).toBeFocused()

  await search.fill('kyiv')
  const options = page.getByRole('listbox', { name: 'Search results' }).getByRole('option')
  await expect(options.first()).toBeVisible()
  await expect(page.getByText(/^[\d,]+ matches/)).toBeVisible()
  const id = (await options.first().locator('span.font-mono').textContent())!

  await search.press('Enter')
  const details = page.getByTestId('delivery-details')
  await expect(details).toContainText(id)
  await expect(details).toContainText('Kyiv')
  await expect(search).toHaveValue('')
  // The camera flew in close to the delivery, so points switch to the detailed look.
  await expect(lod).toHaveText('Points · detail')

  // A second search, chosen with the mouse.
  await search.fill(id)
  await page.getByRole('option', { name: new RegExp(id) }).click()
  await expect(details).toContainText(id)

  expect(errors).toEqual([])
})
