import { Button } from "@ui-sdk/solid/button"
import { Show } from "solid-js"
import { blocAt, findJob, overdue, short, todayIso, todoOn, updateJob, wallOf, type Bloc, type FabWall, type Job } from "./data"
import { go, toaster } from "./routes"
import { $, RATE } from "./pay"

// A clicked brick, beside the wall: the mark to print for it, or the one already delivered.
export function BlocDetail(props: { wall: FabWall; code: string }) {
  const bloc = () => blocAt(props.wall, props.code)
  return (
    <Show when={bloc().job && !bloc().job!.delivered ? bloc().job!.id : undefined} keyed fallback={<Delivered wall={props.wall} code={props.code} bloc={bloc()} />}>
      {(id) => <JobView id={id} />}
    </Show>
  )
}

function Head(props: { wall: FabWall; code: string; title: string }) {
  return (
    <div class="job-head">
      <h2 class="page-title">{props.title}</h2>
      <span class="code-pill">{props.code}</span>
      <a class="close" href={`#/wall/${props.wall.id}`} aria-label="Close">
        ×
      </a>
    </div>
  )
}

function Delivered(props: { wall: FabWall; code: string; bloc: Bloc }) {
  return (
    <section class="job">
      <Head wall={props.wall} code={props.code} title={props.bloc.business ?? "Open"} />
      <Show when={props.bloc.on}>{(on) => <p class="due-line">Delivered {short(on())}</p>}</Show>
      <div class="mark x-box">
        <span>Delivered</span>
      </div>
    </section>
  )
}

// A plain stand-in for the artwork file, so Download gives you something real.
const artwork = (job: Job) => {
  const wall = wallOf(job.wallId)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${wall.brickWidth * 10} ${wall.brickHeight * 10}"><rect width="100%" height="100%" fill="none" stroke="black"/><text x="50%" y="50%" text-anchor="middle" dominant-baseline="middle" font-family="sans-serif" font-size="24">${job.business}</text></svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

function JobView(props: { id: string }) {
  const job = () => findJob(props.id)!
  const wall = () => wallOf(job().wallId)

  // Printed opens the next mark to print on this wall, or closes; Undo puts it back.
  const print = () => {
    const { id, business, code, wallId } = job()
    const next = todoOn(wallId).find((j) => j.id !== id && !j.printed)
    go(next ? `#/wall/${wallId}/${next.code}` : `#/wall/${wallId}`, () => updateJob(id, { printed: todayIso() }))
    toaster(`Printed ${business} · ${code}`, {
      action: { label: "Undo", onAction: () => updateJob(id, { printed: undefined }) },
    })
  }

  return (
    <section class="job">
      <Head wall={wall()} code={job().code} title={job().business} />
      <p class="due-line">
        Delivers {short(job().due)}
        <Show when={overdue(job())}>
          <strong> · overdue</strong>
        </Show>
      </p>
      <Show when={job().problem}>
        <span class="pill">Problem reported</span>
      </Show>

      <div class="mark x-box">
        <span>Mark on {wall().colour.toLowerCase()}</span>
      </div>

      <dl class="specs">
        <div>
          <dt>Brick</dt>
          <dd>
            {wall().brickWidth} × {wall().brickHeight} cm
          </dd>
        </div>
        <div>
          <dt>Wall colour</dt>
          <dd>{wall().colour}</dd>
        </div>
        <div>
          <dt>Pay</dt>
          <dd>{$(RATE)}</dd>
        </div>
      </dl>

      <a class="button" href={artwork(job())} download={`${job().code}-${job().business}.svg`}>
        Download artwork
      </a>

      <Button class="report-button" onClick={() => go(`#/wall/${job().wallId}/${job().code}/report`)}>
        Report a problem
      </Button>

      <div class="job-bar">
        <Show
          when={job().printed}
          fallback={
            <Button class="primary" onClick={print}>
              Mark printed
            </Button>
          }
        >
          {(on) => (
            <div class="photo-row">
              <span class="job-text">
                <span class="job-name">Printed {short(on())}</span>
                <span class="hint">Goes with the {short(job().due)} delivery</span>
              </span>
              <button type="button" class="link-button" onClick={() => updateJob(job().id, { printed: undefined })}>
                Undo
              </button>
            </div>
          )}
        </Show>
      </div>
    </section>
  )
}
