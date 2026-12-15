import assert from 'node:assert/strict'
import { chromium } from '@playwright/test'

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM ?? '/usr/bin/chromium', args: ['--no-sandbox'] })
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({ viewport: { width, height: width === 390 ? 844 : 1000 }, reducedMotion: 'reduce' })
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.clock.setFixedTime(new Date('2026-12-14T12:00:00'))
    await page.goto('http://localhost:5173/fabricator/', { waitUntil: 'networkidle' })

    // Venues: each venue, its walls nested under it, with its delivery day.
    assert.equal(await page.locator('.venue-group').count(), 3)
    const ford = page.getByRole('region', { name: 'Ford Performance Centre', exact: true })
    assert.equal(await ford.getByRole('link').count(), 2)
    assert((await page.getByRole('region', { name: 'Rogers Centre', exact: true }).innerText()).includes('Delivers on the 10th'))

    await page.getByRole('button', { name: 'Calendar', exact: true }).click()
    await page.getByRole('heading', { name: 'Calendar', exact: true }).waitFor()
    await page.waitForTimeout(800)
    assert.equal(await page.getByRole('button', { name: 'Calendar', exact: true }).getAttribute('aria-current'), 'page')

    // Opens on the overdue Rogers delivery.
    // The side panel lists the month; the overdue delivery starts open on its walls, its day highlighted.
    const agenda = page.getByRole('region', { name: 'Month deliveries' })
    assert.equal(await agenda.locator('.batch-row').count(), 3)
    assert.equal(await agenda.locator('li[data-day]').count(), 1)
    assert((await agenda.innerText()).includes('Roncesvalles Deli'))
    assert((await agenda.innerText()).includes('2 of 3 printed'))
    assert(await agenda.getByRole('button', { name: 'Mark delivered', exact: true }).isDisabled())
    assert.equal(await page.locator('[data-value="2026-12-10"] .delivery-chip[data-status="Overdue"]').count(), 1)
    assert.equal(await page.locator('[data-value="2026-12-01"] .delivery-chip[data-status="Delivered"]').count(), 1)

    // One delivery per venue per month.
    await page.getByRole('button', { name: 'Next month', exact: true }).click()
    assert.equal(await agenda.locator('.batch-row').count(), 3)
    assert.equal(await agenda.locator('.deadline-batch').count(), 0)
    // Picking a day highlights its delivery; opening the delivery shows its walls.
    await page.locator('[data-value="2027-01-01"]').click()
    assert.equal(await agenda.locator('li[data-day]').count(), 1)
    await agenda.locator('li[data-day] .batch-row').click()
    assert.equal(await agenda.locator('.deadline-batch').count(), 1)
    assert.equal(await agenda.getByRole('link').count(), 4)

    await page.locator('[data-value="2027-01-01"]').focus()
    await page.keyboard.press('ArrowRight')
    assert.equal(await page.locator(':focus').getAttribute('data-value'), '2027-01-02')

    await page.getByRole('button', { name: 'Today', exact: true }).click()
    assert.equal(await agenda.locator('li[data-day]').count(), 0)

    await page.getByRole('button', { name: 'Next month', exact: true }).click()
    await page.locator('[data-value="2027-01-10"]').click()
    await agenda.locator('li[data-day] .batch-row').click()
    await agenda.getByRole('link', { name: /Roncy Flowers/ }).click()
    await page.waitForTimeout(800)
    assert(page.url().endsWith('#/wall/north-concourse/b2'))
    await page.goBack()
    await page.waitForTimeout(800)
    await page.getByRole('heading', { name: 'Calendar', exact: true }).waitFor()

    // The fabricator prints and delivers; nothing about installing or removing.
    await page.goto('http://localhost:5173/fabricator/#/wall/south-gate/d1', { waitUntil: 'networkidle' })
    await page.waitForTimeout(800)
    const body = await page.locator('body').innerText()
    assert(!/install|remov|take photo/i.test(body), 'fabricator mentions installing or removing')
    await page.getByRole('button', { name: 'Mark printed', exact: true }).click()
    await page.waitForTimeout(800)
    await page.evaluate(() => { location.hash = '#/calendar' })
    await page.waitForTimeout(800)
    assert((await agenda.innerText()).includes('3 of 3 printed'))
    await agenda.getByRole('button', { name: 'Mark delivered', exact: true }).click()
    assert.equal(await page.locator('[data-value="2026-12-10"] .delivery-chip[data-status="Delivered"]').count(), 1)
    await page.evaluate(() => { location.hash = '#/money' })
    await page.waitForTimeout(800)
    assert((await page.locator('body').innerText()).includes('Roncesvalles Deli'))

    assert.deepEqual(errors, [])
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await page.screenshot({ path: `/tmp/fabricator-calendar-${width}.png`, fullPage: true })
    await page.close()
    console.log(`PASS ${width}px: walls nested by venue, opens on overdue, printed progress, print → deliver → statement, no install/remove, keyboard, links/back, no errors/overflow`)
  }
} finally { await browser.close() }
