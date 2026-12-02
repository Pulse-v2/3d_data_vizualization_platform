import { expect, test } from '@playwright/test'

test('benchmark page measures the pipeline and rendering at 10k', async ({ page }) => {
  test.setTimeout(120_000)
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))

  await page.goto('/')
  await page.getByRole('link', { name: 'Performance benchmark' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Performance benchmark')

  await page.getByRole('radio', { name: '10k only' }).click()
  await page.getByRole('button', { name: 'Run benchmark' }).click()
  await expect(page.getByTestId('benchmark-status')).toHaveText('Done.', { timeout: 100_000 })

  const pipeline = page.getByTestId('pipeline-table')
  await expect(pipeline.getByRole('columnheader')).toHaveText(['Step', '10,000'])
  await expect(pipeline.getByRole('row', { name: /Apply filters/ })).toContainText(/\d ms/)
  const render = page.getByTestId('render-table')
  await expect(render.getByRole('row')).toHaveCount(7)
  await expect(render.getByRole('row', { name: /Layout morph/ })).toContainText(/ms CPU/)

  expect(errors).toEqual([])
})
