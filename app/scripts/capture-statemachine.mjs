import { chromium } from 'playwright'
import fs from 'node:fs'
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] })
const dir = 'app/public/statemachine'
fs.mkdirSync(dir, { recursive: true })
const manifest = []
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' })
  const shot = async (name) => {
    await page.waitForTimeout(900)
    await page.screenshot({ path: `${dir}/${name}.jpg`, type: 'jpeg', quality: 80 })
    manifest.push({ name, url: page.url(), capturedAt: new Date().toISOString() })
  }
  const go = async (url, name) => { await page.goto(`http://localhost:5173${url}`, { waitUntil: 'networkidle' }); await shot(name) }
  await go('/app/', 'browse')
  await go('/dashboard/#/walls', 'venue-walls')
  await go('/dashboard/#/walls/entrance-a', 'venue-wall')
  await page.getByRole('button', { name: /^b5,/ }).click()
  await shot('review')
  await page.getByRole('button', { name: 'Approve', exact: true }).click()
  await shot('approved')
  await page.reload({ waitUntil: 'networkidle' })
  await page.getByRole('button', { name: /^b5,/ }).click()
  await page.getByRole('button', { name: 'Decline', exact: true }).click()
  await shot('declined')
  await go('/fabricator/', 'fabricator-walls')
  await go('/fabricator/#/calendar', 'calendar')
  await go('/fabricator/#/wall/north-concourse/b2', 'install')
  await page.getByRole('button', { name: 'Report a problem', exact: true }).click()
  await shot('problem')
  await go('/fabricator/#/wall/entrance-a/c3', 'installed')
  await go('/fabricator/#/wall/north-concourse/f1', 'remove')
  await go('/fabricator/#/money', 'fabricator-money')
  await go('/dashboard/#/money', 'venue-money')
  fs.writeFileSync(`${dir}/manifest.json`, JSON.stringify(manifest, null, 2))
} finally { await browser.close() }
