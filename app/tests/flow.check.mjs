import {chromium} from '@playwright/test'
import assert from 'node:assert/strict'
const browser = await chromium.launch({executablePath:process.env.CHROMIUM ?? '/usr/bin/chromium',args:['--no-sandbox']})
try {
 for(const width of [1440,390]) {
  const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'})
  const errors=[];page.on('pageerror',e=>errors.push(e.message))
  await page.goto('http://localhost:5173/flow/',{waitUntil:'networkidle'})
  assert.equal(await page.locator('.lane').count(),4)
  assert.equal(await page.locator('.phase').count(),5)
  const geometry = await page.evaluate(() => {
    const node = (id) => document.querySelector(`[data-node="${id}"]`)
    const onBoundary = (id, p) => {
      const el = node(id), x = p.x - parseFloat(el.style.left) - 100, y = p.y - parseFloat(el.style.top) - 70
      const shape = el.dataset.shape
      return shape === 'decision' ? Math.abs(Math.abs(x) + Math.abs(y) - 65) < .01 : shape === 'end' ? Math.abs(Math.hypot(x,y)-48)<.01 : Math.abs(Math.abs(x)-95)<.01 && Math.abs(y)<=35.01 || Math.abs(Math.abs(y)-35)<.01 && Math.abs(x)<=95.01
    }
    return {
      angled: (() => {
        let diagonals = 0
        for (const path of document.querySelectorAll('.edge-line')) {
          const coordinates = path.getAttribute('d').match(/-?\d+(?:\.\d+)?/g).map(Number)
          for (let i = 2; i < coordinates.length; i += 2) {
            const dx = Math.abs(coordinates[i] - coordinates[i - 2]), dy = Math.abs(coordinates[i + 1] - coordinates[i - 1])
            if (dx > .01 && dy > .01) {
              if (Math.abs(dx - dy) > .01) return false
              diagonals++
            }
          }
        }
        return diagonals > 0
      })(),
      needsExitRight: (() => {
        const wire = document.querySelector('[data-from="needs"][data-to="review"] .edge-line')
        const p = wire.getPointAtLength(0), next = wire.getPointAtLength(5)
        const el = node('needs')
        return Math.abs(p.x - parseFloat(el.style.left) - 195) < .01 && next.x > p.x && Math.abs(next.y - p.y) < .01
      })(),
      connected: [...document.querySelectorAll('.flow-edges g')].every(g => {
        const p = g.querySelector('.edge-line')
        return onBoundary(g.dataset.from,p.getPointAtLength(0)) && onBoundary(g.dataset.to,p.getPointAtLength(p.getTotalLength()))
      }),
      installInBlocparty: ['install','photo','installed'].every(id => {const y=parseFloat(node(id).style.top)+70;return y-35>=840 && y+35<=1200}),
      removalInBlocparty: ['remove','removed','open'].every(id => {const y=parseFloat(node(id).style.top)+70;return y>=840 && y<=1200}),
      fabricatorOnlyDelivers: [...document.querySelectorAll('[data-node]')].filter(el => parseFloat(el.style.top)+70>=1200).every(el => !/install|remov/i.test(el.textContent)),
      deliveryHandoff: document.querySelector('[data-from="delivery-day"][data-to="install"]').hasAttribute('data-handoff'),
    }
  })
  assert.deepEqual(geometry,{angled:true,needsExitRight:true,connected:true,installInBlocparty:true,removalInBlocparty:true,fabricatorOnlyDelivers:true,deliveryHandoff:true})
  const press=async(name)=>{await page.getByRole('button',{name,exact:true}).click();await page.waitForTimeout(50)}
  const book=['Find your bloc →','Add details →','Review and pay →','Payment taken →','Confirm booking →','Continue to review →','Review mark →','Make decision →']
  await press(book[0])
  await page.getByRole('img',{name:'App screenshot: Find your bloc',exact:true}).waitFor()
  await page.getByRole('button',{name:'Open page: Find your bloc',exact:true}).click()
  const overlay=page.getByRole('dialog',{name:'Find your bloc',exact:true})
  await overlay.waitFor()
  assert.equal(await overlay.locator('iframe').getAttribute('src'),'/app/?venue=rogers-centre&wall=1&step=bloc')
  const box=await overlay.boundingBox(),vp=page.viewportSize()
  assert(Math.abs(box.width-vp.width*0.9)<2&&Math.abs(box.height-vp.height*0.9)<2,'overlay is 90% of the viewport')
  await page.frameLocator('.page-overlay iframe').getByRole('heading',{name:'Select a spot',exact:true}).waitFor()
  await page.keyboard.press('Escape');await overlay.waitFor({state:'hidden'})
  await press(book[1])
  await page.getByRole('img',{name:'App screenshot: Business details',exact:true}).waitFor()
  await press('Back')
  await page.getByRole('img',{name:'App screenshot: Find your bloc',exact:true}).waitFor()
  await press(book[1])
  for(const name of book.slice(2))await press(name)
  await page.getByRole('complementary',{name:'State preview',exact:true}).getByText('No app screen for this step.',{exact:true}).waitFor()

  await press('No · decline →');await press('Automatic refund →');await press('Send refund email →')
  assert(page.url().endsWith('#refund-email'))
  await press('Restart')
  for(const name of [...book,'Yes · approve →','Update customer account →','Added automatically →','Open delivery calendar →','Download artwork →','Print →','Check print →','No · report →','Follow up →'])await press(name)
  assert(page.url().endsWith('#problem-handling'))
  await press('Back');assert(page.url().endsWith('#report'))
  await press('Fit all')
  await press('Close preview')
  const reviewNode=page.getByRole('button',{name:'Start at Review mark',exact:true})
  await reviewNode.hover()
  assert.equal(await page.locator('.flow-preview').count(),0)
  await reviewNode.focus()
  assert.equal(await page.locator('.flow-preview').count(),0)
  await reviewNode.press('Enter')
  const image=page.getByRole('img',{name:'App screenshot: Review mark',exact:true})
  await image.waitFor()
  assert(page.url().endsWith('#review'),'clicking a node starts there')
  assert.equal(await page.locator('.flow-node[data-node="review"][aria-current="step"]').count(),1)
  assert(await image.evaluate(e=>e.complete&&e.naturalWidth>0||new Promise(r=>{e.onload=()=>r(e.naturalWidth>0);e.onerror=()=>r(false)})))
  await page.getByRole('button',{name:'Open page: Review mark',exact:true}).click()
  assert.equal(await page.getByRole('dialog',{name:'Review mark',exact:true}).locator('iframe').getAttribute('src'),'/dashboard/#/walls/entrance-a')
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
