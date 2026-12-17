import { Button } from "@ui-sdk/solid/button"
import { createSignal, For, Show } from "solid-js"
import { downloadToPrint } from "./artwork"
import { deliveries, deliveryDay, ordinal, overdue, short, STATUS_LABEL, todayIso, todoOn, wallOf, venuesWithWalls, type BlocStatus } from "./data"
import { BlocDetail } from "./job"
import { ReportPage } from "./report"
import { columns } from "./routes"
import { WallMap } from "./wall-map"

const daysUntil = (iso: string) =>
  Math.round((new Date(`${iso}T00:00`).getTime() - new Date(`${todayIso()}T00:00`).getTime()) / 86400000)
const FAR_DAYS = 15 // further off than this, an install day isn't pressing yet
// "28 DEC": the install day, big.
const bigDate = (iso: string) => `${Number(iso.slice(8))} ${new Date(`${iso}T00:00`).toLocaleDateString("en-US", { month: "short" }).toUpperCase()}`
const inDays = (n: number) => (n === 0 ? "Today" : n < 0 ? `${-n} day${n === -1 ? "" : "s"} ago` : `In ${n} day${n === 1 ? "" : "s"}`)

// Every wall this fabricator looks after, under its venue, the most urgent first.
export function WallsList() {
  return (
    <main class="page walls-page">
      <h1 class="visually-hidden">Venues</h1>
      <div class="venue-cards">
      <For each={venuesWithWalls()}>
        {(venue) => {
          // Its next install day: how far off, and the files to print for it in one go.
          const next = () => deliveries().find((d) => d.venue === venue.name && !d.installed)
          // Open, the card grows to show every brick still to install, wall by wall.
          const [open, setOpen] = createSignal(false)
          // The wall of the brick under the pointer, lit in the list top right.
          const [lit, setLit] = createSignal<string>()
          const toggle = (e: MouseEvent) => {
            if ((e.target as Element).closest("a, button:not(.venue-chevron)")) return
            setOpen(!open())
          }
          return (
          <section class="venue-group" aria-label={venue.name} data-open={open() ? "" : undefined} onClick={toggle}>
            {/* Left: when and where. The date leads; the pill says how long: orange when close, grey further off. */}
            <div class="venue-when">
              <Show when={next()} fallback={<p class="venue-date venue-date-none">No install booked</p>}>
                {(d) => (
                  <>
                    <p class="venue-date">{bigDate(d().due)}</p>
                    <span
                      class="venue-days"
                      data-state={daysUntil(d().due) > FAR_DAYS ? "far" : "soon"}
                    >
                      {inDays(daysUntil(d().due))}
                    </span>
                  </>
                )}
              </Show>
              <h2 class="venue-heading">{venue.name}</h2>
            </div>
            {/* Right: its walls, then the files to print for the next install. */}
            <div class="venue-side">
              <ul class="venue-walls">
                <For each={venue.walls}>
                  {(w) => {
                    const todo = () => todoOn(w.id)
                    const late = () => todo().some(overdue)
                    return (
                      <li data-lit={lit() === w.id ? "" : undefined}>
                        <a href={`#/wall/${w.id}`}>
                          <span class="job-name">{w.name}</span>
                          <span class="due" data-late={late() ? "" : undefined}>
                            {late() ? "Overdue" : todo().length ? (
                              <span class="dots" role="img" aria-label={`${todo().length} to install`}>
                                <For each={todo()}>{() => <i />}</For>
                              </span>
                            ) : "All installed"}
                          </span>
                        </a>
                      </li>
                    )
                  }}
                </For>
              </ul>
              <Show when={next()}>
                {(d) => (
                    <Button class="venue-print" aria-label={`Download print files for ${venue.name}`} onClick={() => downloadToPrint(d())}>
                      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M8 2v8M4.5 6.5 8 10l3.5-3.5M2.5 13.5h11" />
                      </svg>
                      Print Files
                    </Button>
                )}
              </Show>
            </div>
            <div class="venue-bricks">
              <div>
                <For each={venue.walls.filter((w) => todoOn(w.id).length)}>
                    {(w) => (
                      <ul class="brick-grid" aria-label={w.name}>
                        <For each={todoOn(w.id)}>
                          {(j) => (
                            <li>
                              <a
                                class="brick-tile"
                                href={`#/wall/${w.id}/${j.code}`}
                                style={{ "aspect-ratio": `${w.brickWidth} / ${w.brickHeight}` }}
                                onPointerEnter={() => setLit(w.id)}
                                onPointerLeave={() => setLit(undefined)}
                                onFocus={() => setLit(w.id)}
                                onBlur={() => setLit(undefined)}
                              >
                                <span class="brick-logo">{j.business}</span>
                                <span class="brick-code">{j.code}</span>
                              </a>
                            </li>
                          )}
                        </For>
                      </ul>
                    )}
                  </For>
              </div>
            </div>
            <button class="venue-chevron" type="button" aria-expanded={open() ? "true" : "false"} aria-label={open() ? `Hide bricks for ${venue.name}` : `Show bricks for ${venue.name}`}>
              <svg viewBox="0 0 16 16" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                <path d="M4 6l4 4 4-4" />
              </svg>
            </button>
          </section>
          )
        }}
      </For>
      </div>
    </main>
  )
}

const LEGEND: BlocStatus[] = ["open", "todo", "installed"]

// The wall first, like the venue's: its bricks and where each stands. A clicked brick opens beside it.
export function WallView(props: { id: string; code?: string; report?: boolean }) {
  const wall = () => wallOf(props.id)
  return (
    <Show when={wall()} fallback={<p class="page">That wall doesn't exist. <a href="#/venues">Back to Venues</a></p>}>
      {(w) => (
        <div class="wall-layout">
          <main class="wall-main">
            <a class="back-link" href="#/venues">
              ← Venues
            </a>
            <div class="wall-frame">
              <div class="wall-title">
                <p class="hint">{w().venue}</p>
                <h1 class="wall-frame-title">{w().name}</h1>
              </div>
              <div class="wall-scroll">
                <WallMap wall={w()} selected={props.code} />
              </div>
            </div>
            <ul class="legend">
              <For each={LEGEND}>
                {(status) => (
                  <li>
                    <span class="swatch-brick" data-status={status} aria-hidden="true" />
                    {STATUS_LABEL[status]}
                  </li>
                )}
              </For>
              <li>
                <span class="swatch-brick swatch-problem" aria-hidden="true">!</span>
                Problem reported
              </li>
            </ul>
          </main>
          <aside class="wall-side" ref={(el) => (columns.detail = el)}>
            <Show when={props.code} keyed fallback={<WallJobs wallId={w().id} />}>
              {(code) => (
                <Show when={props.report} fallback={<BlocDetail wall={w()} code={code} />}>
                  <ReportPage wall={w()} code={code} />
                </Show>
              )}
            </Show>
          </aside>
        </div>
      )}
    </Show>
  )
}

// With no brick open: the marks still to hand over on this wall, soonest first.
function WallJobs(props: { wallId: string }) {
  return (
    <Show when={todoOn(props.wallId).length} fallback={<p class="hint">Nothing to install</p>}>
      <ul class="job-list">
        <For each={todoOn(props.wallId)}>
          {(j) => (
            <li>
              <a href={`#/wall/${j.wallId}/${j.code}`}>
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
    </Show>
  )
}
