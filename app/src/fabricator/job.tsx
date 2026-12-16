import { Button } from "@ui-sdk/solid/button"
import { createSignal, Show } from "solid-js"
import { blocAt, findJob, overdue, short, todayIso, todoOn, updateJob, wallOf, type Bloc, type FabWall, type Job } from "./data"
import { go, toaster } from "./routes"
import { artworkName, artworkSvg } from "./artwork"
import { $, RATE } from "./pay"

// Where a Bloc goes next: another brick on its wall, its report, or closed (null).
// `change` runs mid-transition, so what's shown updates in step.
export type Open = (code: string | null, report?: boolean, change?: () => void) => void

// Beside its wall, moving means a new route.
export const openOnWall =
  (wallId: string): Open =>
  (code, report, change) =>
    go(code ? `#/wall/${wallId}/${code}${report ? "/report" : ""}` : `#/wall/${wallId}`, change)

// A clicked brick, beside the wall: the mark to print and install, or the one on the wall.
// Elsewhere (the calendar's panel) it's given its own way to move and its own way back, so no ×.
export function BlocDetail(props: { wall: FabWall; code: string; open?: Open }) {
  const bloc = () => blocAt(props.wall, props.code)
  const open = () => props.open ?? openOnWall(props.wall.id)
  return (
    // Keyed on the job, so a new one starts fresh (no photo carried over) but an edit to it doesn't.
    <Show when={bloc().job && !bloc().job!.installed ? bloc().job!.id : undefined} keyed fallback={<Installed wall={props.wall} code={props.code} bloc={bloc()} closes={!props.open} />}>
      {(id) => <JobView id={id} open={open()} closes={!props.open} />}
    </Show>
  )
}

function Head(props: { wall: FabWall; code: string; title: string; closes: boolean }) {
  return (
    <div class="job-head">
      <h2 class="page-title">{props.title}</h2>
      <span class="code-pill">{props.code}</span>
      <Show when={props.closes}>
        <a class="close" href={`#/wall/${props.wall.id}`} aria-label="Close">
          ×
        </a>
      </Show>
    </div>
  )
}

function Installed(props: { wall: FabWall; code: string; bloc: Bloc; closes: boolean }) {
  return (
    <section class="job">
      <Head wall={props.wall} code={props.code} title={props.bloc.business ?? "Open"} closes={props.closes} />
      <Show when={props.bloc.on}>{(on) => <p class="due-line">Installed {short(on())}</p>}</Show>
      <Show when={props.bloc.job?.photo} fallback={<div class="mark x-box"><span>On the wall</span></div>}>
        {(src) => <img class="mark" src={src()} alt="Photo of the installed mark" />}
      </Show>
    </section>
  )
}

const artwork = (job: Job) => `data:image/svg+xml,${encodeURIComponent(artworkSvg(job))}`

function JobView(props: { id: string; open: Open; closes: boolean }) {
  const job = () => findJob(props.id)!
  const wall = () => wallOf(job().wallId)
  const [photo, setPhoto] = createSignal<string | null>(null)
  let camera: HTMLInputElement | undefined
  const take = (event: Event) => {
    const file = (event.currentTarget as HTMLInputElement).files?.[0]
    if (file) setPhoto(URL.createObjectURL(file))
  }

  // Installed opens the next printed mark on this wall, or closes; Undo puts it back.
  const install = () => {
    const { id, business, code, wallId } = job()
    const next = todoOn(wallId).find((j) => j.id !== id && j.printed)
    props.open(next?.code ?? null, false, () => updateJob(id, { installed: todayIso(), photo: photo() ?? undefined }))
    toaster(`Installed ${business} · ${code}`, {
      action: { label: "Undo", onAction: () => updateJob(id, { installed: undefined, photo: undefined }) },
    })
  }

  // Printed opens the next mark to print on this wall, or closes; Undo puts it back.
  const print = () => {
    const { id, business, code, wallId, problem } = job()
    const next = todoOn(wallId).find((j) => j.id !== id && !j.printed)
    // Printing it again is what fixes a problem reported before it; Undo brings the problem back.
    props.open(next?.code ?? null, false, () => updateJob(id, { printed: todayIso(), problem: undefined }))
    toaster(`Printed ${business} · ${code}`, {
      action: { label: "Undo", onAction: () => updateJob(id, { printed: undefined, problem }) },
    })
  }

  return (
    <section class="job">
      <Head wall={wall()} code={job().code} title={job().business} closes={props.closes} />
      <p class="due-line">
        Installs {short(job().due)}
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

      <a class="button dark" href={artwork(job())} download={artworkName(job())}>
        Download artwork
      </a>

      {/* The camera opens straight away on a phone; on a computer it's a file picker. */}
      <input ref={camera} class="visually-hidden" type="file" accept="image/*" capture="environment" tabindex="-1" onChange={take} />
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
            <>
              <div class="photo-row">
                <Show when={photo()} fallback={<span class="job-text"><span class="job-name">Printed {short(on())}</span><button type="button" class="link-button" onClick={() => updateJob(job().id, { printed: undefined })}>Undo</button></span>}>
                  {(src) => (
                    <>
                      <img class="thumb photo-thumb" src={src()} alt="Your photo" />
                      <span class="job-text">
                        <span class="job-name">Photo added</span>
                        <button type="button" class="link-button" onClick={() => camera?.click()}>
                          Retake
                        </button>
                      </span>
                    </>
                  )}
                </Show>
              </div>
              <Show
                when={photo()}
                fallback={
                  <Button class="primary" onClick={() => camera?.click()}>
                    Take photo
                  </Button>
                }
              >
                <Button class="primary" onClick={install}>
                  Mark installed
                </Button>
              </Show>
            </>
          )}
        </Show>
        <Button class="report-button" onClick={() => props.open(job().code, true)}>
          Report a problem
        </Button>
      </div>
    </section>
  )
}
