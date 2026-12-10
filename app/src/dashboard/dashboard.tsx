import { Button } from "@ui-sdk/solid/button"
import { Toast, ToastAction, ToastRegion, ToastTitle } from "@ui-sdk/solid/toast"
import { createSignal, For, Match, onCleanup, Show, Switch } from "solid-js"
import { AddWall } from "./add-wall"
import { Home } from "./home"
import { Money } from "./money"
import { Rules } from "./rules"
import { Team } from "./team"
import { findWall, updateWall } from "./data"
import { enterPage, navigate, setRouter } from "./motion"
import { toaster } from "./review"
import { WallView } from "./wall-view"
import { WallsList } from "./walls-list"

// Hash routes, so a refresh keeps your place: #/home, #/walls, #/walls/new, #/walls/<id>, #/walls/<id>/<bloc>, #/rules, #/money, #/team.
const parse = () => location.hash.replace(/^#\/?/, "").split("/").filter(Boolean)

const TABS = ["Walls", "Rules", "Money", "Team"]
const ROUTES: Record<string, string> = { Walls: "walls", Rules: "rules", Money: "money", Team: "team" }

export function Dashboard() {
  const [route, setRoute] = createSignal(parse())
  const sync = () => setRoute(parse())
  setRouter(sync)
  if (!location.hash) history.replaceState(null, "", "#/home")
  // Back and forward, and the first load, only get the entrance.
  const back = () => enterPage(sync)
  addEventListener("popstate", back)
  // In-panel links take the page transition too.
  const click = (event: MouseEvent) => {
    const a = (event.target as HTMLElement).closest?.('a[href^="#/"]')
    if (!a || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
    event.preventDefault()
    navigate(a.getAttribute("href")!)
  }
  document.addEventListener("click", click)
  onCleanup(() => {
    removeEventListener("popstate", back)
    document.removeEventListener("click", click)
  })
  requestAnimationFrame(() => enterPage(sync))

  const wallId = () => (route()[0] === "walls" && route()[1] && route()[1] !== "new" ? route()[1] : null)
  const draft = () => {
    const id = wallId()
    const w = id ? findWall(id) : undefined
    return w?.state === "draft" ? w : undefined
  }

  return (
    <>
      <header class="top-bar">
        <a class="wordmark" href="#/home">
          BLOCPARTY
        </a>
        <span class="venue-pill">Ford Performance Centre</span>
        <nav class="tabs" aria-label="Venue panel">
          <Button
            class="home-button"
            aria-label="Home"
            aria-current={(route()[0] ?? "home") === "home" ? "page" : undefined}
            onClick={() => navigate("#/home")}
          >
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M3 9.5 10 3l7 6.5M5 8v9h4v-5h2v5h4V8" />
            </svg>
          </Button>
          <For each={TABS}>
            {(tab) => (
              <Button
                aria-current={route()[0] === ROUTES[tab] ? "page" : undefined}
                onClick={() => ROUTES[tab] && navigate(`#/${ROUTES[tab]}`)}
              >
                {tab}
              </Button>
            )}
          </For>
        </nav>
      </header>

      <div class="view">
      <Switch fallback={<Home />}>
        <Match when={route()[0] === "rules"}>
          <Rules />
        </Match>
        <Match when={route()[0] === "money"}>
          <Money />
        </Match>
        <Match when={route()[0] === "team"}>
          <Team />
        </Match>
        <Match when={route()[1] === "new"}>
          <AddWall />
        </Match>
        <Match when={route()[0] === "empty"}>
          <WallsList empty />
        </Match>
        <Match when={wallId()}>{(id) => <WallView id={id()} code={route()[2]} />}</Match>
        <Match when={route()[0] === "walls"}>
          <WallsList />
        </Match>
      </Switch>
      </div>

      <ToastRegion toaster={toaster} side="bottom" align="center" class="toast-region">
        {() => (
          <Toast class="toast">
            <ToastTitle class="toast-title" />
            <ToastAction class="toast-action" />
            <span class="toast-timer" aria-hidden="true" />
          </Toast>
        )}
      </ToastRegion>

      <nav class="dev-panel" aria-label="Prototype controls">
        <Show when={draft()}>
          {(w) => (
            <Button onClick={() => updateWall(w().id, { checks: { measurements: true, layout: true } })}>
              Finish checks
            </Button>
          )}
        </Show>
      </nav>
    </>
  )
}
