import "./corner-menu.css"

// A way between the prototype's pages, out of sight: hover any corner and a card sneaks out;
// click it and it grows into a menu of the three surfaces and the flow.
// A floating button, like the phone's accessibility one, opens the menu from anywhere;
// drag it and it settles on the nearest edge.
// Not inside the flow's page previews or walkthrough, which are framed.

const ROUTES = [
  { name: "Home (flow)", path: "flow/" },
  { name: "Supporter", path: "app/" },
  { name: "Venue", path: "dashboard/" },
  { name: "Fabricator", path: "fabricator/" },
]

type State = "hidden" | "peek" | "open"
type Corner = "top-left" | "top-right" | "bottom-left" | "bottom-right"

export function cornerMenu() {
  if (window.top !== window) return
  const hovers = matchMedia("(hover: hover)").matches

  const base = import.meta.env.BASE_URL
  const here = location.pathname.replace(base, "").split("/")[0] + "/"

  const backdrop = document.createElement("div")
  backdrop.className = "corner-backdrop"

  const card = document.createElement("nav")
  card.className = "corner-card"
  card.setAttribute("aria-label", "Prototype pages")
  card.tabIndex = -1
  card.innerHTML = `<p class="corner-title">Wireframes</p><button type="button" class="corner-close" aria-label="Close">×</button>`
  for (const r of ROUTES) {
    const a = document.createElement("a")
    a.href = base + r.path
    a.textContent = r.name
    a.tabIndex = -1
    if (r.path === here) a.setAttribute("aria-current", "page")
    card.append(a)
  }

  const zones = (["top-left", "top-right", "bottom-left", "bottom-right"] as Corner[]).map((corner) => {
    const zone = document.createElement("div")
    zone.className = "corner-zone"
    zone.dataset.corner = corner
    zone.addEventListener("mouseenter", () => peek(corner))
    zone.addEventListener("mouseleave", leave)
    // The card comes out under a still pointer, so the corner itself also opens the menu.
    zone.addEventListener("click", () => open(corner))
    return zone
  })

  let hide = 0
  const set = (state: State, corner?: Corner) => {
    clearTimeout(hide)
    // A different corner: jump there out of sight first, rather than slide across the screen.
    if (corner && corner !== card.dataset.corner && card.dataset.state !== "open") {
      card.style.transition = "none"
      card.dataset.corner = corner
      card.dataset.state = "hidden"
      void card.offsetWidth
      card.style.transition = ""
    }
    card.dataset.state = state
    backdrop.dataset.state = state
    for (const a of card.querySelectorAll("a")) a.tabIndex = state === "open" ? 0 : -1
  }
  const peek = (corner: Corner) => card.dataset.state !== "open" && set("peek", corner)
  // A moment's grace, so moving from the corner onto the card keeps it out.
  function leave() {
    if (card.dataset.state !== "peek") return
    hide = window.setTimeout(() => set("hidden"), 250)
  }
  const close = () => set("hidden")

  card.addEventListener("mouseenter", () => card.dataset.state === "peek" && clearTimeout(hide))
  card.addEventListener("mouseleave", leave)
  function open(corner?: Corner) {
    set("open", corner)
    // Focus goes to the menu itself, so Tab reaches the links without one looking picked.
    requestAnimationFrame(() => card.focus({ preventScroll: true }))
  }
  card.addEventListener("click", (e) => {
    if (card.dataset.state !== "peek") return
    e.preventDefault()
    open()
  })
  backdrop.addEventListener("click", close)
  card.querySelector(".corner-close")!.addEventListener("click", close)
  addEventListener("keydown", (e) => e.key === "Escape" && card.dataset.state === "open" && close())

  // Grows out of the corner nearest the button into the menu.
  const floater = floatingButton((x, y) => open(`${y < innerHeight / 2 ? "top" : "bottom"}-${x < innerWidth / 2 ? "left" : "right"}`))

  set("hidden", "top-left")
  document.body.append(backdrop, card, floater, ...(hovers ? zones : []))
}

const FLOATER_KEY = "blocparty.floater"
const GAP = 8

// Drags anywhere, settles on the nearest edge, and remembers where across the pages.
// A press that barely moves is a tap, which calls `tap` with the button's middle.
function floatingButton(tap: (x: number, y: number) => void) {
  const button = document.createElement("button")
  button.type = "button"
  button.className = "floater"
  button.setAttribute("aria-label", "Prototype pages")
  button.innerHTML = '<span></span>'

  const size = () => button.offsetWidth || 40
  const clamp = (n: number, max: number) => Math.min(Math.max(n, GAP), max - size() - GAP)
  const place = (x: number, y: number) => { button.style.left = `${x}px`; button.style.top = `${y}px` }

  // Onto whichever edge is closest, kept inside the window.
  const settle = (x: number, y: number) => {
    const s = size(), w = innerWidth, h = innerHeight
    const d = { left: x, right: w - x - s, top: y, bottom: h - y - s }
    const edge = (Object.keys(d) as (keyof typeof d)[]).reduce((a, b) => (d[a] <= d[b] ? a : b))
    const to = {
      x: edge === "left" ? GAP : edge === "right" ? w - s - GAP : clamp(x, w),
      y: edge === "top" ? GAP : edge === "bottom" ? h - s - GAP : clamp(y, h),
    }
    place(to.x, to.y)
    localStorage.setItem(FLOATER_KEY, JSON.stringify({ x: to.x / w, y: to.y / h }))
  }

  let drag: { id: number; dx: number; dy: number; x: number; y: number; moved: boolean } | undefined
  button.addEventListener("pointerdown", (e) => {
    const r = button.getBoundingClientRect()
    drag = { id: e.pointerId, dx: e.clientX - r.left, dy: e.clientY - r.top, x: e.clientX, y: e.clientY, moved: false }
    button.setPointerCapture(e.pointerId)
  })
  button.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 4) return
    drag.moved = true
    button.dataset.dragging = ""
    place(clamp(e.clientX - drag.dx, innerWidth), clamp(e.clientY - drag.dy, innerHeight))
  })
  const end = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return
    const moved = drag.moved
    drag = undefined
    delete button.dataset.dragging
    const r = button.getBoundingClientRect()
    if (moved) settle(r.left, r.top)
    else if (e.type === "pointerup") tap(r.left + r.width / 2, r.top + r.height / 2)
  }
  button.addEventListener("pointerup", end)
  button.addEventListener("pointercancel", end)
  // The keyboard has no drag, only the tap.
  button.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return
    e.preventDefault()
    const r = button.getBoundingClientRect()
    tap(r.left + r.width / 2, r.top + r.height / 2)
  })

  const saved = (() => { try { return JSON.parse(localStorage.getItem(FLOATER_KEY) ?? "") } catch { return null } })()
  requestAnimationFrame(() => {
    button.style.transition = "none"
    settle(saved ? saved.x * innerWidth : innerWidth - size() - GAP, saved ? saved.y * innerHeight : innerHeight * 0.6)
    void button.offsetWidth
    button.style.transition = ""
  })
  addEventListener("resize", () => { const r = button.getBoundingClientRect(); settle(r.left, r.top) })
  return button
}
