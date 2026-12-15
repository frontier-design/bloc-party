import { For, Show } from "solid-js"
import { deliveries, short, todayIso } from "../fabricator/data"
import { findWall, totals, walls, type Wall } from "./data"
import { MONEY } from "./money"
import { rules, taken } from "./rules"

// Home answers "what needs me?" first, then how the walls are doing, then money and rules at a glance.

const size = (w: Wall) => w.rows * w.perRow
const live = () => walls().filter((w) => w.state === "live")
const SHOWN = 3

type Sub = { href: string; name: string; note: string }

// Blocs waiting on approval, soonest deadline first.
const waiting = (w: Wall): Sub[] =>
  Object.entries(w.blocs)
    .filter(([, b]) => b.status === "review")
    .sort(([, a], [, b]) => (a.dates?.due ?? "").localeCompare(b.dates?.due ?? "", undefined, { numeric: true }))
    .map(([code, b]) => ({
      href: `#/walls/${w.id}/${code}`,
      name: `${b.business} · ${code}`,
      note: b.dates?.due ? `Approve by ${b.dates.due}` : "",
    }))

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
  const sum = (key: "installed" | "open") => live().reduce((n, w) => n + totals(w)[key], 0)

  return (
    <main class="page home">
      <h1 class="page-title">Home</h1>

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

      <div class="home-grid">
        <section class="home-section home-walls">
          <header>
            <h2 class="home-heading">Walls</h2>
            <span class="hint">
              {sum("installed")} on the wall · {sum("open")} open
            </span>
            <a class="home-more" href="#/walls">
              All walls →
            </a>
          </header>
          <ul class="wall-rows">
            <For each={walls()}>
              {(w) => {
                const t = () => totals(w)
                const pct = (n: number) => `${(n / size(w)) * 100}%`
                return (
                  <li>
                    <a href={`#/walls/${w.id}`}>
                      <span class="wall-row-name">
                        <span class="strong">{w.name}</span>
                        <span class="hint">{w.location}</span>
                      </span>
                      <Show
                        when={w.state === "live"}
                        fallback={
                          <span class="wall-row-meter">
                            <span class="pill">Draft</span>
                          </span>
                        }
                      >
                        <span class="wall-row-meter">
                          <span class="meter" role="img" aria-label={`${t().installed + t().removal} of ${size(w)} on the wall`}>
                            <span class="meter-on" style={{ width: pct(t().installed + t().removal) }} />
                            <span class="meter-booked" style={{ width: pct(t().approved + t().review) }} />
                          </span>
                          <span class="hint">
                            {t().installed + t().removal} of {size(w)} on the wall
                          </span>
                        </span>
                      </Show>
                    </a>
                    <Subs list={waiting(w)} more={`#/walls/${w.id}`} />
                  </li>
                )
              }}
            </For>
          </ul>
          <p class="meter-key hint">
            <span class="key-on" /> On the wall <span class="key-booked" /> Booked <span class="key-open" /> Open
          </p>
        </section>

        <div class="home-side">
          <Installs />

          <section class="home-section">
            <header>
              <h2 class="home-heading">Money</h2>
              <a class="home-more" href="#/money">
                Statements →
              </a>
            </header>
            <div class="payout">
              <span class="hint">{MONEY[0].label}</span>
              <span class="payout-value">{MONEY[0].value}</span>
            </div>
            <dl class="home-figures">
              <For each={MONEY.slice(1)}>
                {(s) => (
                  <div>
                    <dt class="hint">{s.label}</dt>
                    <dd class="strong">{s.value}</dd>
                  </div>
                )}
              </For>
            </dl>
          </section>

          <section class="home-section">
            <header>
              <h2 class="home-heading">Rules</h2>
              <a class="home-more" href="#/rules">
                Edit →
              </a>
            </header>
            <ul class="rule-rows">
              <For each={rules()}>
                {(r) => {
                  const full = () => r.kind === "Capped" && taken(r.category) >= Number(r.cap)
                  return (
                    <li>
                      <span>{r.category}</span>
                      <span class={full() ? "strong" : "hint"}>
                        {r.kind === "Capped" ? `${taken(r.category)} of ${r.cap}${full() ? " · full" : ""}` : ""}
                      </span>
                      <span class="pill" data-kind={r.kind}>
                        {r.kind}
                      </span>
                    </li>
                  )
                }}
              </For>
            </ul>
          </section>
        </div>
      </div>
    </main>
  )
}

// Blocs awaiting approval under their wall: a few, then a link to the rest.
function Subs(props: { list: Sub[]; more: string }) {
  return (
    <Show when={props.list.length}>
      <ul class="todo-subs">
        <For each={props.list.slice(0, SHOWN)}>
          {(s) => (
            <li>
              <a href={s.href}>
                <span>{s.name}</span>
                <span class="hint">{s.note}</span>
              </a>
            </li>
          )}
        </For>
        <Show when={props.list.length > SHOWN}>
          <li>
            <a href={props.more} class="hint">
              {props.list.length - SHOWN} more…
            </a>
          </li>
        </Show>
      </ul>
    </Show>
  )
}

// The fabricator printing this venue's next monthly delivery; Blocparty installs it once it arrives.
const VENUE = "Ford Performance Centre"
const FABRICATOR = "Northline Signs"

function Installs() {
  const next = () => deliveries().find((d) => d.venue === VENUE && (!d.delivered || d.due >= todayIso()))
  return (
    <section class="home-section">
      <header>
        <h2 class="home-heading">Delivery</h2>
        <span class="hint">{FABRICATOR}</span>
      </header>
      <Show when={next()} fallback={<p class="hint">Nothing booked</p>}>
        {(d) => {
          const done = () => d().printed
          return (
            <>
              <div class="install-next">
                <span class="hint">{d().late ? "Overdue delivery" : "Next delivery"}</span>
                <span class="payout-value">{short(d().due)}</span>
              </div>
              <div class="install-progress">
                <span class="meter" role="img" aria-label={`${done()} of ${d().jobs.length} printed`}>
                  <span class="meter-on" style={{ width: `${(done() / d().jobs.length) * 100}%` }} />
                </span>
                <span class="hint">
                  {done()} of {d().jobs.length} printed
                </span>
              </div>
              <ul class="install-rows">
                <For each={[...d().jobs.filter((j) => !j.printed), ...d().jobs.filter((j) => j.printed)]}>
                  {(j) => (
                    <li>
                      <a href={`#/walls/${j.wallId}/${j.code}`} data-done={j.printed ? "" : undefined}>
                        <span>{j.business}</span>
                        <span class="hint">
                          {findWall(j.wallId)?.name} · {j.code}
                        </span>
                        <span class={j.problem && !j.printed ? "strong" : "hint"}>{j.delivered ? "Delivered" : j.printed ? `Printed ${short(j.printed)}` : j.problem ? "Problem" : "To print"}</span>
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
