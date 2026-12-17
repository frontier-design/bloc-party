// The booking app keeps its step in the URL: links open that step, reload stays put, Back/Forward move between steps.
import assert from 'node:assert/strict'
import { chromium } from '@playwright/test'
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
const B = 'http://localhost:5173/app/'
const W = '?venue=rogers-centre&wall=1'
for (const width of [1440, 390]) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' })
  ctx.setDefaultTimeout(5000)
  const page = await ctx.newPage()
  const errors = []; page.on('pageerror', (e) => errors.push(e.message))
  const open = async (q) => { await page.goto(B + q, { waitUntil: 'networkidle' }); await page.waitForTimeout(400) }
  const query = () => page.url().replace(B, '')
  const heading = (name) => page.getByRole('heading', { name, exact: true }).first().waitFor()

  await open(W + '&step=bloc'); await heading('Select a bloc')
  await page.locator('.bloc-grid button.bloc[role="radio"]').first().click(); await page.waitForTimeout(300)
  const bloc = new URL(page.url()).searchParams.get('bloc')
  assert.ok(bloc, 'picked bloc goes in the URL')
  await page.getByRole('button', { name: 'Continue' }).first().click(); await page.waitForTimeout(900)
  assert.equal(query(), `${W}&bloc=${bloc}&step=business`); await heading('Business details')
  await page.reload({ waitUntil: 'networkidle' }); await heading('Business details')
  await page.goBack(); await page.waitForTimeout(900); assert.equal(query(), `${W}&bloc=${bloc}&step=bloc`); await heading('Select a bloc')
  await page.goForward(); await page.waitForTimeout(900); await heading('Business details')

  await open(`${W}&bloc=${bloc}&term=6m&step=review`); await page.getByText(`Bloc ${bloc}`).first().waitFor(); await page.getByText('Held for you').waitFor()
  await open(`${W}&bloc=${bloc}&term=6m&step=booked`); assert.match(query(), /step=booked/)
  await open(`?flow=alt&venue=rogers-centre&wall=1&bloc=${bloc}&term=3m&step=business`); assert.equal(await page.locator('.step[aria-current="step"]').textContent(), '3 Business')
  await open(W + '&step=review'); assert.equal(query(), W + '&step=bloc', 'missing pieces fall back to an earlier step')
  await open('?step=account'); await heading('My account')
  await open(W); assert.equal(query(), W, 'a QR link stays on the landing card')
  assert.deepEqual(errors, [])
  await ctx.close()
  console.log(`PASS ${width}px: step links, reload, back/forward, review/booked/alt/account links, fallback, QR`)
}
await browser.close()
