import { createToaster } from "@ui-sdk/solid/toast"
import { createSignal } from "solid-js"
import { navigate, swap } from "../dashboard/motion"
import { statements } from "./pay"

export const toaster = createToaster({ duration: 8000 })

// Hash routes: #/ home, #/calendar (or #/calendar/<install day>), #/venues, #/wall/<id>, #/wall/<id>/<code>, #/wall/<id>/<code>/report, #/money, #/money/<month>.
const parts = (hash: string) => hash.replace(/^#\/?/, "").split("/").filter(Boolean)
const parse = () => parts(location.hash)
export const [route, setRoute] = createSignal(parse())
export const readRoute = () => setRoute(parse())

// From 900px wide the wall and its side panel sit side by side; narrower, it's the phone.
const query = matchMedia("(min-width: 900px)")
export const [wide, setWide] = createSignal(query.matches)
query.addEventListener("change", (e) => setWide(e.matches))

// Top-level navigation sections.
export const section = () => (route()[0] === "money" ? "money" : route()[0] === "venues" || route()[0] === "wall" ? "walls" : route()[0] === "calendar" ? "calendar" : "home")

// A top-level page, where the phone shows the tabs (a wall or a statement has its own way back).
export const topLevel = () => !(route()[0] === "wall" || (route()[0] === "money" && route()[1]))

// The statement beside the list: the one opened, or else the latest.
export const shownStatement = () => (route()[0] === "money" && route()[1]) || statements()[0]?.id

// The page a route sits on: moving within one only swaps its side panel.
// On the phone a statement or a report is its own page, but a brick still opens under its wall.
const pageOf = (p: string[]) =>
  p[0] === "wall" ? (p[3] === "report" && !wide() ? `report/${p[1]}/${p[2]}` : `wall/${p[1]}`) : p[0] === "money" ? (wide() || !p[1] ? "money" : `money/${p[1]}`) : p[0] === "venues" ? "walls" : p[0] === "calendar" ? "calendar" : "home"

export const columns: { detail?: HTMLElement } = {}

// `change` runs inside the transition, so what's shown updates in step.
// One move at a time: a page change that starts mid-swap fights it for the same elements.
// A change asked for mid-move (a job marked done) still happens, just without the transition.
let moving = false
export async function go(hash: string, change?: () => void) {
  if (moving) return change?.()
  moving = true
  try {
    await move(hash, change)
  } finally {
    moving = false
  }
}

function move(hash: string, change?: () => void) {
  if (pageOf(parts(hash)) !== pageOf(route())) {
    change?.()
    return navigate(hash)
  }
  if (location.hash === hash && !change) return
  return swap(columns.detail, () => {
    change?.()
    if (location.hash !== hash) history.pushState(null, "", hash)
    readRoute()
  })
}
