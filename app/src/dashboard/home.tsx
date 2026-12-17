import { For, Show } from "solid-js"
import { deliveries, short, todayIso } from "../fabricator/data"
import { findWall, totals, walls } from "./data"
import { Upcoming } from "./timeline"

// Home: what needs the venue and the next install on the left, the coming dates on the right.

const live = () => walls().filter((w) => w.state === "live")
// Things only the venue can move forward, most urgent first.
const todo = () => [
  ...live()
    .filter((w) => totals(w).review)
    .map((w) => {
      const n = totals(w).review
      return {
        href: `#/walls/${w.id}`,
        count: n,
        label: `${n === 1 ? "Bloc" : "Blocs"} to approve`,
        where: w.name,
      }
    }),
  ...walls()
    .filter((w) => w.state === "draft")
    .map((w) => ({ href: `#/walls/${w.id}`, count: null, label: "Finish setting up", where: w.name })),
]

export function Home() {
  return (
    <main class="page home">
      <h1 class="page-title">Home</h1>

      <div class="home-grid">
        <div class="home-side">
          <section class="home-todo" aria-label="Needs you">
            <h2 class="home-heading">Needs you</h2>
            <Show when={todo().length} fallback={<p class="hint">You're all caught up</p>}>
              <ul>
                <For each={todo()}>
                  {(t) => (
                    <li>
                      <a href={t.href}>
                        <span class="todo-count" data-empty={t.count ? undefined : ""}>
                          {t.count}
                        </span>
                        <span class="strong">{t.label}</span>
                        <span class="hint">{t.where}</span>
                        <span class="todo-go" aria-hidden="true">
                          →
                        </span>
                      </a>
                    </li>
                  )}
                </For>
              </ul>
            </Show>
          </section>
          <Installs />
        </div>
        <Upcoming />
      </div>
    </main>
  )
}

// The fabricator printing and installing this venue's next monthly batch of marks.
const VENUE = "Ford Performance Centre"
const FABRICATOR = "Northline Signs"

function Installs() {
  const next = () => deliveries().find((d) => d.venue === VENUE && (!d.installed || d.due >= todayIso()))
  return (
    <section class="home-section">
      <header>
        <h2 class="home-heading">Install</h2>
        <span class="hint">{FABRICATOR}</span>
      </header>
      <Show when={next()} fallback={<p class="hint">Nothing booked</p>}>
        {(d) => {
          return (
            <>
              <div class="install-next">
                <span class="hint">{d().late ? "Overdue install" : "Next install"}</span>
                <span class="payout-value">{short(d().due)}</span>
              </div>
              <ul class="install-rows">
                <For each={d().jobs}>
                  {(j) => (
                    <li>
                      <a href={`#/walls/${j.wallId}/${j.code}`}>
                        <span>{j.business}</span>
                        <span class="hint">
                          {findWall(j.wallId)?.name} · {j.code}
                        </span>
                      </a>
                    </li>
                  )}
                </For>
              </ul>
            </>
          )
        }}
      </Show>
    </section>
  )
}
