import { For, Show } from "solid-js"
import { overdue, short, STATUS_LABEL, todoOn, VERB, wallOf, venuesWithWalls, type BlocStatus } from "./data"
import { BlocDetail } from "./job"
import { ReportPage } from "./report"
import { columns } from "./routes"
import { WallMap } from "./wall-map"

// Every wall this fabricator looks after, the most urgent first.
export function WallsList() {
  return (
    <main class="page">
      <h1 class="page-title">Walls</h1>
      <For each={venuesWithWalls()}>
        {(venue) => (
          <section class="venue-group" aria-label={venue.name}>
            <header class="venue-heading">
              <h2>{venue.name}</h2>
              <span class="hint">{venue.walls.length} {venue.walls.length === 1 ? "wall" : "walls"}</span>
            </header>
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
                          <span class="hint">{w.location}</span>
                        </span>
                        <span class="due" data-late={late() ? "" : undefined}>
                          {late() ? "Overdue" : todo().length ? `${todo().length} to do` : "All done"}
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
    </main>
  )
}

const LEGEND: BlocStatus[] = ["install", "remove", "installed", "open"]

// The wall first, like the venue's: its bricks and where each stands. A clicked brick opens beside it.
export function WallView(props: { id: string; code?: string; report?: boolean }) {
  const wall = () => wallOf(props.id)
  return (
    <Show when={wall()} fallback={<p class="page">That wall doesn't exist. <a href="#/">Back to Walls</a></p>}>
      {(w) => (
        <div class="wall-layout">
          <main class="wall-main">
            <a class="back-link" href="#/">
              ← Walls
            </a>
            <div>
              <p class="hint">{w().venue}</p>
              <h1 class="page-title">{w().name}</h1>
              <p class="hint">{w().location}</p>
            </div>
            <WallMap wall={w()} selected={props.code} />
            <ul class="legend">
              <For each={LEGEND}>
                {(status) => (
                  <li>
                    <span class="swatch-brick" data-status={status} aria-hidden="true" />
                    {STATUS_LABEL[status]}
                  </li>
                )}
              </For>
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

// With no brick open: what's to do on this wall, soonest first.
function WallJobs(props: { wallId: string }) {
  return (
    <Show when={todoOn(props.wallId).length} fallback={<p class="hint">Nothing to do here</p>}>
      <ul class="job-list">
        <For each={todoOn(props.wallId)}>
          {(j) => (
            <li>
              <a href={`#/wall/${j.wallId}/${j.code}`}>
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
    </Show>
  )
}
