import { expect, test, type Page } from '@playwright/test'
import { collectErrors, findHoverablePoint } from './helpers.ts'

// WebGL runs in software here; keep these pages from rendering at the same time.
test.describe.configure({ mode: 'default', timeout: 90_000 })

const query = (page: Page) => decodeURIComponent(new URL(page.url()).search)

test('a shared link restores the view, filters and selection', async ({ page, browser }) => {
  const errors = collectErrors(page)
  await page.goto('/dashboard?mode=geographic&color=vehicleType&vehicle=van')
  const count = page.getByTestId('record-count')
  await expect(count).toHaveText(/^[\d,]+ of 10,000$/)
  await expect(page.getByRole('radio', { name: 'Map' })).toBeChecked()
  await expect(page.getByRole('combobox', { name: 'Colour by' })).toHaveText('Vehicle')
  const filters = page.getByTestId('filters-panel')
  await expect(filters.getByRole('radio', { name: 'Van' })).toBeChecked()

  // Changes follow into the URL (replaced, not pushed).
  await filters.getByRole('radio', { name: 'Completed' }).click()
  await expect
    .poll(() => query(page))
    .toBe('?mode=geographic&color=vehicleType&status=completed&vehicle=van')
  const hit = await findHoverablePoint(page)
  await page.mouse.click(hit.x, hit.y)
  await expect.poll(() => query(page)).toContain(`&selected=${hit.id}`)
  const shared = page.url()

  // Somebody else opens the link: same view, the delivery selected and focused.
  const other = await (await browser.newContext()).newPage()
  await other.goto(shared)
  await expect(other.getByTestId('delivery-details')).toContainText(hit.id)
  await expect(other.getByRole('radio', { name: 'Map' })).toBeChecked()
  await expect(other.getByTestId('record-count')).toHaveText((await count.textContent()) ?? '')
  await expect(other.getByTestId('lod-indicator')).toHaveText('Points · detail')
  await other.context().close()

  // Back in the first tab, the back button leaves the dashboard instead of undoing filters.
  await page.goBack()
  await expect(page).toHaveURL('about:blank')
  expect(errors).toEqual([])
})

test('view settings and filters persist across visits', async ({ page }) => {
  await page.goto('/dashboard')
  await expect(page.getByTestId('record-count')).toHaveText('10,000')
  await page.getByRole('radio', { name: 'Timeline' }).click()
  await page.getByTestId('filters-panel').getByRole('radio', { name: 'Truck' }).click()
  await page.getByRole('slider', { name: 'Opacity' }).focus()
  await page.keyboard.press('Home')

  // A plain /dashboard visit (no parameters) restores the saved state…
  await page.goto('/')
  await page.goto('/dashboard')
  await expect(page.getByRole('radio', { name: 'Timeline' })).toBeChecked()
  await expect(
    page.getByTestId('filters-panel').getByRole('radio', { name: 'Truck' }),
  ).toBeChecked()
  await expect(page.getByRole('slider', { name: 'Opacity' })).toHaveAttribute(
    'aria-valuenow',
    '0.15',
  )
  await expect.poll(() => query(page)).toBe('?mode=time&vehicle=truck')

  // …while a link with parameters describes the whole view and wins.
  await page.goto('/dashboard?mode=status')
  await expect(page.getByRole('radio', { name: 'By status' })).toBeChecked()
  await expect(page.getByTestId('record-count')).toHaveText('10,000')
})

