import { Button } from "@ui-sdk/solid/button"
import { Calendar, CalendarDay, CalendarGrid, CalendarHeading, CalendarNext, CalendarPrevious, CalendarWeekday, CalendarWeekdays, CalendarWeeks } from "@ui-sdk/solid/calendar"
import { animate, stagger } from "motion"
import { createSignal, flush, For, Show } from "solid-js"
import { easeOut } from "../motion-prefs"
import { deliveries, PRINT_CUTOFF_DAYS, short, todayIso, updateJob, wallOf, type Delivery } from "./data"
import { route, toaster } from "./routes"
import { artworkName, artworkSvg, save, zip } from "./artwork"
import { BlocDetail, type Open } from "./job"
import { ReportPage } from "./report"

// The panel's parts, one by one: its rows and a Bloc's sections stagger rather than move as one block.
const partsOf = (panel: HTMLElement) =>
  [...panel.children].flatMap((el) => (el.matches(".delivery-rows, .job, .report") ? [...el.children] : [el])) as HTMLElement[]

// What's in the panel lifts away one part at a time, then the new parts come up from below.
async function swapPanel(panel: HTMLElement | undefined, change: () => void) {
  if (!panel) return change()
  await animate(partsOf(panel), { opacity: 0, y: -12 }, { ...easeOut(150), delay: stagger(0.02) })
  change()
  flush()
  panel.scrollTop = 0
  const parts = partsOf(panel)
  for (const el of parts) el.style.opacity = "0"
  await animate(parts, { opacity: [0, 1], y: [12, 0] }, { ...easeOut(250), delay: stagger(0.04) })
}

type Opened = { wallId: string; code: string; report?: boolean }

const venueShort = (venue: string) => venue.split(" ")[0]
const doneCount = (d: Delivery) => d.printed
const ready = (d: Delivery) => d.printed === d.jobs.length
const statusOf = (d: Delivery) =>
  d.installed ? "Installed" : d.late ? "Overdue" : d.due === todayIso() ? "Due today" : d.todo.some((j) => j.problem) ? "Problem" : ready(d) ? "Ready" : "To print"

// The install days still to do chain like Home's timeline: each runs from the one before it (the
// first from today) up to its own day; green once all printed, orange until.
const runOn = (date: string) => {
  const ahead = deliveries().filter((d) => !d.installed)
  const i = ahead.findIndex((d) => date <= d.due)
  if (i < 0) return undefined
  const from = i === 0 ? todayIso() : ahead[i - 1].due
  return date > from || (i === 0 && date === from) ? ahead[i] : undefined
}

