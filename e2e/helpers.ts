import { expect, type Locator, type Page } from '@playwright/test'

/** The 3D view's WebGL canvas (the analytics scatter has a canvas too). */
export const sceneCanvas = (page: Page) => page.getByRole('img', { name: /^3D / }).locator('canvas')

/** Hovered delivery id shown in the tooltip, read atomically (null when hidden). */
export const hoveredId = (tooltip: Locator) =>
  tooltip.evaluate((el) =>
    el.hasAttribute('hidden') ? null : (el.querySelector('p')?.textContent ?? null),
  )

/** Sweeps the pointer over the middle of the canvas until the hover tooltip shows a delivery. */
export async function findHoverablePoint(page: Page) {
  const canvas = sceneCanvas(page)
  // The canvas sits at the top of the page; analytics below can scroll it out of view.
  await page.evaluate('window.scrollTo(0, 0)')
  await expect.poll(async () => (await canvas.boundingBox())?.width ?? 0).toBeGreaterThan(400)
  const box = (await canvas.boundingBox())!
  const tooltip = page.getByTestId('point-tooltip')

  for (let fy = 0.3; fy < 0.75; fy += 0.02) {
    for (let fx = 0.4; fx < 0.75; fx += 0.02) {
      const x = box.x + box.width * fx
      const y = box.y + box.height * fy
      await page.mouse.move(x, y)
      // Picking resolves asynchronously, a frame or two after the move.
      await page.waitForTimeout(50)
      const id = await hoveredId(tooltip)
      if (!id) continue
      // A result for the previous pointer position can land late; accept only a stable hit.
      await page.waitForTimeout(250)
      if ((await hoveredId(tooltip)) === id) return { x, y, id, box }
    }
  }
  throw new Error('No point found under the pointer')
}

/** Collects uncaught page errors; assert it stays empty at the end of a test. */
export function collectErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  return errors
}
