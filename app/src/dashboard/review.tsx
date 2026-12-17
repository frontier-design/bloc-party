import { Button } from "@ui-sdk/solid/button"
import { Field, FieldLabel } from "@ui-sdk/solid/field"
import { Textarea } from "@ui-sdk/solid/textarea"
import { createToaster } from "@ui-sdk/solid/toast"
import { createSignal, For, Show } from "solid-js"
import { blocAt, decide, restoreBloc, sameBusiness, type Decision, type Wall } from "./data"

// The venue panel's toasts; its region sits in the dashboard.
export const toaster = createToaster({ duration: 8000 })
import { Rows, Timeline } from "./fields"
import { foldOpen } from "./motion"

// A logo awaiting approval, reviewed in the Bloc panel: checks, the term, then the decision.
export function Review(props: { wall: Wall; code: string }) {
  const bloc = () => blocAt(props.wall, props.code)
  const d = () => bloc().dates ?? {}
  const others = () => sameBusiness(props.wall, props.code)
  // Failed checks are pointed out, never blocking.
  const checks = () => [
    ["Readable at print size", "Pass"],
    [`Prints in ${props.wall.logoColour} on ${props.wall.colour}`, "Pass"],
    ["Category accepted", "Pass"],
    others().length ? [`Already on this wall · ${others().join(", ")}`, "Check"] : ["Not on this wall yet", "Pass"],
  ]
  // Asking for changes needs a note to the supporter; declining needs a reason.
  const [asking, setAsking] = createSignal<"Changes requested" | "Declined" | null>(null)
  const [text, setText] = createSignal("")
  // Every decision can be undone for 8 seconds.
  const choose = (decision: Decision) => {
    const { wall, code } = props
    const before = blocAt(wall, code)
    decide(wall, code, decision, text().trim())
    const title = decision === "Changes requested" ? `Asked ${before.business} for changes · ${code}` : `${decision} ${before.business} · ${code}`
    toaster(title, { action: { label: "Undo", onAction: () => restoreBloc(wall.id, code, before) } })
  }
  return (
    <>
      <section class="panel-section">
        <h3 class="hint">Checks</h3>
        <div class="review-checks">
          <For each={checks()}>
            {([label, value]) => (
              <div class="stat" data-check={value === "Check" ? "" : undefined}>
                <span class="hint">{label}</span>
                <span class="stat-value">{value}</span>
              </div>
            )}
          </For>
        </div>
      </section>
      <section class="panel-section">
        <h3 class="hint">Term</h3>
        <Rows pairs={[["Pre-authorised", d().paid], ["Decision due", d().due]]} />
        <Timeline start={d().start ?? ""} end={d().end ?? ""} label={bloc().term} />
      </section>
      <Show
        when={asking()}
        keyed
        fallback={
          <div class="review-actions">
            <Button class="strong" data-primary="" onClick={() => choose("Approved")}>
              Approve
            </Button>
            <Button onClick={() => setAsking("Changes requested")}>Ask for changes</Button>
            <Button onClick={() => setAsking("Declined")}>Decline</Button>
          </div>
        }
      >
        {(decision) => (
          <form
            class="decline"
            ref={foldOpen}
            onSubmit={(event) => {
              event.preventDefault()
              if (text().trim()) choose(decision)
            }}
          >
            <Field class="field">
              <FieldLabel>{decision === "Declined" ? "Reason for declining" : "Note to the supporter"}</FieldLabel>
              <Textarea
                class="text-input"
                rows={3}
                ref={(el: HTMLTextAreaElement) => queueMicrotask(() => el.focus())}
                value={text()}
                onValueChange={setText}
              />
            </Field>
            <div class="review-actions">
              <Button type="submit" class="strong" data-primary="" disabled={!text().trim()}>
                {decision === "Declined" ? "Decline" : "Ask for changes"}
              </Button>
              <Button
                onClick={() => {
                  setAsking(null)
                  setText("")
                }}
              >
                Cancel
              </Button>
            </div>
          </form>
        )}
      </Show>
    </>
  )
}
