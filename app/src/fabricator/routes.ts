import { createToaster } from "@ui-sdk/solid/toast"
import { createSignal } from "solid-js"
import { navigate, swap } from "../dashboard/motion"
import { findJob, finished, visits } from "./data"
import { statements } from "./pay"

export const toaster = createToaster({ duration: 8000 })

// Hash routes: #/ jobs to do, #/done, #/job/<id>, #/money, #/money/<month>.
const parts = (hash: string) => hash.replace(/^#\/?/, "").split("/").filter(Boolean)
const parse = () => parts(location.hash)
export const [route, setRoute] = createSignal(parse())
export const readRoute = () => setRoute(parse())

// From 900px wide the list and the open job sit side by side; narrower, it's the phone.
const query = matchMedia("(min-width: 900px)")
export const [wide, setWide] = createSignal(query.matches)
query.addEventListener("change", (e) => setWide(e.matches))

// Which tab the list shows: Done for a finished job, so the open job is always in the list.
const doneTab = ([page, id]: string[]) => page === "done" || (page === "job" && !!findJob(id ?? "")?.done)
export const onDone = () => doneTab(route())

// The two sections, as the tabs name them.
export const section = () => (route()[0] === "money" ? "money" : "jobs")

// A top-level page, where the phone shows the tabs (a job or a statement has its own way back).
export const topLevel = () => !(route()[0] === "job" || (route()[0] === "money" && route()[1]))

// The statement beside the list: the one opened, or else the latest.
export const shownStatement = () => (route()[0] === "money" && route()[1]) || statements()[0]?.id

// What the left column shows on a wide screen: moving within one list only swaps the right column.
const listOf = (p: string[]) => (p[0] === "money" ? "money" : doneTab(p) ? "done" : "todo")

// The job beside the list: the one opened, or else the first in the tab.
export const shownId = () => {
  const [page, id] = route()
  if (page === "job") return id
  return page === "done" ? finished()[0]?.id : visits()[0]?.jobs[0]?.id
}

export const columns: { detail?: HTMLElement } = {}

// Phone: the whole page moves. Wide: within one list only the right column swaps; anything else
// is a page change. `change` runs inside the transition, so the list updates in step.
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
  const list = listOf(route())
  if (!wide() || listOf(parts(hash)) !== list) {
    change?.()
    return navigate(hash)
  }
  if (location.hash === hash && !change) return
  return swap(columns.detail, () => {
    change?.()
    if (location.hash !== hash) history.pushState(null, "", hash)
    readRoute()
    scrollTo({ top: 0 })
  })
}
