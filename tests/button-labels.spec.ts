import { expect, test } from '@playwright/test'
import { buttonLabelProblems } from '../scripts/check-button-labels.mjs'

for (const width of [390, 1280]) {
  test(`catalog action labels at ${width}px and 100/200% text`, async ({ page }) => {
    await page.setViewportSize({ width, height: 950 })
    await page.goto('/')
    await page.evaluate(() => document.fonts.ready)
    for (const size of ['100%', '200%']) {
      await page.locator('html').evaluate((root, size) => { root.style.fontSize = size }, size)
      for (const theme of ['Portefølje', 'Nordøy', 'Hysvær', 'Ink']) {
        await page.getByRole('button', { name: theme, exact: true }).click()
        await page.evaluate(() => document.fonts.ready)
        await expect.poll(() => buttonLabelProblems(page.getByRole('button')), { message: `${theme}, ${size}, ${width}px` }).toEqual([])
      }
    }
  })
}

test('probe finds wrapped, clipped, missing and mismatched labels', async ({ page }) => {
  await page.setContent(`
    <button id="wrapped" style="width: 7em">Save the new proof now</button>
    <button id="clipped" style="width: 6em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">Velg lageroversikten</button>
    <button id="unnamed"><span aria-hidden="true">+</span></button>
    <button id="mismatch" aria-label="Open">Save</button>
    <button id="decorative-label" aria-label="Endre sted"><span aria-hidden="true">Endre<br>sted</span></button>
    <button id="generic-name" aria-label="Click here"><svg><title>Icon</title></svg></button>
    <button id="updated">Save</button>
    <button id="symbol" aria-label="Add proof"><span aria-hidden="true">+</span></button>
    <button id="named"><span style="position: absolute; clip-path: inset(50%)">Lagre</span><span aria-hidden="true">+</span></button>
  `)
  await page.locator('#updated').evaluate((button) => { button.textContent = 'Klikk her' })
  const result = (await buttonLabelProblems(page.getByRole('button'))).join('\n')
  expect(result).toMatch(/#wrapped: expected one visible line/)
  expect(result).toMatch(/#clipped: clipped or overflowing button text/)
  expect(result).toMatch(/#unnamed: no accessible name/)
  expect(result).toMatch(/#mismatch: accessible name does not include visible text/)
  expect(result).toMatch(/#decorative-label: expected one visible line/)
  expect(result).toMatch(/#generic-name: replace/)
  expect(result).toMatch(/#updated: replace/)
  expect(result).not.toMatch(/#(?:named|symbol):/)
})
