import { Button } from "@ui-sdk/solid/button"
import { Radio, RadioGroup, RadioIndicator } from "@ui-sdk/solid/radio"
import { Textarea } from "@ui-sdk/solid/textarea"
import { createSignal, For, Show } from "solid-js"
import { blocAt, updateJob, type FabWall } from "./data"
import { toaster } from "./routes"
import { openOnWall, type Open } from "./job"

const REASONS = ["Logo file won't print", "Logo doesn't fit the brick", "Wrong colour for the wall", "Something else"]

// Its own screen on the phone; beside the wall on a wide screen. Back returns to the Bloc.
export function ReportPage(props: { wall: FabWall; code: string; open?: Open }) {
  const back = () => `#/wall/${props.wall.id}/${props.code}`
  const open = () => props.open ?? openOnWall(props.wall.id)
  const [reason, setReason] = createSignal<string | null>(null)
  const [note, setNote] = createSignal("")
  const [photo, setPhoto] = createSignal<string | null>(null)
  let camera: HTMLInputElement | undefined

  const take = (event: Event) => {
    const file = (event.currentTarget as HTMLInputElement).files?.[0]
    if (file) setPhoto(URL.createObjectURL(file))
  }

  const send = (event: SubmitEvent) => {
    event.preventDefault()
    const job = blocAt(props.wall, props.code).job
    if (!reason() || !job) return
    open()(props.code, false, () => updateJob(job.id, { problem: [reason(), note().trim()].filter(Boolean).join(" · ") }))
    toaster("Sent to Blocparty")
  }

  return (
    <section class="page report">
      <div class="report-head">
        <a
          class="icon-back"
          href={back()}
          aria-label="Back"
          onClick={(e) => {
            if (!props.open) return
            e.preventDefault()
            props.open(props.code)
          }}
        >
          ‹
        </a>
        <div>
          <span class="hint">Bloc {props.code}</span>
          <h1 class="report-title">Report a problem</h1>
        </div>
      </div>
      <form class="report-form" onSubmit={send}>
        <RadioGroup class="reasons" aria-labelledby="whats-wrong" value={reason()} onValueChange={(v) => setReason(v as string)}>
          <h2 id="whats-wrong" class="section-title">
            What's wrong?
          </h2>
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

        <input ref={camera} class="visually-hidden" type="file" accept="image/*" capture="environment" tabindex="-1" onChange={take} />
        <Show
          when={photo()}
          fallback={
            <button type="button" class="add-photo" onClick={() => camera?.click()}>
              Add photo (recommended)
            </button>
          }
        >
          {(src) => (
            <div class="photo-row">
              <img class="thumb photo-thumb" src={src()} alt="Your photo" />
              <span class="job-text">
                <span class="job-name">Photo added</span>
                <button type="button" class="link-button" onClick={() => camera?.click()}>
                  Retake
                </button>
              </span>
            </div>
          )}
        </Show>

        <label class="field">
          <span class="field-label">Notes</span>
          <Textarea class="note" value={note()} onValueChange={setNote} />
        </label>

        <div class="job-bar">
          <Button type="submit" class="primary" disabled={!reason()} focusableWhenDisabled>
            Send report
          </Button>
        </div>
      </form>
    </section>
  )
}
