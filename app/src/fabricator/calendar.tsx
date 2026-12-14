import { Button } from "@ui-sdk/solid/button"
import { Calendar, CalendarDay, CalendarGrid, CalendarHeading, CalendarNext, CalendarPrevious, CalendarWeekday, CalendarWeekdays, CalendarWeeks } from "@ui-sdk/solid/calendar"
import { createSignal, For, Show } from "solid-js"
import { deadlineBatches, short, todayIso, VERB, wallOf } from "./data"

export function BatchCalendar() {
  const [selected, setSelected] = createSignal(todayIso())
  const [month, setMonth] = createSignal(todayIso().slice(0, 7))
  const batches = () => deadlineBatches()
  const onDay = (date: string) => batches().filter((b) => b.due === date)
  const inMonth = () => batches().filter((b) => b.due.startsWith(month()))
  const late = () => batches().filter((b) => b.due < todayIso())
  const reset = () => { setMonth(todayIso().slice(0, 7)); setSelected(todayIso()) }
  return (
    <main class="page batch-calendar">
      <div>
        <h1 class="page-title">Calendar</h1>
        <p class="hint">Batch deadlines · grouped by venue and due date</p>
      </div>
      <Show when={late().length}>
        <a class="overdue-callout" href="#overdue-batches" onClick={(event) => {
          event.preventDefault()
          setMonth(late()[0].due.slice(0, 7)); setSelected(late()[0].due)
        }}>{late().length} overdue {late().length === 1 ? "batch" : "batches"} · View earliest deadline →</a>
      </Show>
      <div class="calendar-layout">
        <Calendar class="deadline-calendar" value={selected()} onValueChange={(value) => { if (typeof value === "string") setSelected(value) }} month={month()} onMonthChange={setMonth}>
          <div class="calendar-toolbar">
            <CalendarPrevious aria-label="Previous month">‹</CalendarPrevious>
            <CalendarHeading />
            <CalendarNext aria-label="Next month">›</CalendarNext>
            <Button onClick={reset}>Today</Button>
          </div>
          <CalendarGrid>
            <CalendarWeekdays>{(index) => <CalendarWeekday index={index} />}</CalendarWeekdays>
            <CalendarWeeks>{(cell) => (
              <CalendarDay value={cell.date}>
                {(state) => <>
                  <span>{state.label}</span>
                  <Show when={onDay(state.date).length}>
                    <span class="deadline-count" data-late={state.date < todayIso() ? "" : undefined}>
                      {onDay(state.date).length}<span class="batch-word"> {onDay(state.date).length === 1 ? "batch" : "batches"}</span>
                    </span>
                  </Show>
                </>}
              </CalendarDay>
            )}</CalendarWeeks>
          </CalendarGrid>
        </Calendar>
        <section class="day-agenda" aria-label="Selected date deadlines" aria-live="polite">
          <h2>{new Date(`${selected()}T00:00`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" })}</h2>
          <Show when={onDay(selected()).length} fallback={<p class="hint">No batch deadlines on this day. Select a marked date or a batch below.</p>}>
            <For each={onDay(selected())}>{(batch) => (
              <article class="deadline-batch">
                <div class="batch-heading"><h3>{batch.venue}</h3><span class="pill">{batch.due < todayIso() ? "Overdue" : batch.due === todayIso() ? "Due today" : "Due"} · {short(batch.due)}</span></div>
                <p class="hint">{batch.jobs.filter((j) => j.kind === "install").length} to install · {batch.jobs.filter((j) => j.kind === "remove").length} to remove</p>
                <ul class="job-list">
                  <For each={batch.jobs}>{(job) => <li><a href={`#/wall/${job.wallId}/${job.code}`}>
                    <span class="job-text"><span class="job-name">{VERB[job.kind]} · {job.business}</span><span class="hint">{wallOf(job.wallId).name} · {job.code}</span><Show when={job.problem}><span class="hint">Problem reported</span></Show></span><span aria-hidden="true">→</span>
                  </a></li>}</For>
                </ul>
              </article>
            )}</For>
          </Show>
        </section>
      </div>
      <section class="month-agenda" aria-label="Month deadlines">
        <h2>This month’s deadlines</h2>
        <Show when={inMonth().length} fallback={<p class="hint">No pending batch deadlines this month.</p>}>
          <ul class="job-list"><For each={inMonth()}>{(batch) => <li>
            <Button class="batch-row" onClick={() => setSelected(batch.due)} aria-pressed={selected() === batch.due ? "true" : "false"}>
              <span class="batch-date">{short(batch.due)}</span><span class="job-text"><span class="job-name">{batch.venue}</span><span class="hint">{batch.jobs.length} {batch.jobs.length === 1 ? "job" : "jobs"} · {new Set(batch.jobs.map((j) => j.wallId)).size} {new Set(batch.jobs.map((j) => j.wallId)).size === 1 ? "wall" : "walls"}</span></span><span class="due">{batch.due < todayIso() ? "Overdue" : "View →"}</span>
            </Button>
          </li>}</For></ul>
        </Show>
      </section>
    </main>
  )
}
