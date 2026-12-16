import { For, Show } from "solid-js"
import { deliveryDay, ordinal, overdue, short, STATUS_LABEL, todoOn, wallOf, venuesWithWalls, type BlocStatus } from "./data"
import { BlocDetail } from "./job"
import { ReportPage } from "./report"
import { columns } from "./routes"
import { WallMap } from "./wall-map"

// Every wall this fabricator looks after, under its venue, the most urgent first.
export function WallsList() {
  return (
    <main class="page walls-page">
      <h1 class="visually-hidden">Venues</h1>
      <div class="venue-cards">
      <For each={venuesWithWalls()}>
        {(venue) => (
          <section class="venue-group" aria-label={venue.name}>
            <h2 class="venue-heading">
              {venue.name} <span class="hint">Installs on the {ordinal(deliveryDay(venue.name))}</span>
            </h2>
            <ul class="job-list venue-walls">
              <For each={venue.walls}>
                {(w) => {
                  const todo = () => todoOn(w.id)
                  const late = () => todo().some(overdue)
                  return (
                    <li>
                      <a href={`#/wall/${w.id}`}>
                        <span class="job-text">
                          <span class="job-name">{w.name}</span>
                        </span>
                        <span class="due" data-late={late() ? "" : undefined}>
                          {late() ? "Overdue" : todo().length ? (
                            <span class="dots" role="img" aria-label={`${todo().length} to install`}>
                              <For each={todo()}>{() => <i />}</For>
                            </span>
                          ) : "All installed"}
                          <Show when={todo()[0]}>{(j) => ` · ${short(j().due)}`}</Show>
                        </span>
                      </a>
                    </li>
                  )
                }}
              </For>
            </ul>
          </section>
        )}
      </For>
      </div>
    </main>
  )
}

const LEGEND: BlocStatus[] = ["open", "print", "printed", "installed"]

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
              <a href={`#/wall/${j.wallId}/${j.code}`} data-done={j.printed ? "" : undefined}>
                <span class="kind">{j.printed ? "Printed" : "Print"}</span>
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
