import { Button } from "@ui-sdk/solid/button"
import { Show } from "solid-js"
import { blocAt, findJob, jobStatus, short, STATUS_LABEL, wallOf, type Bloc, type FabWall, type Job } from "./data"
import { go } from "./routes"
import { logoFileName, logoSvg } from "./logos"
import { $, RATE } from "./pay"

// Where a Bloc goes next: another brick on its wall, its report, or closed (null).
// `change` runs mid-transition, so what's shown updates in step.
export type Open = (code: string | null, report?: boolean, change?: () => void) => void

// Beside its wall, moving means a new route.
export const openOnWall =
  (wallId: string): Open =>
  (code, report, change) =>
    go(code ? `#/wall/${wallId}/${code}${report ? "/report" : ""}` : `#/wall/${wallId}`, change)

// A clicked brick, beside the wall: the logo going up, or the one on the wall.
// Given its own way to move (`open`), it has its own way back too, so no ×.
export function BlocDetail(props: { wall: FabWall; code: string; open?: Open }) {
  const bloc = () => blocAt(props.wall, props.code)
  const open = () => props.open ?? openOnWall(props.wall.id)
  return (
    <Show
      when={bloc().job && !bloc().job!.installed ? bloc().job!.id : undefined}
      keyed
      fallback={<OnWall wall={props.wall} code={props.code} bloc={bloc()} closes={!props.open} />}
    >
      {(id) => <JobView id={id} bloc={bloc()} open={open()} closes={!props.open} />}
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

function OnWall(props: { wall: FabWall; code: string; bloc: Bloc; closes: boolean }) {
  return (
    <section class="job">
      <Head wall={props.wall} code={props.code} title={props.bloc.business ?? "Open"} closes={props.closes} />
      <Show when={props.bloc.status === "on-wall"}>
        <p class="due-line">
          On the wall
          <Show when={props.bloc.on}>{(on) => <> since {short(on())}</>}</Show>
          <Show when={props.bloc.comesDown}>{(r) => <> · remove {short(r().due)}</>}</Show>
        </p>
        <Show when={props.bloc.job?.photo} fallback={<div class="logo-box x-box"><span>On the wall</span></div>}>
          {(src) => <img class="logo-box" src={src()} alt="Install photo" />}
        </Show>
      </Show>
    </section>
  )
}

const logo = (job: Job) => `data:image/svg+xml,${encodeURIComponent(logoSvg(job))}`

function JobView(props: { id: string; bloc: Bloc; open: Open; closes: boolean }) {
  const job = () => findJob(props.id)!
  const wall = () => wallOf(job().wallId)
  return (
    <section class="job">
      <Head wall={wall()} code={job().code} title={job().business} closes={props.closes} />
      <p class="due-line">
        {STATUS_LABEL[jobStatus(job())]} · installs {short(job().due)}
      </p>
      <Show when={props.bloc.comesDown}>{(r) => <p class="hint">Remove {r().business} first</p>}</Show>
      <Show when={job().problem}>
        <span class="pill">Problem reported</span>
      </Show>

      <div class="logo-box x-box">
        <span>Logo on {wall().colour.toLowerCase()}</span>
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

      <a class="button dark" href={logo(job())} download={logoFileName(job())}>
        Download logo
      </a>

      <div class="job-bar">
        <Button class="report-button" onClick={() => props.open(job().code, true)}>
          Report a problem
        </Button>
      </div>
    </section>
  )
}