test('keyboard: skip link, shortcuts and the help dialog', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('/dashboard')
  await expect(page.getByTestId('record-count')).toHaveText('10,000')

  await page.keyboard.press('Tab')
  const skip = page.getByRole('link', { name: 'Skip to content' })
  await expect(skip).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('main')).toBeFocused()

  await page.keyboard.press('3')
  await expect(page.getByRole('radio', { name: 'Map' })).toBeChecked()
  await page.keyboard.press('c')
  await expect(page.getByRole('combobox', { name: 'Colour by' })).toHaveText('Vehicle')

  await page.keyboard.press('Shift+?')
  const dialog = page.getByRole('dialog', { name: 'Keyboard shortcuts' })
  await expect(dialog).toBeVisible()
  // Shortcuts pause while the dialog is open (the page behind it is inert).
  await page.keyboard.press('1')
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(page.getByRole('radio', { name: 'Map' })).toBeChecked()

  // Search → select → F flies back to it after the camera was reset with R.
  await page.keyboard.press('/')
  await page.keyboard.type('lyon')
  await expect(page.getByRole('option').first()).toBeVisible()
  await page.keyboard.press('Enter')
  const lod = page.getByTestId('lod-indicator')
  await expect(lod).toHaveText('Points · detail')
  await page.keyboard.press('r')
  await expect(lod).toHaveText('Points')
  await page.keyboard.press('f')
  await expect(lod).toHaveText('Points · detail')
  await page.keyboard.press('Escape')
  await expect(page.getByText('Select a delivery in the 3D view to see its details.')).toBeVisible()
  expect(errors).toEqual([])
})

test('the 3D view survives losing its WebGL context', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('/dashboard')
  await expect(page.getByTestId('record-count')).toHaveText('10,000')
  await findHoverablePoint(page)

  // e2e code has no DOM types; the page-side code is a string. One extension handle is kept,
  // since getExtension returns null while the context is lost.
  const lose = (method: 'loseContext' | 'restoreContext') =>
    page.evaluate(`(() => {
      const canvas = document.querySelector('[role="img"][aria-label^="3D "] canvas')
      window.__lose ??= canvas.getContext('webgl2').getExtension('WEBGL_lose_context')
      window.__lose.${method}()
    })()`)

  await lose('loseContext')
  const notice = page.getByTestId('context-lost')
  await expect(notice).toContainText('The graphics context was lost.')
  await lose('restoreContext')
  await expect(notice).toBeHidden()
  // Resources were re-uploaded: picking works again.
  await findHoverablePoint(page)

  // A context that never comes back offers a fresh canvas.
  await lose('loseContext')
  await expect(page.getByRole('button', { name: 'Restart 3D view' })).toBeVisible({
    timeout: 10_000,
  })
  await page.getByRole('button', { name: 'Restart 3D view' }).click()
  await expect(notice).toBeHidden()
  await findHoverablePoint(page)
  expect(errors).toEqual([])
})

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  test('fits the screen and keeps the scene uncovered', async ({ page }) => {
    const errors = collectErrors(page)
    await page.goto('/dashboard')
    await expect(page.getByTestId('record-count')).toHaveText('10,000')

    const overflow = await page.evaluate(
      'document.documentElement.scrollWidth - document.documentElement.clientWidth',
    )
    expect(overflow).toBe(0)
    // Overlays fold away: appearance collapsed, axes legend hidden (the scene labels its axes).
    const appearance = page.getByRole('button', { name: 'Appearance' })
    await expect(appearance).toHaveAttribute('aria-expanded', 'false')
    await expect(page.getByRole('slider', { name: 'Point size' })).toBeHidden()
    await expect(page.getByLabel('Axes', { exact: true })).toBeHidden()
    await appearance.tap()
    await expect(page.getByRole('slider', { name: 'Point size' })).toBeVisible()

    // Search results get a usable width even though the field is narrow.
    const search = page.getByRole('combobox', { name: 'Search deliveries' })
    await search.tap()
    await search.fill('kyiv')
    const list = page.getByRole('listbox', { name: 'Search results' })
    await expect(list).toBeVisible()
    expect((await list.boundingBox())!.width).toBeGreaterThan(300)
    await page.getByRole('option').first().tap()
    await expect(page.getByTestId('delivery-details')).toContainText('Kyiv')
    expect(errors).toEqual([])
  })
})
