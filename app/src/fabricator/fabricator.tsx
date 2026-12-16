import { Button } from "@ui-sdk/solid/button"
import { Toast, ToastAction, ToastRegion, ToastTitle } from "@ui-sdk/solid/toast"
import { For, Match, onCleanup, Show, Switch } from "solid-js"
import { enterPage, setRouter } from "../dashboard/motion"
import { Money, StatementPage } from "./money"
import { columns, go, readRoute, route, section, shownStatement, toaster, topLevel, wide } from "./routes"
import { wallOf } from "./data"
import { ReportPage } from "./report"
import { WallsList, WallView } from "./walls"
import { BatchCalendar } from "./calendar"
import { Home } from "./home"

export function Fabricator() {
  // Each page starts at the top of the phone's screen.
  setRouter(() => {
    document.getElementById("root")?.scrollTo({ top: 0 })
    readRoute()
  })
  if (!location.hash) history.replaceState(null, "", "#/")
  const back = () => enterPage(readRoute)
  addEventListener("popstate", back)
  const click = (event: MouseEvent) => {
    const a = (event.target as HTMLElement).closest?.('a[href^="#/"]')
    if (!a || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
    event.preventDefault()
    go(a.getAttribute("href")!)
  }
  document.addEventListener("click", click)
  onCleanup(() => {
    removeEventListener("popstate", back)
    document.removeEventListener("click", click)
  })
  requestAnimationFrame(() => enterPage(readRoute))

  return (
    <>
      <header class="top">
        <a class="wordmark" href="#/">
          BLOCPARTY
        </a>
        <span class="org-pill">Northline Signs</span>
        <Show when={wide()}>
          <Tabs />
        </Show>
      </header>
      <div class="view">
        <Switch fallback={<WallsList />}>
          <Match when={section() === "home"}><Home /></Match>
          <Match when={section() === "calendar"}><BatchCalendar /></Match>
          <Match when={!wide() && route()[0] === "wall" && route()[3] === "report" && route()[2]}>
            {(code) => <ReportPage wall={wallOf(route()[1])} code={code()} />}
          </Match>
          <Match when={route()[0] === "wall" && route()[1]}>
            {(id) => <WallView id={id()} code={route()[2]} report={route()[3] === "report"} />}
          </Match>
          <Match when={section() === "money" && wide()}>
            <div class="split">
              <div class="list-col">
                <Money selected={shownStatement()} />
              </div>
              <div class="detail-col" ref={(el) => (columns.detail = el)}>
                <Show when={shownStatement()} keyed>
                  {(id) => <StatementPage id={id} />}
                </Show>
              </div>
            </div>
          </Match>
          <Match when={route()[0] === "money" && route()[1]}>{(id) => <StatementPage id={id()} />}</Match>
          <Match when={section() === "money"}>
            <Money />
          </Match>
        </Switch>
      </div>
      {/* On the phone the tabs sit under your thumb, on the pages they lead to. */}
      <Show when={!wide() && topLevel()}>
        <Tabs />
      </Show>
      <ToastRegion toaster={toaster} side="bottom" align="center" class="toast-region">
        {() => (
          <Toast class="toast">
            <ToastTitle class="toast-title" />
            <ToastAction class="toast-action" />
            <span class="toast-timer" aria-hidden="true" />
          </Toast>
        )}
      </ToastRegion>
    </>
  )
}

const TABS = [
  { label: "Calendar", section: "calendar", href: "#/calendar" },
  { label: "Venues", section: "walls", href: "#/venues" },
  { label: "Statements", section: "money", href: "#/money" },
] as const

function Tabs() {
  return (
    <nav class="tabs" aria-label="Fabricator">
      <Button class="home-button" aria-label="Home" aria-current={section() === "home" ? "page" : undefined} onClick={() => go("#/")}>
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d="M3 9.5 10 3l7 6.5M5 8v9h4v-5h2v5h4V8" />
        </svg>
      </Button>
      <For each={TABS}>
        {(t) => (
          <Button aria-current={section() === t.section ? "page" : undefined} onClick={() => go(t.href)}>
            {t.label}
          </Button>
        )}
      </For>
    </nav>
  )
}
