import { Button } from "@ui-sdk/solid/button"
import { longDate, shortDate, termEnd, type Term } from "./bloc-step"
import { Progress } from "./review-step"
import type { Venue } from "./venues"

type BookedBloc = { venue: Venue; bloc: { name: string; term: Term }; paidOn: Date }

// Where a paid bloc stands: preview, progress, the term ahead and receipts.
// `section` tags each piece so page transitions can stagger them.
function BlocStatus(props: BookedBloc & { section: string; id: string }) {
  return (
    <>
      <div class={`placeholder-img x-box preview-wall ${props.section}`}>
        <span class="preview-label">Your bloc on the wall (preview)</span>
      </div>
      <div class={`step-card pad ${props.section}`}>
        <Progress
          items={[
            `Paid · ${shortDate(props.paidOn)}`,
            "Venue reviewing your mark",
            "Scheduled for install",
            "On the wall",
          ]}
          current={1}
        />
      </div>
      <section class={`step-card pad stack gap-12 ${props.section}`} aria-labelledby={`${props.id}-term`}>
        <div class="section-head">
          <h2 id={`${props.id}-term`} class="step-title">
            Your term
          </h2>
          <span class="hint">Ends {longDate(termEnd(props.bloc.term.months))}</span>
        </div>
        <p class="hint">
          Renewal opens 30 days before your term ends. We'll remind you at 30, 14 and 3 days.
        </p>
        <Button class="continue">Keep my Bloc — renew</Button>
      </section>
      <section class={`step-card pad section-head ${props.section}`} aria-labelledby={`${props.id}-receipts`}>
        <h2 id={`${props.id}-receipts`} class="step-title">
          Receipts
        </h2>
        <span class="hint">1 receipt</span>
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

export { BlocStatus, Confirmation, type BookedBloc }
