import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']})
try {
 for(const width of [1440,390]) {
  const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'})
  const errors=[];page.on('pageerror',e=>errors.push(e.message))
  await page.goto('http://localhost:5173/flow/',{waitUntil:'networkidle'})
  assert.equal(await page.locator('.lane').count(),4)
  assert.equal(await page.locator('.phase').count(),5)
  const press=async(name)=>{await page.getByRole('button',{name,exact:true}).click();await page.waitForTimeout(50)}
  const book=['Find your bloc →','Add details →','Review & pay →','Payment taken →','Confirm booking →','Continue to review →','Review mark →','Make decision →']
  for(const name of book)await press(name)
  await press('No · decline →');await press('Automatic refund →');await press('Send refund email →')
  assert(page.url().endsWith('#refund-email'))
  await press('Restart')
  for(const name of [...book,'Yes · approve →','Update customer account →','Prepare delivery →','Update venue progress →','Make print file →','Open delivery calendar →','Download artwork →','Print →','Assemble draft →','Check draft →','No · report →','Follow up →'])await press(name)
  assert(page.url().endsWith('#problem-handling'))
  await press('Back');assert(page.url().endsWith('#report'))
  await press('Fit all')
  await page.getByRole('button',{name:'Preview Review',exact:true}).focus()
  const image=page.getByRole('img',{name:'App screenshot: Review',exact:true})
  await image.waitFor()
  assert(await image.evaluate(e=>e.complete&&e.naturalWidth>0))
  await press('Close preview')
  await press('Zoom in');await press('Locate current')
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await page.evaluate(()=>window.__agent.act({steps:[{ref:'Restart',action:'press'}]}))
  assert(page.url().endsWith('#scan'))
  assert.deepEqual(errors,[])
  await page.close();console.log(`PASS ${width}px: independent route, lanes, phases, approval/rejection/problem branches, back, screenshot, zoom, agent`)
 }
} finally {await browser.close()}
