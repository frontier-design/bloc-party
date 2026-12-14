import { Button } from "@ui-sdk/solid/button"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogTitle } from "@ui-sdk/solid/dialog"
import { Radio, RadioGroup, RadioIndicator } from "@ui-sdk/solid/radio"
import { Textarea } from "@ui-sdk/solid/textarea"
import { createSignal, For, Show } from "solid-js"
import { DONE, findJob, overdue, short, todayIso, updateJob, VERB, visits, wallOf, type Job } from "./data"
import { go, toaster, wide } from "./routes"
import { $, RATE } from "./pay"
import { WallMap } from "./wall-map"

export function JobPage(props: { id: string }) {
  return (
    <Show when={findJob(props.id)} fallback={<p class="page">That job doesn't exist. <a href="#/">Back to Jobs</a></p>}>
      {(job) => <JobView job={job()} />}
    </Show>
  )
}

// A plain stand-in for the artwork file, so Download gives you something real.
const artwork = (job: Job) => {
  const wall = wallOf(job.wallId)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${wall.brickWidth * 10} ${wall.brickHeight * 10}"><rect width="100%" height="100%" fill="none" stroke="black"/><text x="50%" y="50%" text-anchor="middle" dominant-baseline="middle" font-family="sans-serif" font-size="24">${job.business}</text></svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

function JobView(props: { job: Job }) {
  const job = () => props.job
  const wall = () => wallOf(job().wallId)
  const [photo, setPhoto] = createSignal<string | null>(null)
  const [reporting, setReporting] = createSignal(false)
  let camera: HTMLInputElement | undefined

  const take = (event: Event) => {
    const file = (event.currentTarget as HTMLInputElement).files?.[0]
    if (file) setPhoto(URL.createObjectURL(file))
  }

  // Done goes back to the list, where the rest of this wall's jobs are waiting; Undo puts it back.
  // Beside the list, the next job on this wall opens straight away.
  const finish = () => {
    const { id, kind, business, code, wallId } = job()
    const next = visits().find((v) => v.wall.id === wallId)?.jobs.find((j) => j.id !== id)
    go(wide() && next ? `#/job/${next.id}` : "#/", () => updateJob(id, { done: { on: todayIso(), photo: photo() } }))
    toaster(`${DONE[kind]} ${business} · ${code}`, {
      action: { label: "Undo", onAction: () => updateJob(id, { done: undefined }) },
    })
  }

  return (
    <main class="page job">
      <a class="back-link" href={job().done ? "#/done" : "#/"}>
        ← Jobs
      </a>
      <div class="job-head">
        <h1 class="page-title">{job().business}</h1>
        <span class="code-pill">{job().code}</span>
      </div>
      <p class="due-line">
        <Show
          when={job().done}
          fallback={
            <>
              {VERB[job().kind]} by {short(job().due)}
              <Show when={overdue(job())}>
                <strong> · overdue</strong>
              </Show>
            </>
          }
        >
          {(d) => `${DONE[job().kind]} ${short(d().on)}`}
        </Show>
      </p>
      <Show when={job().problem && !job().done}>
        <span class="pill">Problem reported</span>
      </Show>
      <p class="hint">
        {wall().venue} · {wall().name}
        <br />
        {wall().location}
      </p>
      <WallMap wall={wall()} code={job().code} />

      <Show
        when={job().done?.photo}
        fallback={
          <div class="mark x-box">
            <span>{job().kind === "install" ? `Mark on ${wall().colour.toLowerCase()}` : "On the wall now"}</span>
          </div>
        }
      >
        {(src) => <img class="mark" src={src()} alt="Photo of the finished brick" />}
      </Show>

      <dl class="specs">
        <Show when={job().kind === "install"}>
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
        </Show>
        <div>
          <dt>Pay</dt>
          <dd>{$(RATE[job().kind])}</dd>
        </div>
      </dl>

      <Show when={job().kind === "install"}>
        <Show when={!job().done}>
          <a class="button" href={artwork(job())} download={`${job().code}-${job().business}.svg`}>
            Download artwork
          </a>
        </Show>
      </Show>

      <Show when={!job().done}>
        <button type="button" class="link-button" onClick={() => setReporting(true)}>
          Report a problem
        </button>

        {/* The camera opens straight away on a phone; on a computer it's a file picker. */}
        <input ref={camera} class="visually-hidden" type="file" accept="image/*" capture="environment" tabindex="-1" onChange={take} />
        <div class="job-bar">
          <Show
            when={photo()}
            fallback={
              <Button class="primary" onClick={() => camera?.click()}>
                Take photo
              </Button>
            }
          >
            {(src) => (
              <>
                <div class="photo-row">
                  <img class="thumb photo-thumb" src={src()} alt="Your photo" />
                  <span class="job-text">
                    <span class="job-name">Photo added</span>
                    <button type="button" class="link-button" onClick={() => camera?.click()}>
                      Retake
                    </button>
                  </span>
                </div>
                <Button class="primary" onClick={finish}>
                  Mark {DONE[job().kind].toLowerCase()}
                </Button>
              </>
            )}
          </Show>
        </div>
        <Report job={job()} open={reporting()} onOpenChange={setReporting} />
      </Show>
    </main>
  )
}

const REASONS = ["Can't reach the wall", "Wall is damaged", "Artwork doesn't fit", "Something else"]

// Blocparty follows up; the job stays on the list until it's done.
function Report(props: { job: Job; open: boolean; onOpenChange: (open: boolean) => void }) {
  const [reason, setReason] = createSignal<string | null>(null)
  const [note, setNote] = createSignal("")
  let sent = false
  const send = (event: SubmitEvent) => {
    event.preventDefault()
    if (!reason()) return
    updateJob(props.job.id, { problem: [reason(), note().trim()].filter(Boolean).join(" · ") })
    sent = true
    props.onOpenChange(false)
  }
  // Confirm once the sheet is gone: a toast raised while it's still closing gets lost.
  const closed = (open: boolean) => {
    if (open || !sent) return
    sent = false
    toaster("Problem sent")
  }
  return (
    <Dialog modal="trap-focus" open={props.open} onOpenChange={props.onOpenChange} onOpenChangeComplete={closed}>
      <DialogBackdrop class="sheet-backdrop" />
      <DialogContent inline={!wide()} class="problem-sheet">
        <div class="sheet-head">
          <DialogTitle class="sheet-title">Report a problem</DialogTitle>
          <DialogClose class="sheet-close" aria-label="Close">
            ×
          </DialogClose>
        </div>
        <form class="sheet-form" onSubmit={send}>
          <RadioGroup class="reasons" aria-label="What's wrong" value={reason()} onValueChange={(v) => setReason(v as string)}>
            <For each={REASONS}>
              {(r) => (
                <label class="reason">
                  <Radio value={r} class="radio">
                    <RadioIndicator class="radio-dot" />
                  </Radio>
                  {r}
                </label>
              )}
            </For>
          </RadioGroup>
          <Textarea class="note" aria-label="Note" placeholder="Add a note" value={note()} onValueChange={setNote} />
          <Button type="submit" class="primary" disabled={!reason()} focusableWhenDisabled>
            Send
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
