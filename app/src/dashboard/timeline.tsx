import { For } from "solid-js"
import { batches, todayIso } from "../fabricator/data"
import { walls } from "./data"

// The venue's coming dates on one pannable strip: decisions due, install days, terms ending, payouts.

const DAY = 8 // px per day
const BEFORE = 14 // days shown before today
const AFTER = 90 // days shown after today
const VENUE = "Ford Performance Centre"
const NEXT_PAYOUT = "$1,872"
const MS = 86400000

const iso = (t: number) => {
  const d = new Date(t)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}
const at = (day: string) => new Date(`${day}T00:00`).getTime()
const addDays = (day: string, n: number) => iso(at(day) + n * MS)
const span = (a: string, b: string) => Math.round((at(b) - at(a)) / MS)
const fmt = (day: string, opts: Intl.DateTimeFormatOptions) => new Date(at(day)).toLocaleDateString("en-US", opts)
const nextMonth = (day: string) => `${addDays(`${day.slice(0, 7)}-01`, 32).slice(0, 7)}-01`

// "Dec 15" carries no year: take the one that lands nearest today.
const nearest = (short: string) => {
  const y = Number(todayIso().slice(0, 4))
  return [y - 1, y, y + 1]
    .map((n) => iso(Date.parse(`${short}, ${n}`)))
    .sort((a, b) => Math.abs(span(todayIso(), a)) - Math.abs(span(todayIso(), b)))[0]
}

type Lane = "approve" | "install" | "ends" | "payout"
const LANES: { id: Lane; label: string }[] = [
  { id: "approve", label: "Approve by" },
  { id: "install", label: "Install" },
  { id: "ends", label: "Terms end" },
  { id: "payout", label: "Payout" },
]
type Mark = { lane: Lane; day: string; text: string; href?: string; late?: boolean }
type Item = { day: string; name: string; href: string }

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

// One mark per lane and day; several things on one day read as a count and link to the first one's wall.
function group(lane: Lane, items: Item[], many: (n: number) => string): Mark[] {
  return [...new Set(items.map((i) => i.day))].map((day) => {
    const on = items.filter((i) => i.day === day)
    return { lane, day, text: on.length === 1 ? on[0].name : many(on.length), href: on.length === 1 ? on[0].href : on[0].href.replace(/\/[^/]+$/, "") }
  })
}

const marks = (): Mark[] => {
  const blocs = walls()
    .filter((w) => w.state === "live")
    .flatMap((w) => Object.entries(w.blocs).map(([code, b]) => ({ code, b, href: `#/walls/${w.id}/${code}` })))
  const due = blocs.filter((x) => x.b.status === "review" && x.b.dates?.due).map((x) => ({ day: nearest(x.b.dates!.due), name: x.b.business ?? x.code, href: x.href }))
  // Decisions already past due fold into one mark on today.
  const late = due.filter((i) => i.day < todayIso())
  const approve: Mark[] = [
    ...(late.length ? [{ lane: "approve" as const, day: todayIso(), text: plural(late.length, "bloc", "blocs"), href: late.length === 1 ? late[0].href : undefined, late: true }] : []),
    ...group("approve", due.filter((i) => i.day >= todayIso()), (n) => plural(n, "bloc", "blocs")),
  ]
  const ends = group(
    "ends",
    blocs.filter((x) => x.b.status === "installed" && x.b.dates?.end).map((x) => ({ day: iso(Date.parse(x.b.dates!.end)), name: x.b.business ?? x.code, href: x.href })),
    (n) => plural(n, "term", "terms"),
  )
  const install: Mark[] = batches()
    .filter((b) => b.venue === VENUE && !b.done && b.installs.length)
    .map((b) => ({ lane: "install", day: b.due, text: plural(b.installs.length, "bloc", "blocs") }))
  const payout: Mark[] = []
  for (let d = nextMonth(todayIso()); span(todayIso(), d) <= AFTER; d = nextMonth(d)) payout.push({ lane: "payout", day: d, text: payout.length ? "Payout" : NEXT_PAYOUT })
  return [...approve, ...install, ...ends, ...payout]
}

const when = (m: Mark) => (m.late ? "Overdue" : fmt(m.day, { month: "short", day: "numeric" }))
// Roughly how wide a mark draws, to keep marks in a lane from running into each other.
const width = (m: Mark) => (when(m).length + m.text.length) * 7 + 34

