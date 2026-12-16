import "./corner-menu.css"

// A way between the prototype's pages, out of sight: hover any corner and a card sneaks out;
// click it and it grows into a menu of the three surfaces and the flow.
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
  if (window.top !== window || !matchMedia("(hover: hover)").matches) return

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

  set("hidden", "top-left")
  document.body.append(backdrop, card, ...zones)
}
