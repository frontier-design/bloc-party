import { animate, stagger } from "motion"
import { flush } from "solid-js"
import { easeOut } from "../motion-prefs"

// The same motion as the booking app: what's leaving lifts away, what arrives staggers in from below.

const OUT = { opacity: 0, y: -12 }
const IN = { opacity: [0, 1], y: [12, 0] }

// While a whole page is arriving, panels inside it don't run their own entrance.
let entering = false

// A page's sections: the page's own children, or both columns' children on a wall-style page.
const sections = (): HTMLElement[] => {
  const view = document.querySelector(".view")
  if (!view) return []
  return [...view.children].flatMap((el) =>
    el.classList.contains("wall-layout") ? [...el.children].flatMap((col) => [...col.children]) : [...el.children],
  ) as HTMLElement[]
}

async function enterPage(render: () => void) {
  entering = true
  render()
  flush()
  const els = sections()
  for (const el of els) el.style.opacity = "0"
  scrollTo({ top: 0 })
  await animate(els, IN, { ...easeOut(250), delay: stagger(0.05) })
  entering = false
}

let busy = false
let render = () => {}

// The dashboard hands over how to re-read the route.
const setRouter = (fn: () => void) => (render = fn)

// Route to a hash with the page transition. Back and forward only get the entrance.
async function navigate(hash: string) {
  if (busy || location.hash === hash) return
  busy = true
  await animate(sections(), OUT, { ...easeOut(200), delay: stagger(0.03) })
  history.pushState(null, "", hash)
  await enterPage(render)
  busy = false
}

// Swap what's inside a container (a form step, say) the same way.
async function swap(container: HTMLElement | undefined, change: () => void) {
  if (!container) return change()
  await animate([...container.children] as HTMLElement[], OUT, { ...easeOut(150), delay: stagger(0.02) })
  change()
  flush()
  const els = [...container.children] as HTMLElement[]
  for (const el of els) el.style.opacity = "0"
  await animate(els, IN, { ...easeOut(250), delay: stagger(0.05) })
}

// A side panel that opens on its own (a Bloc, a rule) staggers its parts in.
function panelIn(el: HTMLElement) {
  requestAnimationFrame(() => {
    if (entering) return
    animate([...el.children] as HTMLElement[], { opacity: [0, 1], y: [8, 0] }, { ...easeOut(200), delay: stagger(0.03) })
  })
}

// Something that opens in place (the password row) grows to its height, then fades in.
function foldOpen(el: HTMLElement) {
  requestAnimationFrame(async () => {
    const h = el.offsetHeight
    el.style.overflow = "hidden"
    el.style.opacity = "0"
    await animate(el, { height: ["0px", `${h}px`] }, easeOut(200))
    el.style.height = ""
    el.style.overflow = ""
    await animate(el, { opacity: [0, 1] }, easeOut(150))
  })
}

export { enterPage, foldOpen, navigate, panelIn, setRouter, swap }
