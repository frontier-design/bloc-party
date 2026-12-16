// Walkthrough primitives: a stage of same-origin iframes, a fake cursor that clicks and types in
// them, and a minimap clipped from the flow chart. A script is a list of steps; each step is an
// async function given these as `ctx`. With `fast` on, a step runs with no motion, so earlier steps
// can be replayed instantly to rebuild the state that going back needs.

export type Device = 'phone' | 'desktop'
export type Enter = 'right' | 'left' | 'fade'
/** A CSS selector, or `text=…` (exact), `text^=…` (starts with), `text*=…` (contains), matched
 *  against an element's aria-label or text. The deepest visible match wins. */
export type Target = string

export type Ctx = {
  fast: boolean
  /** Show a page; another one showing leaves the opposite way. With `keep`, a page already up shows as it was left. */
  frame: (name: string, options: { src: string; device: Device; enter?: Enter; keep?: boolean }) => Promise<void>
  move: (target: Target) => Promise<HTMLElement>
  click: (target: Target) => Promise<HTMLElement>
  type: (target: Target, text: string) => Promise<void>
  /** Keys pressed together, like `Meta+Shift+Enter`, sent to whatever has focus. */
  key: (combo: string) => Promise<void>
  /** Puts a stand-in picture into a file input, as if a photo were just taken. */
  photo: (target: Target) => Promise<void>
  waitFor: (target: Target, timeout?: number) => Promise<HTMLElement>
  wait: (ms: number) => Promise<void>
}

export type Step = {
  title: string
  node?: string
  /** Puts the pages where they are just before this step, directly (deep links, a click or two),
   *  so the walkthrough can open on it without playing the steps before. */
  from?: (ctx: Ctx) => Promise<void>
  run: (ctx: Ctx) => Promise<void>
}
export type Script = { title: string; reset?: () => void; steps: Step[] }

const SIZES: Record<Device, { w: number; h: number }> = { phone: { w: 390, h: 844 }, desktop: { w: 1280, h: 800 } }
const EASE = 'cubic-bezier(.2,.8,.2,1)'
const sleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms))
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export function find(doc: Document, target: Target): HTMLElement | null {
  // Shown, and not clipped away by a folded section.
  const visible = (el: Element) => {
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false
    const r = el.getBoundingClientRect()
    if (r.width < 1 || r.height < 1) return false
    for (let up = el.parentElement; up && up !== doc.body && up !== doc.documentElement; up = up.parentElement) {
      const style = getComputedStyle(up)
      // A scrolling box can bring it into view, so boxes past it don't matter; only a clipping box hides.
      if (/auto|scroll/.test(style.overflowX + style.overflowY)) break
      if (!/hidden|clip/.test(style.overflowX + style.overflowY)) continue
      const box = up.getBoundingClientRect()
      if (r.bottom <= box.top + 1 || r.top >= box.bottom - 1 || r.right <= box.left + 1 || r.left >= box.right - 1) return false
    }
    return true
  }
  const text = /^text([*^]?)=(.*)$/s.exec(target)
  if (!text) return ([...doc.querySelectorAll<HTMLElement>(target)].find(visible) ?? null)
  const [, op, want] = text
  const hit = (el: Element) => {
    const said = (el.getAttribute('aria-label') ?? el.textContent ?? '').replace(/\s+/g, ' ').trim()
    return op === '*' ? said.includes(want) : op === '^' ? said.startsWith(want) : said === want
  }
  const all = [...doc.body.querySelectorAll<HTMLElement>('*')].filter((el) => hit(el) && visible(el))
  return all.find((el) => !all.some((other) => other !== el && el.contains(other))) ?? null
}

type Frame = { el: HTMLElement; iframe: HTMLIFrameElement; device: Device }

export class Stage {
  fast = false
  private frames = new Map<string, Frame>()
  private current?: Frame
  private cursor: HTMLElement
  private at = { x: -40, y: -40 }
  private observer: ResizeObserver

  constructor(private root: HTMLElement) {
    this.cursor = document.createElement('div')
    this.cursor.className = 'wt-cursor'
    this.cursor.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 2 L4 19 L8.5 14.8 L11.6 21.6 L14.6 20.3 L11.5 13.6 L17.6 13.6 Z" /></svg>'
    root.append(this.cursor)
    this.observer = new ResizeObserver(() => this.frames.forEach((f) => this.fit(f)))
    this.observer.observe(root)
  }

  destroy() { this.observer.disconnect() }

  /** Drops every page and hides the cursor, for a replay from the start. */
  reset() {
    this.frames.forEach((f) => f.el.remove())
    this.frames.clear()
    this.current = undefined
    delete this.root.dataset.device
    this.place(-40, -40, 0)
  }

  private fit(f: Frame) {
    const room = this.root.getBoundingClientRect()
    if (!room.width || !room.height) return
    // A desktop page fills the stage: its width is fixed and its height takes the stage's shape.
    if (f.device === 'desktop') {
      const scale = room.width / SIZES.desktop.w
      f.iframe.height = String(Math.round(room.height / scale))
      f.el.style.scale = String(scale)
      return
    }
    // offsetWidth/Height ignore the scale, so this is the frame's own size.
    // A phone uses the stage's full height; the overlay around it already gives it room.
    f.el.style.scale = String(Math.min(room.width / f.el.offsetWidth, room.height / f.el.offsetHeight, 1))
  }

