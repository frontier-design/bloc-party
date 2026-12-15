import { Button } from "@ui-sdk/solid/button"
import { Calendar, CalendarDay, CalendarGrid, CalendarHeading, CalendarNext, CalendarPrevious, CalendarWeekday, CalendarWeekdays, CalendarWeeks } from "@ui-sdk/solid/calendar"
import { createSignal, For, Show } from "solid-js"
import { deliveries, markDelivered, short, todayIso, wallOf, type Delivery } from "./data"
import { toaster } from "./routes"

const venueShort = (venue: string) => venue.split(" ")[0]
const doneCount = (d: Delivery) => d.printed
const ready = (d: Delivery) => d.printed === d.jobs.length
const statusOf = (d: Delivery) =>
  d.delivered ? "Delivered" : d.late ? "Overdue" : d.due === todayIso() ? "Due today" : d.todo.some((j) => j.problem) ? "Problem" : ready(d) ? "Ready" : "To print"

// One delivery a month per venue. Opens on the most pressing one: overdue first, else the next due.
export function BatchCalendar() {
  const pressing = deliveries().find((d) => !d.delivered)
  const first = pressing?.due ?? todayIso()
  const [selected, setSelected] = createSignal(first)
  const [month, setMonth] = createSignal(first.slice(0, 7))
  // The delivery opened in the side panel, showing its walls.
  const [open, setOpen] = createSignal<string | null>(pressing?.key ?? null)
  const onDay = (date: string) => deliveries().filter((d) => d.due === date)
  const inMonth = () => deliveries().filter((d) => d.due.startsWith(month()))
  const pick = (date: string) => {
    setMonth(date.slice(0, 7))
    setSelected(date)
  }
  return (
    <main class="page batch-calendar">
      <h1 class="page-title">Calendar</h1>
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
            <CalendarGrid>
              <CalendarWeekdays>{(index) => <CalendarWeekday index={index} />}</CalendarWeekdays>
              <CalendarWeeks>
                {(cell) => (
                  <CalendarDay value={cell.date}>
                    {(state) => (
                      <>
                        <span>{state.label}</span>
                        <For each={onDay(state.date)}>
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
          </Calendar>
          <ul class="calendar-key hint">
            <li><span class="delivery-chip">1/3</span> Printed</li>
            <li><span class="delivery-chip" data-status="Overdue">0/3</span> Overdue</li>
            <li><span class="delivery-chip" data-status="Delivered">3/3</span> Delivered</li>
          </ul>
        </div>

        {/* The month's deliveries. Picking a day highlights its deliveries; a delivery opens to show its walls. */}
        <section class="calendar-side month-agenda" aria-label="Month deliveries" aria-live="polite">
          <h2>Deliveries this month</h2>
          <Show when={inMonth().length} fallback={<p class="hint">None</p>}>
            <ul class="delivery-rows">
              <For each={inMonth()}>
                {(d) => (
                  <li data-day={selected() === d.due ? "" : undefined}>
                    <Button
                      class="batch-row"
                      aria-expanded={open() === d.key ? "true" : "false"}
                      onClick={() => {
                        setSelected(d.due)
                        setOpen(open() === d.key ? null : d.key)
                      }}
                    >
                      <span class="batch-date">{short(d.due)}</span>
                      <span class="job-text">
                        <span class="job-name">{d.venue}</span>
                        <span class="hint">
                          {new Set(d.jobs.map((j) => j.wallId)).size} walls · {doneCount(d)} of {d.jobs.length} printed
                        </span>
                      </span>
                      <span class="status" data-status={statusOf(d)}>
                        {statusOf(d)}
                      </span>
                    </Button>
                    <Show when={open() === d.key}>
                      <DeliveryCard delivery={d} />
                    </Show>
                  </li>
                )}
              </For>
            </ul>
          </Show>
        </section>
      </div>
    </main>
  )
}

const deliver = (d: Delivery) => {
  const ids = d.jobs.map((j) => j.id)
  markDelivered(ids, todayIso())
  toaster(`Delivered to ${d.venue}`, { action: { label: "Undo", onAction: () => markDelivered(ids, undefined) } })
}

// An opened delivery: its marks by wall (what's left first), then hand it all over.
function DeliveryCard(props: { delivery: Delivery }) {
  const d = () => props.delivery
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
                      <a href={`#/wall/${j.wallId}/${j.code}`} data-done={j.printed ? "" : undefined}>
                        <span class="kind">{j.delivered ? "Delivered" : j.printed ? "Printed" : "Print"}</span>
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
      <Show when={!d().delivered}>
        <Button class="primary" disabled={!ready(d())} focusableWhenDisabled onClick={() => deliver(d())}>
          Mark delivered
        </Button>
      </Show>
    </article>
  )
}
