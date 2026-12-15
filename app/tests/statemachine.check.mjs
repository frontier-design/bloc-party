import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM ?? '/usr/bin/chromium', args: ['--no-sandbox'] })
try {
 for (const width of [1440,390]) {
  const page = await browser.newPage({viewport:{width,height:1000},reducedMotion:'reduce'})
  const errors=[];page.on('pageerror',e=>errors.push(e.message))
  await page.goto('http://localhost:5173/statemachine/',{waitUntil:'networkidle'})
  const overlaps = await page.locator('.wire').evaluateAll((paths) => {
    const segments = paths.map((path) => {
      const coordinates = path.getAttribute('d').match(/-?\d+(?:\.\d+)?/g).map(Number)
      const points = []
      for (let i = 0; i < coordinates.length; i += 2) points.push([coordinates[i], coordinates[i + 1]])
      return points.slice(1).map((p, i) => [points[i], p])
    })
    let count = 0
    for (let i = 0; i < segments.length; i++) for (let j = i + 1; j < segments.length; j++) {
      for (const [a, b] of segments[i]) for (const [c, d] of segments[j]) {
        const dx = b[0] - a[0], dy = b[1] - a[1], length = Math.hypot(dx, dy)
        if (length < .01) continue
        const cross = (p) => dx * (p[1] - a[1]) - dy * (p[0] - a[0])
        if (Math.abs(cross(c)) > .01 || Math.abs(cross(d)) > .01) continue
        const project = (p) => ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / length
        const lo = Math.max(0, Math.min(project(c), project(d)))
        const hi = Math.min(length, Math.max(project(c), project(d)))
        if (hi - lo > 1) count++
      }
    }
    return count
  })
  assert.equal(overlaps, 0, 'Different wires must not share a run')
  const press=async(name)=>{await page.getByRole('button',{name,exact:true}).click();await page.waitForTimeout(100)}
  for(const label of ['Choose a Bloc →','Add business & artwork →','Review booking →','Payment succeeds →','Send to venue review →','Reject →','Notify customer →','Initiate refund →']) await press(label)
  assert(page.url().endsWith('#refund'))
  await press('Refund fails →');assert(page.url().endsWith('#refund-failed'))
  await press('Back');assert(page.url().endsWith('#refund'))
  await press('Restart')
  for(const label of ['Choose a Bloc →','Add business & artwork →','Review booking →','Payment succeeds →','Send to venue review →','Approve →','Added to next delivery →','Open the mark →','Report a problem →']) await press(label)
  await page.getByRole('img',{name:'Current app capture: Problem reported'}).waitFor()
  assert(await page.locator('.screenshot img').evaluate(e=>e.complete && e.naturalWidth>0))
  await press('Fit all');await press('Locate current')
  for(let i=0;i<5;i++)await press('Zoom in'); await press('Locate current')
  const before=await page.locator('.board').evaluate(e=>e.scrollTop)
  await page.locator('.board').focus(); await page.keyboard.press('ArrowUp'); await page.waitForTimeout(200)
  assert(await page.locator('.board').evaluate(e=>e.scrollTop)<before)
  for(let i=0;i<5;i++)await press('Zoom in'); await press('Locate current')
  await page.screenshot({path:`/tmp/statemachine-${width}.png`})
  assert(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth))
  const labels=await page.evaluate(()=>window.__agent.snapshot().filter(x=>!x.offPage).map(x=>x.label))
  assert(labels.includes('Restart'))
  const result=await page.evaluate(()=>window.__agent.act({steps:[{ref:'Restart',action:'press'}]}))
  assert(page.url().endsWith('#browse'),JSON.stringify(result))
  assert.deepEqual(errors,[])
  await page.close();console.log(`PASS ${width}px: branches, history, screenshots, zoom, overflow, agent action`)
 }
} finally {await browser.close()}
