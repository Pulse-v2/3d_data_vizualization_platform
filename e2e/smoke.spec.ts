import { expect, test, type Page } from '@playwright/test'

/** The 3D view's WebGL canvas (the analytics scatter has a canvas too). */
const sceneCanvas = (page: Page) => page.getByRole('img', { name: /^3D / }).locator('canvas')

test('landing page leads to a dashboard that renders the 3D view', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))

  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('3D visualization')

  await page.getByRole('link', { name: /open dashboard/i }).click()
  await expect(page).toHaveURL(/\/dashboard$/)

  await expect(
    page.getByRole('img', { name: /3D scatter plot of 10,000 deliveries/ }),
  ).toBeVisible()
  await expect(sceneCanvas(page)).toBeVisible()
  await expect(page.getByRole('definition').filter({ hasText: 'Distance (km, log)' })).toBeVisible()

  expect(errors).toEqual([])
})

test('unknown routes show the not-found page', async ({ page }) => {
  await page.goto('/does-not-exist')
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()
})