  private doc() {
    const doc = this.current?.iframe.contentDocument
    if (!doc) throw new Error('Walkthrough: no page is showing')
    return doc
  }

  async frame(name: string, { src, device, enter = 'fade', keep }: { src: string; device: Device; enter?: Enter; keep?: boolean }) {
    let f = this.frames.get(name)
    const kept = keep && f
    if (!f) {
      const el = document.createElement('div')
      el.className = 'wt-frame'
      el.dataset.device = device
      el.style.opacity = '0'
      const iframe = document.createElement('iframe')
      iframe.title = name
      iframe.width = String(SIZES[device].w)
      iframe.height = String(SIZES[device].h)
      el.append(iframe)
      this.root.insertBefore(el, this.cursor)
      f = { el, iframe, device }
      this.frames.set(name, f)
    }
    const was = f.iframe.getAttribute('src')
    if (kept) {
      // Keep the page as it stands.
    } else if (was && was !== src && was.split('#')[0] === src.split('#')[0]) {
      // Same page, another hash: the app routes in place and the iframe fires no load.
      f.iframe.setAttribute('src', src)
      f.iframe.contentWindow!.location.hash = new URL(src, location.href).hash
      await sleep(100)
    } else if (was !== src) {
      const loaded = new Promise((done) => f!.iframe.addEventListener('load', done, { once: true }))
      f.iframe.src = src
      await loaded
    }
    this.fit(f)
    const before = this.current
    if (before === f) return
    this.current = f
    // The stage says which kind of page shows, so what holds it can dress to match.
    this.root.dataset.device = f.device
    const ms = this.fast || still() ? 0 : 650
    const dx = enter === 'right' ? 30 : enter === 'left' ? -30 : 0
    this.cursor.style.opacity = '0'
    f.el.hidden = false
    f.el.getAnimations().forEach((a) => a.cancel())
    const moves = [f.el.animate([{ opacity: 0, transform: `translateX(${dx}%)` }, { opacity: 1, transform: 'none' }], { duration: ms, easing: EASE, fill: 'forwards' })]
    if (before) {
      before.el.getAnimations().forEach((a) => a.cancel())
      moves.push(before.el.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-dx}%)` }], { duration: ms, easing: EASE, fill: 'forwards' }))
    }
    await Promise.all(moves.map((m) => m.finished))
    if (before) before.el.hidden = true
  }

  async waitFor(target: Target, timeout = 10000) {
    const until = Date.now() + timeout
    for (;;) {
      const el = this.current?.iframe.contentDocument && find(this.doc(), target)
      if (el) return el
      if (Date.now() > until) throw new Error(`Walkthrough: nothing matches ${target}`)
      await sleep(50)
    }
  }

  async wait(ms: number) { if (!this.fast) await sleep(ms) }

  // Where an element in the showing page sits on the stage.
  private point(el: HTMLElement) {
    const iframe = this.current!.iframe, frame = iframe.getBoundingClientRect(), scale = frame.width / iframe.offsetWidth
    const r = el.getBoundingClientRect(), room = this.root.getBoundingClientRect()
    return { x: frame.left - room.left + (r.left + r.width / 2) * scale, y: frame.top - room.top + (r.top + r.height / 2) * scale }
  }

  private place(x: number, y: number, ms: number) {
    const from = `translate(${this.at.x}px, ${this.at.y}px)`, to = `translate(${x}px, ${y}px)`
    this.at = { x, y }
    return this.cursor.animate([{ transform: from }, { transform: to }], { duration: ms, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }).finished
  }

  async move(target: Target) {
    const el = await this.waitFor(target)
    const view = el.ownerDocument.defaultView!, r = el.getBoundingClientRect()
    if (r.top < 0 || r.bottom > view.innerHeight) {
      el.scrollIntoView({ block: 'center', behavior: this.fast || still() ? 'instant' : 'smooth' })
      await this.wait(500)
    }
    const p = this.point(el)
    const fresh = this.cursor.style.opacity === '0'
    if (fresh) await this.place(p.x + 60, p.y + 80, 0)
    this.cursor.style.opacity = '1'
    const ms = this.fast || still() ? 0 : Math.min(900, Math.max(300, Math.hypot(p.x - this.at.x, p.y - this.at.y) * 1.4))
    await this.place(p.x, p.y, ms)
    return el
  }

  async click(target: Target) {
    let el = await this.move(target)
    // The page may have redrawn it while the cursor travelled; click what's there now.
    if (!el.isConnected) el = await this.waitFor(target)
    if (!this.fast) {
      const ring = document.createElement('span')
      ring.className = 'wt-ring'
      ring.style.translate = `${this.at.x}px ${this.at.y}px`
      this.root.append(ring)
      ring.animate([{ scale: 0.2, opacity: 0.6 }, { scale: 1, opacity: 0 }], { duration: 450, easing: 'ease-out' }).finished.then(() => ring.remove())
      this.cursor.firstElementChild!.animate([{ scale: 1 }, { scale: 0.82 }, { scale: 1 }], { duration: 220 })
      await sleep(120)
    }
    const view = el.ownerDocument.defaultView as Window & typeof globalThis
    const base = { bubbles: true, cancelable: true, composed: true, view, button: 0 }
    const pointer = { ...base, pointerId: 1, isPrimary: true, pointerType: 'mouse' }
    el.dispatchEvent(new view.PointerEvent('pointerdown', pointer))
    el.dispatchEvent(new view.MouseEvent('mousedown', base))
    el.focus({ preventScroll: true })
    el.dispatchEvent(new view.PointerEvent('pointerup', pointer))
    el.dispatchEvent(new view.MouseEvent('mouseup', base))
    el.dispatchEvent(new view.MouseEvent('click', base))
    await this.wait(350)
    return el
  }

  async type(target: Target, text: string) {
    const el = (await this.click(target)) as HTMLInputElement
    const view = el.ownerDocument.defaultView as Window & typeof globalThis
    const proto = el instanceof view.HTMLTextAreaElement ? view.HTMLTextAreaElement.prototype : view.HTMLInputElement.prototype
    const set = Object.getOwnPropertyDescriptor(proto, 'value')!.set!
    for (let i = this.fast ? text.length : 1; i <= text.length; i++) {
      set.call(el, text.slice(0, i))
      el.dispatchEvent(new view.Event('input', { bubbles: true }))
      await this.wait(45)
    }
    el.dispatchEvent(new view.Event('change', { bubbles: true }))
  }

  async key(combo: string) {
    const parts = combo.split('+'), key = parts.pop()!
    const doc = this.doc(), view = doc.defaultView as Window & typeof globalThis
    const init = { key, bubbles: true, cancelable: true, metaKey: parts.includes('Meta'), ctrlKey: parts.includes('Control'), shiftKey: parts.includes('Shift'), altKey: parts.includes('Alt') }
    const at = (doc.activeElement as HTMLElement | null) ?? doc.body
    at.dispatchEvent(new view.KeyboardEvent('keydown', init))
    at.dispatchEvent(new view.KeyboardEvent('keyup', init))
    await this.wait(300)
  }

  async photo(target: Target) {
    const doc = this.doc(), view = doc.defaultView as Window & typeof globalThis
    const input = doc.querySelector<HTMLInputElement>(target)
    if (!input) throw new Error(`Walkthrough: nothing matches ${target}`)
    const canvas = doc.createElement('canvas')
    canvas.width = 320
    canvas.height = 240
    const g = canvas.getContext('2d')!
    g.fillStyle = '#ddd'
    g.fillRect(0, 0, 320, 240)
    g.fillStyle = '#999'
    g.fillRect(90, 60, 140, 120)
    const blob = await new Promise<Blob>((done) => canvas.toBlob((b) => done(b!), 'image/png'))
    const files = new view.DataTransfer()
    files.items.add(new view.File([blob], 'install.png', { type: 'image/png' }))
    input.files = files.files
    input.dispatchEvent(new view.Event('change', { bubbles: true }))
    await this.wait(400)
  }

  ctx(): Ctx {
    const stage = this
    return {
      get fast() { return stage.fast },
      frame: (name, options) => stage.frame(name, options),
      move: (t) => stage.move(t),
      click: (t) => stage.click(t),
      type: (t, text) => stage.type(t, text),
      key: (combo) => stage.key(combo),
      photo: (t) => stage.photo(t),
      waitFor: (t, timeout) => stage.waitFor(t, timeout),
      wait: (ms) => stage.wait(ms),
    }
  }
}

/** A live crop of the flow chart: a copy of its drawing, panned so a step sits in the middle. */
export class Minimap {
  private world: HTMLElement

  constructor(private root: HTMLElement, source: HTMLElement, private zoom = 0.5) {
    this.world = source.cloneNode(true) as HTMLElement
    this.world.inert = true
    this.world.setAttribute('aria-hidden', 'true')
    this.world.classList.add('wt-minimap-world')
    this.world.style.transform = ''
    root.append(this.world)
  }

  focus(node: { id: string; x: number; y: number }, fast = false) {
    this.world.querySelectorAll('[data-current]').forEach((el) => el.removeAttribute('data-current'))
    this.world.querySelectorAll('[data-active]').forEach((el) => el.removeAttribute('data-active'))
    this.world.querySelector(`[data-node="${node.id}"]`)?.setAttribute('data-current', '')
    this.world.querySelectorAll(`[data-from="${node.id}"]`).forEach((el) => el.setAttribute('data-active', ''))
    const { width, height } = this.root.getBoundingClientRect()
    this.world.style.transition = fast || still() ? 'none' : ''
    this.world.style.transform = `translate(${width / 2 - node.x * this.zoom}px, ${height / 2 - node.y * this.zoom}px) scale(${this.zoom})`
  }
}
