import {chromium} from '@playwright/test'
import assert from 'node:assert/strict'
const browser = await chromium.launch({executablePath:process.env.CHROMIUM ?? '/usr/bin/chromium',args:['--no-sandbox']})
try {
 for(const width of [1440,390]) {
  const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'})
  const errors=[];page.on('pageerror',e=>errors.push(e.message))
  await page.goto('http://localhost:5173/flow/',{waitUntil:'networkidle'})
  assert.equal(await page.locator('.lane').count(),3)
  assert.equal(await page.locator('.phase').count(),5)
  const geometry = await page.evaluate(() => {
    const node = (id) => document.querySelector(`[data-node="${id}"]`)
    const onBoundary = (id, p) => {
      const el = node(id), w = parseFloat(el.style.width) / 2, h = parseFloat(el.style.height) / 2, x = p.x - parseFloat(el.style.left) - w, y = p.y - parseFloat(el.style.top) - h
      if (el.dataset.shape === 'decision') return Math.abs(Math.abs(x) / w + Math.abs(y) / h - 1) < .01
      return Math.abs(Math.abs(x)-w)<.01 && Math.abs(y)<=h+.01 || Math.abs(Math.abs(y)-h)<.01 && Math.abs(x)<=w+.01
    }
    return {
      rounded: [...document.querySelectorAll('.edge-line')].some(path => path.getAttribute('d').includes(' Q ')),
      pills: [...document.querySelectorAll('.edge-pill text')].map(t => t.textContent).includes('Yes'),
      reviewExitRight: (() => {
        const wire = document.querySelector('[data-from="review"][data-to="approve"] .edge-line')
        const p = wire.getPointAtLength(0), next = wire.getPointAtLength(5)
        const el = node('review')
        return Math.abs(p.x - parseFloat(el.style.left) - parseFloat(el.style.width)) < .01 && next.x > p.x && Math.abs(next.y - p.y) < .01
      })(),
      connected: [...document.querySelectorAll('.flow-edges g[data-from]')].every(g => {
        const p = g.querySelector('.edge-line')
        return onBoundary(g.dataset.from,p.getPointAtLength(0)) && onBoundary(g.dataset.to,p.getPointAtLength(p.getTotalLength()))
      }),
      installInFabricator: ['install','photo','installed','remove','removed'].every(id => {const y=parseFloat(node(id).style.top)+parseFloat(node(id).style.height)/2;return y-22>=585}),
      installHandoff: document.querySelector('[data-from="installed"][data-to="live-venue"]').hasAttribute('data-handoff'),
    }
  })
  assert.deepEqual(geometry,{rounded:true,pills:true,reviewExitRight:true,connected:true,installInFabricator:true,installHandoff:true})
  const press=async(name)=>{await page.getByRole('button',{name,exact:true}).click();await page.waitForTimeout(50)}
  const book=['Find your bloc →','Add details →','Review and pay →','Payment held →','Continue to review →','Make decision →']
  await press(book[0])
  await page.getByRole('img',{name:'App screenshot: Find your bloc',exact:true}).waitFor()
  await page.getByRole('button',{name:'Open page: Find your bloc',exact:true}).click()
  const overlay=page.getByRole('dialog',{name:'Find your bloc',exact:true})
  await overlay.waitFor()
  assert.equal(await overlay.locator('iframe').getAttribute('src'),'/app/?venue=rogers-centre&wall=1&step=bloc')
  const box=await overlay.boundingBox(),vp=page.viewportSize()
  assert(Math.abs(box.width-vp.width*0.96)<2&&Math.abs(box.height-vp.height*0.96)<2,'overlay is 96% of the viewport')
  await page.frameLocator('.page-overlay iframe').getByRole('heading',{name:'Select a bloc',exact:true}).waitFor()
  // Clicking outside the window closes it.
  await page.mouse.click(4,4);await overlay.waitFor({state:'hidden'})
  await press(book[1])
  await page.getByRole('img',{name:'App screenshot: Supporter details',exact:true}).waitFor()
  await press('Back')
  await page.getByRole('img',{name:'App screenshot: Find your bloc',exact:true}).waitFor()
  await press(book[1])
  for(const name of book.slice(2))await press(name)
  await page.getByRole('img',{name:'App screenshot: Approve?',exact:true}).waitFor()

  await press('Decline · with a reason →');await press('Release payment →')
  assert(page.url().endsWith('#released'))
  await press('Restart')
  for(const name of [...book,'Approve →','Release batch at cutoff →','Download logos →','Confirm batch: blocs Scheduled →','Check print →','No · report →','Ask supporter to resubmit →','Into next batch, no venue review →'])await press(name)
  assert(page.url().endsWith('#venues'))
  await press('Back');assert(page.url().endsWith('#resubmit'))
  await press('Fit all')
  await press('Close preview')
  const reviewNode=page.getByRole('button',{name:'Start at Review Bloc',exact:true})
  await reviewNode.hover()
  assert.equal(await page.locator('.flow-preview').count(),0)
  await reviewNode.focus()
  assert.equal(await page.locator('.flow-preview').count(),0)
  await reviewNode.press('Enter')
  const image=page.getByRole('img',{name:'App screenshot: Review Bloc',exact:true})
  await image.waitFor()
  assert(page.url().endsWith('#review'),'clicking a node starts there')
  assert.equal(await page.locator('.flow-node[data-node="review"][aria-current="step"]').count(),1)
  assert(await image.evaluate(e=>e.complete&&e.naturalWidth>0||new Promise(r=>{e.onload=()=>r(e.naturalWidth>0);e.onerror=()=>r(false)})))
  await page.getByRole('button',{name:'Open page: Review Bloc',exact:true}).click()
  assert.equal(await page.getByRole('dialog',{name:'Review Bloc',exact:true}).locator('iframe').getAttribute('src'),'/dashboard/#/walls/entrance-a/b5')
  await page.getByRole('button',{name:'Close page',exact:true}).click();await page.locator('.page-overlay').waitFor({state:'hidden'})
  await press('Close preview')
  await press('Zoom in');await press('Locate current')
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await page.evaluate(()=>window.__agent.act({steps:[{ref:'Restart',action:'press'}]}))
  assert(page.url().endsWith('#scan'))
  assert.deepEqual(errors,[])
  await page.close();console.log(`PASS ${width}px: independent route, lanes, phases, approval/rejection/problem branches, back, screenshot, zoom, agent`)
 }
} finally {await browser.close()}
