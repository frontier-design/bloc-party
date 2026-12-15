import assert from 'node:assert/strict'
import { chromium } from '@playwright/test'

// The flow's walkthrough: plays booking, approval, printing and the live wall end to end, steps
// back, skips, and opens on the flow's selected step.
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
await page.goto('http://localhost:5173/flow/', { waitUntil: 'networkidle' })
const wt = page.locator('.walkthrough'), status = () => wt.locator('footer > span').textContent()
const idle = async () => { await page.waitForTimeout(100); await page.waitForFunction(() => document.querySelector('.wt-window')?.getAttribute('aria-busy') === 'false', null, { timeout: 60000 }) }

await page.getByRole('button', { name: 'Walkthrough', exact: true }).click()
await idle()
assert.match(await status(), /^1 \/ 15 Scan the QR at the wall/)
assert.equal(await wt.locator('.wt-frame[data-device="phone"] iframe').count(), 1)

await wt.getByRole('button', { name: 'Play' }).click()
await page.waitForFunction(() => /^15 \/ 15/.test(document.querySelector('.walkthrough footer > span').textContent) && document.querySelector('.wt-window').getAttribute('aria-busy') === 'false', null, { timeout: 120000 })
assert.equal(await wt.locator('footer .wt-failed').count(), 0)
const venue = wt.locator('.wt-frame:not([hidden]) iframe')
assert.match(await venue.getAttribute('src'), /\/dashboard\//)
assert.equal(await wt.locator('.wt-frame[data-device="phone"]').isHidden(), true)
assert.equal(await venue.contentFrame().getByText('Pending removal').first().isVisible(), true)

await wt.getByRole('button', { name: 'Back' }).click(); await idle()
assert.match(await status(), /^14 \/ 15 Live/)
await wt.getByRole('button', { name: 'Back' }).click(); await idle()
assert.match(await status(), /^13 \/ 15 Problem at the wall/)
assert.match(await wt.locator('.wt-frame:not([hidden]) iframe').getAttribute('src'), /\/fabricator\//)

await wt.getByRole('button', { name: 'Next →' }).click(); await page.waitForTimeout(300)
await wt.getByRole('button', { name: 'Skip' }).click(); await idle()
assert.match(await status(), /^14 \/ 15/)
await wt.getByRole('button', { name: 'Skip' }).click(); await idle()
assert.match(await status(), /^15 \/ 15 Term ends/)

await page.keyboard.press('Escape')
assert.equal(await wt.count(), 0)
await page.getByRole('button', { name: 'Start at Review and pay' }).click()
await page.getByRole('button', { name: 'Close preview' }).click()
await page.getByRole('button', { name: 'Walkthrough', exact: true }).click(); await idle()
assert.match(await status(), /^4 \/ 15 Review and pay/)
assert.deepEqual(errors, [])
await browser.close()
console.log('PASS walkthrough: play all 15 steps, back, skip, start at selected step, escape')
