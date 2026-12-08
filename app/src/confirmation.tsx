import { Button } from "@ui-sdk/solid/button"
import { longDate, shortDate, termEnd, type Term } from "./bloc-step"
import { Progress } from "./review-step"
import type { Venue } from "./venues"

// After paying: what was booked, where it stands, and the term ahead.
function Confirmation(props: { venue: Venue; bloc: { name: string; term: Term }; paidOn: Date; onDone: () => void }) {
  return (
    <>
      <div class="stack booked-section">
        <h1 class="booked-title">You're booked!</h1>
        <p class="hint">
          Bloc {props.bloc.name} at {props.venue.name}
        </p>
      </div>
      <div class="placeholder-img x-box preview-wall booked-section">
        <span class="preview-label">Your bloc on the wall (preview)</span>
      </div>
      <div class="step-card pad booked-section">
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
      <section class="step-card pad stack gap-12 booked-section" aria-labelledby="term-card-title">
        <div class="section-head">
          <h2 id="term-card-title" class="step-title">
            Your term
          </h2>
          <span class="hint">Ends {longDate(termEnd(props.bloc.term.months))}</span>
        </div>
        <p class="hint">
          Renewal opens 30 days before your term ends. We'll remind you at 30, 14 and 3 days.
        </p>
        <Button class="continue">Keep my Bloc — renew</Button>
      </section>
      <section class="step-card pad section-head booked-section" aria-labelledby="receipts-title">
        <h2 id="receipts-title" class="step-title">
          Receipts
        </h2>
        <span class="hint">1 receipt</span>
      </section>
      <Button class="continue booked-section" onClick={props.onDone}>
        Done
      </Button>
    </>
  )
}

export { Confirmation }
