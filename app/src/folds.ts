import { animate } from "motion"
import { easeOut } from "./motion-prefs"

// Open or close a fold by animating its height to its contents', or to nothing.
const openFold = (el: HTMLElement) => {
  const to = (el.firstElementChild as HTMLElement).offsetHeight
  return animate(el, { height: [`${el.offsetHeight}px`, `${to}px`] }, easeOut(250)).then(() => {
    el.style.height = "auto"
  })
}
const closeFold = (el: HTMLElement) =>
  animate(el, { height: [`${el.offsetHeight}px`, "0px"] }, easeOut(250))

export { closeFold, openFold }
