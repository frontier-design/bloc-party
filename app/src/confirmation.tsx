import { Button } from "@ui-sdk/solid/button"
import { longDate, renewBy, termEnd, termStart, type Term } from "./bloc-step"
import { Progress, STATUSES } from "./review-step"
import type { Venue } from "./venues"

type Status = "Awaiting approval" | "Changes requested" | "Approved" | "Scheduled" | "On the wall"
// `paidOn` is when the payment was pre-authorised; it's charged once the venue approves.
type BookedBloc = { venue: Venue; bloc: { name: string; term: Term }; paidOn: Date; status?: Status }

// Where a booked bloc stands: preview, status, the term ahead and receipts.
// `section` tags each piece so page transitions can stagger them.
function BlocStatus(props: BookedBloc & { section: string; id: string }) {
  const status = () => props.status ?? "Awaiting approval"
  // Changes requested sits where Awaiting approval does: the new logo goes back to it.
  const items = () => (status() === "Changes requested" ? [status(), ...STATUSES.slice(1)] : STATUSES)
  const current = () => Math.max(0, STATUSES.indexOf(status()))
  const start = () => termStart(props.venue, props.paidOn)
  const charged = () => current() > 0
  return (
    <>
      <div class={`placeholder-img x-box preview-wall ${props.section}`}>
        <span class="preview-label">Your bloc on the wall (preview)</span>
      </div>
      <div class={`step-card pad ${props.section}`}>
        <Progress items={items()} current={current()} />
      </div>
      <section class={`step-card pad stack gap-12 ${props.section}`} aria-labelledby={`${props.id}-term`}>
        <div class="section-head">
          <h2 id={`${props.id}-term`} class="step-title">
            Your term
          </h2>
          <span class="hint">Ends {longDate(termEnd(props.venue, props.bloc.term, start()))}</span>
        </div>
        <p class="hint">Only you can renew until {longDate(renewBy(props.venue, props.bloc.term, start()))}.</p>
        <Button class="continue">Renew my bloc</Button>
      </section>
      <section class={`step-card pad section-head ${props.section}`} aria-labelledby={`${props.id}-receipts`}>
        <h2 id={`${props.id}-receipts`} class="step-title">
          Receipts
        </h2>
        <span class="hint">{charged() ? "1 receipt" : "None yet"}</span>
      </section>
    </>
  )
}

// After paying: what was booked, where it stands, and the term ahead.
function Confirmation(props: BookedBloc & { onDone: () => void }) {
  return (
    <>
      <div class="stack booked-section">
        <h1 class="booked-title">You're booked!</h1>
        <p class="hint">
          Bloc {props.bloc.name} at {props.venue.name}
        </p>
      </div>
      <BlocStatus {...props} section="booked-section" id="booked" />
      <Button class="continue booked-section" onClick={props.onDone}>
        Done
      </Button>
    </>
  )
}

export { BlocStatus, Confirmation, type BookedBloc, type Status }