export function Upcoming() {
  const first = () => addDays(todayIso(), -BEFORE)
  const last = () => addDays(todayIso(), AFTER)
  const x = (day: string) => span(first(), day) * DAY
  // Gridlines: a strong one at each month, a faint one at each Monday.
  const weeks = () => {
    const list: string[] = []
    for (let d = first(); d <= last(); d = addDays(d, 1)) if (new Date(at(d)).getDay() === 1) list.push(d)
    return list
  }
  const months = () => {
    const list: string[] = []
    for (let d = `${first().slice(0, 7)}-01`; d <= last(); d = nextMonth(d)) list.push(d)
    return list
  }
  // A mark that would run into the one before it in its lane drops to the second row.
  const shown = () => {
    const ends: Record<string, number[]> = {}
    return marks()
      .filter((m) => m.day >= first() && m.day <= last())
      .sort((a, b) => a.day.localeCompare(b.day))
      .map((m) => {
        const left = x(m.day)
        const row = (ends[m.lane] ??= [-Infinity, -Infinity]).findIndex((end) => end + 8 <= left)
        const at = row < 0 ? 1 : row
        ends[m.lane][at] = left + width(m)
        return { ...m, row: at }
      })
  }

  const stacked = (lane: Lane) => shown().some((m) => m.lane === lane && m.row === 1)

  let strip: HTMLDivElement | undefined
  const toToday = (smooth: boolean) => strip?.scrollTo({ left: x(todayIso()) - 8 * DAY, behavior: smooth ? "smooth" : "instant" })
  requestAnimationFrame(() => toToday(false))

  // Drag to pan; a drag that moved isn't also a click on a mark.
  let drag: { x: number; left: number; moved: boolean } | undefined
  return (
    <section class="home-section upcoming">
      <header>
        <h2 class="home-heading">Upcoming</h2>
        <button type="button" class="up-today" onClick={() => toToday(true)}>
          Today
        </button>
      </header>
      <div class="up-body">
        <ul class="up-lanes" aria-hidden="true">
          <li class="up-corner" />
          <For each={LANES}>
            {(l) => (
              <li data-lane={l.id} data-stacked={stacked(l.id) ? "" : undefined}>
                <span class="up-swatch" />
                {l.label}
              </li>
            )}
          </For>
        </ul>
        <div
          class="up-strip"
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
          onPointerDown={(e) => (drag = { x: e.clientX, left: strip!.scrollLeft, moved: false })}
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
          <div class="up-world" style={{ width: `${span(first(), last()) * DAY}px` }}>
            <ol class="up-months" aria-hidden="true">
              <For each={months()}>
                {(m) => (
                  <li style={{ left: `${Math.max(0, x(m))}px` }}>
                    {fmt(m, { month: "short" })}
                    {m.endsWith("-01-01") ? ` ${m.slice(0, 4)}` : ""}
                  </li>
                )}
              </For>
            </ol>
            <div class="up-grid" aria-hidden="true">
              <For each={weeks()}>{(d) => <span style={{ left: `${x(d)}px` }} />}</For>
              <For each={months()}>{(d) => <span data-month="" style={{ left: `${x(d)}px` }} />}</For>
            </div>
            <span class="up-now" style={{ left: `${x(todayIso()) + DAY / 2}px` }} aria-hidden="true">
              <span>Today · {fmt(todayIso(), { month: "short", day: "numeric" })}</span>
            </span>
            <For each={LANES}>
              {(l) => (
                <ul class="up-lane" data-lane={l.id} aria-label={l.label} data-stacked={stacked(l.id) ? "" : undefined}>
                  <For each={shown().filter((m) => m.lane === l.id)}>
                    {(m) => {
                      const body = (
                        <>
                          <b>{when(m)}</b>
                          <span>{m.text}</span>
                        </>
                      )
                      return (
                        <li style={{ left: `${x(m.day)}px` }} data-row={m.row} data-late={m.late ? "" : undefined}>
                          {m.href ? (
                            <a class="up-mark" href={m.href}>
                              {body}
                            </a>
                          ) : (
                            <span class="up-mark">{body}</span>
                          )}
                        </li>
                      )
                    }}
                  </For>
                </ul>
              )}
            </For>
          </div>
        </div>
      </div>
    </section>
  )
}
