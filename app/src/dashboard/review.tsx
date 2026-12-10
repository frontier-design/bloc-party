import { Button } from "@ui-sdk/solid/button"
import { createToaster } from "@ui-sdk/solid/toast"
import { For } from "solid-js"
import { blocAt, decide, restoreBloc, sameBusiness, type Wall } from "./data"

// The venue panel's toasts; its region sits in the dashboard.
export const toaster = createToaster({ duration: 8000 })
import { Rows, Timeline } from "./fields"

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
      <div class="review-actions">
        <Button class="strong" data-primary="" onClick={() => choose("Approved")}>
          Approve
        </Button>
        <Button onClick={() => choose("Declined")}>Decline</Button>
      </div>
      <p class="hint">Declining refunds in full</p>
    </>
  )
}
