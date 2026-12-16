import { For, Show } from "solid-js"
import { deliveries, PRINT_CUTOFF_DAYS, short, todayIso, type Delivery } from "./data"
import { $, statements } from "./pay"

// Home answers "what needs me?" first, then the install days coming up, like the venue's home.

const SOON_DAYS = 21
const inDays = (iso: string) => Math.round((new Date(`${iso}T00:00`).getTime() - new Date(`${todayIso()}T00:00`).getTime()) / 86400000)
const dayHref = (d: Delivery) => `#/calendar/${d.due}`
const upcoming = () => deliveries().filter((d) => !d.installed)

type Todo = { href: string; count: number | null; label: string; where: string }

// Things only the fabricator can move forward, most urgent first: problems, then each install day
// coming up soon, by what it still needs.
const todo = (): Todo[] => {
  const problems = upcoming().flatMap((d) => d.todo.filter((j) => j.problem).map((j) => ({ j, d })))
  const soon = upcoming().filter((d) => d.late || inDays(d.due) <= SOON_DAYS)
  return [
    ...problems.map(({ j, d }) => ({ href: `#/wall/${j.wallId}/${j.code}`, count: null, label: j.problem!, where: `${j.business} · ${j.code} · ${short(d.due)}` })),
    ...soon.flatMap((d): Todo[] => {
      const unprinted = d.jobs.filter((j) => !j.printed)
      const toPrint = unprinted.filter((j) => !j.problem).length
      const where = `${d.venue} · ${short(d.due)}`
      if (d.late) return [{ href: dayHref(d), count: d.todo.length, label: "Overdue install", where }]
      if (toPrint) return [{ href: dayHref(d), count: toPrint, label: "To print", where }]
      // Only a problem left: its own row already says so.
      if (unprinted.length) return []
      return [{ href: dayHref(d), count: null, label: "Ready to install", where }]
    }),
  ]
}

export function Home() {
  const next = () => statements().find((s) => !s.paid)
  return (
    <main class="page home">
      <h1 class="visually-hidden">Home</h1>

      <div class="home-row">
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
      <div class="home-top">
        <section class="home-section">
          <header>
            <h2 class="home-heading">Payout</h2>
            <a class="home-more" href="#/money">
              Statements →
            </a>
          </header>
          <Show when={next()} fallback={<p class="hint">Nothing due</p>}>
            {(s) => (
              <div class="install-next">
                <span class="hint">Next payout · {short(s().payDate)}</span>
                <span class="stat-value">{$(s().total)}</span>
              </div>
            )}
          </Show>
        </section>
      </div>
      </div>

      <Timeline />
    </main>
  )
}

const DAY = 44 // px per day
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
const addDays = (isoDay: string, n: number) => {
  const d = new Date(`${isoDay}T00:00`)
  d.setDate(d.getDate() + n)
  return iso(d)
}

// A strip of days you can pan. The install days chain along it: each runs from the one before
// (the first from today) to its own day, drawn as a box; green once all printed, orange until.
// Today is a line; Today brings it back into view.
function Timeline() {
  const first = () => addDays(todayIso(), -7)
  const days = () => {
    const last = deliveries().at(-1)?.due ?? todayIso()
    const list: string[] = []
    for (let d = first(); d <= addDays(last, 7); d = addDays(d, 1)) list.push(d)
    return list
  }
  const rows = () => upcoming()
  const x = (day: string) => (inDays(day) - inDays(first())) * DAY

  let strip: HTMLDivElement | undefined
  const toToday = (smooth: boolean) => strip?.scrollTo({ left: x(todayIso()) - DAY * 4, behavior: smooth ? "smooth" : "instant" })
  requestAnimationFrame(() => toToday(false))

  // Drag to pan; a drag that moved isn't also a click on a bar.
  let drag: { x: number; left: number; moved: boolean } | undefined
  return (
    <section class="home-section gantt">
      <header>
        <h2 class="home-heading">Install days</h2>
        <button type="button" class="gantt-today" onClick={() => toToday(true)}>
          Today
        </button>
      </header>
      <div
        class="gantt-strip"
        ref={(el) => {
          strip = el
          el.addEventListener(
            "click",
            (e) => {
              if (!drag?.moved) return
              e.preventDefault()
              e.stopPropagation()
            },
            true,
          )
        }}
        onPointerDown={(e) => {
          drag = { x: e.clientX, left: strip!.scrollLeft, moved: false }
        }}
        onPointerMove={(e) => {
          if (!drag) return
          if (Math.abs(e.clientX - drag.x) > 4) drag.moved = true
          if (drag.moved) {
            strip!.setPointerCapture(e.pointerId)
            strip!.scrollLeft = drag.left - (e.clientX - drag.x)
          }
        }}
        onPointerUp={() => setTimeout(() => (drag = undefined))}
        onPointerCancel={() => (drag = undefined)}
      >
        <div class="gantt-world" style={{ width: `${days().length * DAY}px` }}>
          <ol class="gantt-days" aria-hidden="true">
            <For each={days()}>
              {(d) => (
                <li data-today={d === todayIso() ? "" : undefined} data-month={d.endsWith("-01") ? "" : undefined}>
                  <span>{d.endsWith("-01") ? short(d) : Number(d.slice(8))}</span>
                </li>
              )}
            </For>
          </ol>
          <span class="gantt-now" style={{ left: `${x(todayIso()) + DAY / 2}px` }} aria-hidden="true" />
          <ul class="gantt-rows">
            <For each={rows()}>
              {(d, i) => {
                // Runs from the install before it (or today) up to its own day, which is the box.
                const from = () => (i() === 0 ? x(todayIso()) + DAY / 2 : x(rows()[i() - 1].due) + DAY)
                const ready = () => d.printed === d.jobs.length
                return (
                  <li>
                    <a
                      class="gantt-run"
                      href={dayHref(d)}
                      data-ready={ready() ? "" : undefined}
                      style={{ left: `${from()}px`, width: `${x(d.due) + DAY - from()}px` }}
                      aria-label={`${d.venue}, installs ${short(d.due)}, ${d.printed} of ${d.jobs.length} printed`}
                    >
                      {/* The print cutoff: the days just before the install, after printing stops. */}
                      <span
                        class="gantt-cutoff"
                        aria-hidden="true"
                        style={{ left: `${Math.max(0, x(d.due) - PRINT_CUTOFF_DAYS * DAY - from())}px`, width: `${Math.min(PRINT_CUTOFF_DAYS * DAY, x(d.due) - from())}px` }}
                      />
                      <span class="gantt-name">{d.venue}</span>
                      <span class="gantt-meta">{ready() ? "All printed" : `${d.printed}/${d.jobs.length} printed`}</span>
                      <span class="gantt-day">{Number(d.due.slice(8))}</span>
                    </a>
                  </li>
                )
              }}
            </For>
          </ul>
        </div>
      </div>
    </section>
  )
}