const dayBefore = (date: string) => {
  const d = new Date(`${date}T00:00`)
  d.setDate(d.getDate() - 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

// One of the days just before an install day, after printing stops.
const inCutoff = (date: string, due: string) => {
  let day = due
  for (let i = 0; i < PRINT_CUTOFF_DAYS; i++) if ((day = dayBefore(day)) === date) return true
  return false
}

// One install day a month per venue. Opens on the day asked for (#/calendar/<date>), else the most
// pressing one: overdue first, else the next due.
export function BatchCalendar() {
  const asked = route()[1]
  const pressing = deliveries().find((d) => d.due === asked) ?? deliveries().find((d) => !d.installed)
  const first = pressing?.due ?? todayIso()
  const [selected, setSelected] = createSignal(first)
  const [month, setMonth] = createSignal(first.slice(0, 7))
  // The install day opened in the side panel, showing its walls.
  const [open, setOpen] = createSignal<string | null>(pressing?.key ?? null)
  const onDay = (date: string) => deliveries().filter((d) => d.due === date)
  const inMonth = () => deliveries().filter((d) => d.due.startsWith(month()))
  // A Bloc opened from the list shows in this panel, with a way back to the list.
  const [bloc, setBloc] = createSignal<Opened | null>(null)
  let panel: HTMLElement | undefined
  let moving = false
  const show = async (next: Opened | null, change?: () => void) => {
    if (moving) return change?.()
    moving = true
    await swapPanel(panel, () => {
      change?.()
      setBloc(next)
    })
    moving = false
  }
  const pick = (date: string) => {
    setMonth(date.slice(0, 7))
    setSelected(date)
  }
  return (
    <main class="page batch-calendar">
      <h1 class="visually-hidden">Calendar</h1>
      <div class="calendar-layout">
        <div class="calendar-main">
          <Calendar
            class="deadline-calendar"
            value={selected()}
            onValueChange={(value) => typeof value === "string" && setSelected(value)}
            month={month()}
            onMonthChange={setMonth}
          >
            <div class="calendar-toolbar">
              <CalendarPrevious aria-label="Previous month">‹</CalendarPrevious>
              <CalendarHeading />
              <CalendarNext aria-label="Next month">›</CalendarNext>
              <Button onClick={() => pick(todayIso())}>Today</Button>
            </div>
            <div class="calendar-box">
            <CalendarGrid>
              <CalendarWeekdays>{(index) => <CalendarWeekday index={index} />}</CalendarWeekdays>
              <CalendarWeeks>
                {(cell) => (
                  <CalendarDay value={cell.date}>
                    {(state) => (
                      <>
                        <span>{state.label}</span>
                        <Show when={runOn(state.date)}>
                          {(d) => (
                            <span
                              class="cal-run"
                              data-ready={ready(d()) ? "" : undefined}
                              data-end={d().due === state.date ? "" : undefined}
                              data-cutoff={inCutoff(state.date, d().due) ? "" : undefined}
                              data-start={runOn(dayBefore(state.date))?.key !== d().key ? "" : undefined}
                            >
                              {/* The install day's end of the run is its box, and says which it is. */}
                              <Show when={d().due === state.date}>
                                <span class="chip-venue">{venueShort(d().venue)} </span>
                                <b>{doneCount(d())}/{d().jobs.length}</b>
                              </Show>
                            </span>
                          )}
                        </Show>
                        <For each={onDay(state.date).filter((d) => d.installed)}>
                          {(d) => (
                            <span class="delivery-chip" data-status={statusOf(d)}>
                              <span class="chip-venue">{venueShort(d.venue)} </span>
                              {doneCount(d)}/{d.jobs.length}
                            </span>
                          )}
                        </For>
                      </>
                    )}
                  </CalendarDay>
                )}
              </CalendarWeeks>
            </CalendarGrid>
            <ul class="calendar-key hint">
              <li><span class="delivery-chip">1/3</span> Printed</li>
              <li><span class="delivery-chip" data-status="Installed">3/3</span> Installed</li>
            </ul>
            </div>
          </Calendar>
        </div>

        {/* The month's install days. Picking a day highlights them; one opens to show its walls. */}
        <section class="calendar-side month-agenda" aria-label="Month installs" aria-live="polite" ref={panel}>
          <Show when={bloc()} keyed fallback={<>
          <h2>Installs this month</h2>
          <Show when={inMonth().length} fallback={<p class="hint">None</p>}>
            <ul class="delivery-rows">
              <For each={inMonth()}>
                {(d) => (
                  <li data-day={selected() === d.due ? "" : undefined}>
                    <Button
                      class="batch-row"
                      data-installed={d.installed ? "" : undefined}
                      aria-expanded={open() === d.key ? "true" : "false"}
                      onClick={() => {
                        setSelected(d.due)
                        setOpen(open() === d.key ? null : d.key)
                      }}
                    >
                      <span class="batch-date">{short(d.due)}</span>
                      <span class="job-text">
                        <span class="job-name">{d.venue}</span>
                      </span>
                      <span class="status" data-status={statusOf(d)}>
                        {statusOf(d)}
                      </span>
                    </Button>
                    <Show when={open() === d.key}>
                      <DeliveryCard delivery={d} onOpen={(j) => show(j)} />
                    </Show>
                  </li>
                )}
              </For>
            </ul>
          </Show>
          </>}>
            {(b) => {
              const wall = wallOf(b.wallId)
              // Moving on after a mark stays within this install day; otherwise it's back to the list.
              const day = deliveries().find((d) => d.jobs.some((j) => j.wallId === b.wallId && j.code === b.code))
              const sameDay = (code: string) => code === b.code || !!day?.jobs.some((j) => j.wallId === b.wallId && j.code === code)
              const open: Open = (code, report, change) => show(code && sameDay(code) ? { wallId: b.wallId, code, report } : null, change)
              return (
                <Show when={b.report} fallback={<>
                  <button type="button" class="back-link" onClick={() => show(null)}>← Installs</button>
                  <BlocDetail wall={wall} code={b.code} open={open} />
                </>}>
                  <ReportPage wall={wall} code={b.code} open={open} />
                </Show>
              )
            }}
          </Show>
        </section>
      </div>
    </main>
  )
}

// Every mark still to print that day, as one zip of artwork.
export const downloadToPrint = (d: Delivery) => {
  const left = d.jobs.filter((j) => !j.printed)
  save(zip(left.map((j) => ({ name: `${wallOf(j.wallId).name}/${artworkName(j)}`, text: artworkSvg(j) }))), `To print · ${d.venue} · ${short(d.due)}.zip`)
}

// An opened install day: its marks by wall, what's left first. Each is installed from its brick.
function DeliveryCard(props: { delivery: Delivery; onOpen: (bloc: Opened) => void }) {
  const d = () => props.delivery
  // Everything printed: one photo of the finished wall marks the day installed. Undo puts it back.
  let camera: HTMLInputElement | undefined
  const installAll = (event: Event) => {
    const file = (event.currentTarget as HTMLInputElement).files?.[0]
    if (!file) return
    const photo = URL.createObjectURL(file)
    const left = d().jobs.filter((j) => !j.installed)
    for (const j of left) updateJob(j.id, { installed: todayIso(), photo })
    toaster(`Installed ${d().venue} · ${short(d().due)}`, {
      action: { label: "Undo", onAction: () => left.forEach((j) => updateJob(j.id, { installed: undefined, photo: undefined })) },
    })
  }
  const walls = () => [...new Set(d().jobs.map((j) => j.wallId))]
  return (
    <article class="deadline-batch">
      <For each={walls()}>
        {(id) => {
          const list = () => d().jobs.filter((j) => j.wallId === id).sort((a, b) => Number(!!a.printed) - Number(!!b.printed))
          return (
            <div class="batch-wall">
              <h4>{wallOf(id).name}</h4>
              <ul class="job-list">
                <For each={list()}>
                  {(j) => (
                    <li>
                      <a
                        href={`#/wall/${j.wallId}/${j.code}`}
                        data-done={j.printed ? "" : undefined}
                        onClick={(e) => {
                          if (e.metaKey || e.ctrlKey || e.shiftKey) return
                          e.preventDefault()
                          props.onOpen({ wallId: j.wallId, code: j.code })
                        }}
                      >
                        <span class="kind">{j.installed ? "Installed" : j.printed ? "Printed" : "Print"}</span>
                        <span class="job-text">
                          <span class="job-name">
                            {j.business} · {j.code}
                          </span>
                          <Show when={j.problem}>
                            <span class="hint">Problem reported</span>
                          </Show>
                        </span>
                        <span class="due">{j.printed ? short(j.printed) : "→"}</span>
                      </a>
                    </li>
                  )}
                </For>
              </ul>
            </div>
          )
        }}
      </For>
      <Show
        when={d().jobs.some((j) => !j.printed)}
        fallback={
          <Show when={!d().installed}>
            {/* The camera opens straight away on a phone; on a computer it's a file picker. */}
            <input ref={camera} class="visually-hidden" type="file" accept="image/*" capture="environment" tabindex="-1" onChange={installAll} />
            <Button class="download-button" onClick={() => camera?.click()}>
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round">
                <path d="M1.5 5h3l1.5-2h4l1.5 2h3v8.5h-13z" />
                <circle cx="8" cy="9" r="2.5" />
              </svg>
              Mark installed
            </Button>
          </Show>
        }
      >
        <Button class="download-button" aria-label="Download artwork to print" onClick={() => downloadToPrint(d())}>
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M8 2v8M4.5 6.5 8 10l3.5-3.5M2.5 13.5h11" />
          </svg>
          Print Files
        </Button>
      </Show>
    </article>
  )
}
