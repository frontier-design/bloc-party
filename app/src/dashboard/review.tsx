import { Button } from "@ui-sdk/solid/button"
import { Field, FieldLabel } from "@ui-sdk/solid/field"
import { Textarea } from "@ui-sdk/solid/textarea"
import { createToaster } from "@ui-sdk/solid/toast"
import { createSignal, For, Show } from "solid-js"
import { blocAt, decide, restoreBloc, sameBusiness, type Wall } from "./data"

// The venue panel's toasts; its region sits in the dashboard.
export const toaster = createToaster({ duration: 8000 })
import { Rows, Timeline } from "./fields"
import { foldOpen } from "./motion"

// A mark awaiting approval, reviewed in the Bloc panel: checks, the term, then the decision.
export function Review(props: { wall: Wall; code: string }) {
  const d = () => blocAt(props.wall, props.code).dates ?? {}
  const others = () => sameBusiness(props.wall, props.code)
  // Failed checks flag, never block.
  const checks = () => [
    ["Readable at print size", "Pass"],
    ["Contrast on wall colour", "Pass"],
    ["Category open", "Pass"],
    others().length ? [`Already on this wall · ${others().join(", ")}`, "Flag"] : ["Not on this wall yet", "Pass"],
  ]
  // Declining needs a reason: it goes to the supporter with their refund.
  const [declining, setDeclining] = createSignal(false)
  const [reason, setReason] = createSignal("")
  // Either decision can be undone for 8 seconds.
  const choose = (decision: "Approved" | "Declined") => {
    const { wall, code } = props
    const before = blocAt(wall, code)
    decide(wall, code, decision)
    toaster(`${decision} ${before.business} · ${code}`, {
      action: { label: "Undo", onAction: () => restoreBloc(wall.id, code, before) },
    })
  }
  return (
    <>
      <section class="panel-section">
        <h3 class="hint">Checks</h3>
        <div class="review-checks">
          <For each={checks()}>
            {([label, value]) => (
              <div class="stat" data-flag={value === "Flag" ? "" : undefined}>
                <span class="hint">{label}</span>
                <span class="stat-value">{value}</span>
              </div>
            )}
          </For>
        </div>
      </section>
      <section class="panel-section">
        <h3 class="hint">Term</h3>
        <Rows pairs={[["Paid", d().paid], ["Decision due", d().due]]} />
        <Timeline start={d().start ?? ""} end={d().end ?? ""} label={(d().length ?? "").split(" · ")[0]} />
      </section>
      <Show
        when={declining()}
        fallback={
          <div class="review-actions">
            <Button class="strong" data-primary="" onClick={() => choose("Approved")}>
              Approve
            </Button>
            <Button onClick={() => setDeclining(true)}>Decline</Button>
          </div>
        }
      >
        <form
          class="decline"
          ref={foldOpen}
          onSubmit={(event) => {
            event.preventDefault()
            if (reason().trim()) choose("Declined")
          }}
        >
          <Field class="field">
            <FieldLabel>Reason for declining</FieldLabel>
            <Textarea
              class="text-input"
              rows={3}
              ref={(el: HTMLTextAreaElement) => queueMicrotask(() => el.focus())}
              value={reason()}
              onValueChange={setReason}
            />
          </Field>
          <div class="review-actions">
            <Button type="submit" class="strong" data-primary="" disabled={!reason().trim()}>
              Decline and refund
            </Button>
            <Button
              onClick={() => {
                setDeclining(false)
                setReason("")
              }}
            >
              Cancel
            </Button>
          </div>
        </form>
      </Show>
    </>
  )
}
