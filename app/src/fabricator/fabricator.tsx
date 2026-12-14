import { Button } from "@ui-sdk/solid/button"
import { Toast, ToastAction, ToastRegion, ToastTitle } from "@ui-sdk/solid/toast"
import { For, Match, onCleanup, Show, Switch } from "solid-js"
import { enterPage, setRouter } from "../dashboard/motion"
import { DONE, finished, jobs, overdue, short, VERB, visits, wallOf } from "./data"
import { JobPage } from "./job"
import { Money, StatementPage } from "./money"
import { columns, go, onDone, readRoute, route, section, shownId, shownStatement, toaster, topLevel, wide } from "./routes"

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
    if (!a || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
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
        <Show
          when={wide()}
          fallback={
            <Switch fallback={<Jobs done={false} />}>
              <Match when={route()[0] === "done"}>
                <Jobs done />
              </Match>
              <Match when={route()[0] === "job" && route()[1]}>{(id) => <JobPage id={id()} />}</Match>
              <Match when={route()[0] === "money" && route()[1]}>{(id) => <StatementPage id={id()} />}</Match>
              <Match when={route()[0] === "money"}>
                <Money />
              </Match>
            </Switch>
          }
        >
          <Switch>
            <Match when={section() === "money"}>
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
            <Match when={section() === "jobs"}>
              <div class="split">
                <div class="list-col">
                  <Jobs done={onDone()} selected={shownId()} />
                </div>
                <div class="detail-col" ref={(el) => (columns.detail = el)}>
                  {/* Keyed, so each job starts fresh (no photo carried over from the last one). */}
                  <Show when={shownId()} keyed>
                    {(id) => <JobPage id={id} />}
                  </Show>
                </div>
              </div>
            </Match>
          </Switch>
        </Show>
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
  { label: "Jobs", section: "jobs", href: "#/" },
  { label: "Money", section: "money", href: "#/money" },
] as const

function Tabs() {
  return (
    <nav class="tabs" aria-label="Fabricator">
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

// `selected` is the job open beside the list on a wide screen.
function Jobs(props: { done: boolean; selected?: string }) {
  const todo = () => jobs().filter((j) => !j.done).length
  return (
    <main class="page">
      <h1 class="page-title">Jobs</h1>
      <nav class="switch" aria-label="Jobs">
        <Button aria-current={props.done ? undefined : "page"} onClick={() => go("#/")}>
          To do · {todo()}
        </Button>
        <Button aria-current={props.done ? "page" : undefined} onClick={() => go("#/done")}>
          Done
        </Button>
      </nav>
      <Show when={props.done} fallback={<ToDo selected={props.selected} />}>
        <ul class="done-list">
          <For each={finished()}>
            {(j) => (
              <li>
                <a href={`#/job/${j.id}`} aria-current={j.id === props.selected ? "true" : undefined}>
                  <Show when={j.done!.photo} fallback={<span class="thumb x-box" aria-hidden="true" />}>
                    {(src) => <img class="thumb" src={src()} alt="" />}
                  </Show>
                  <span class="job-text">
                    <span class="job-name">
                      {j.business} · {j.code}
                    </span>
                    <span class="hint">
                      {DONE[j.kind]} {short(j.done!.on)} · {wallOf(j.wallId).name}
                    </span>
                  </span>
                </a>
              </li>
            )}
          </For>
        </ul>
      </Show>
    </main>
  )
}

// One group per wall, so a visit's jobs sit together; the most urgent wall comes first.
function ToDo(props: { selected?: string }) {
  return (
    <Show when={visits().length} fallback={<p class="hint">You're all caught up</p>}>
      <For each={visits()}>
        {(v) => (
          <section class="visit">
            <h2 class="visit-title">{v.wall.name}</h2>
            <p class="hint">
              {v.wall.venue} · {v.wall.location}
            </p>
            <ul class="job-list">
              <For each={v.jobs}>
                {(j) => (
                  <li>
                    <a href={`#/job/${j.id}`} aria-current={j.id === props.selected ? "true" : undefined}>
                      <span class="kind">{VERB[j.kind]}</span>
                      <span class="job-text">
                        <span class="job-name">
                          {j.business} · {j.code}
                        </span>
                        <Show when={j.problem}>
                          <span class="hint">Problem reported</span>
                        </Show>
                      </span>
                      <span class="due" data-late={overdue(j) ? "" : undefined}>
                        {overdue(j) ? `Overdue · ${short(j.due)}` : short(j.due)}
                      </span>
                    </a>
                  </li>
                )}
              </For>
            </ul>
          </section>
        )}
      </For>
    </Show>
  )
}
