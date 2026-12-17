import { Button } from "@ui-sdk/solid/button"
import { For } from "solid-js"
import { longDate, shortDate, termEnd, termStart, type Term } from "./bloc-step"
import type { Business } from "./business-step"
import { SaveButton } from "./save-button"
import type { Venue } from "./venues"

const FAB_FEE = 60
const CAUSE_SHARE = 0.1
const VENUE_SHARE = 0.4

// Sales tax on the venue's province.
const TAX: Record<string, { label: string; rate: number }> = {
  Toronto: { label: "HST", rate: 0.13 },
  "Montréal": { label: "GST + QST", rate: 0.14975 },
  Vancouver: { label: "GST", rate: 0.05 },
}

const money = (n: number) => n.toLocaleString("en-CA", { style: "currency", currency: "CAD" })

const priceOf = (venue: Venue, term: Term) => {
  const tax = TAX[venue.city] ?? TAX.Toronto
  const taxAmount = Math.round(term.price * tax.rate * 100) / 100
  return { tax, taxAmount, total: term.price + taxAmount }
}

// The statuses a supporter's bloc moves through, as everyone sees them.
const STATUSES = ["Awaiting approval", "Approved", "Scheduled", "On the wall"]

// A row of boxes: filled once done, shaded for where it is now.
function Progress(props: { items: string[]; current: number }) {
  return (
    <ol class="progress">
      <For each={props.items}>
        {(item, i) => (
          <li data-state={i() < props.current ? "done" : i() === props.current ? "now" : undefined}>
            <span class="progress-box" aria-hidden="true" />
            {item}
            <span class="visually-hidden">
              {i() < props.current ? ", done" : i() === props.current ? ", now" : ""}
            </span>
          </li>
        )}
      </For>
    </ol>
  )
}

// Step 4 of booking: everything in one place, where the money goes, then pay (pre-authorised until the venue approves).
function ReviewStep(props: {
  venue: Venue
  bloc: { name: string; term: Term }
  business: Business
  onEdit: () => void
  onPay: () => void
  onSave: () => void
}) {
  const term = () => props.bloc.term
  const price = () => priceOf(props.venue, term())
  const start = () => termStart(props.venue)
  const split = () => {
    const p = term().price
    const cause = p * CAUSE_SHARE
    const venue = p * VENUE_SHARE
    return [
      { short: "Fab", label: "Fabricator", amount: FAB_FEE },
      { short: "Cause", label: "Your cause", amount: cause },
      { short: "Venue", label: "Your venue", amount: venue },
      { short: "Blocparty", label: "Blocparty", amount: p - FAB_FEE - cause - venue },
    ]
  }

  return (
    <>
      <div class="placeholder-img x-box preview-3d review-section">
        <span class="preview-label">3D preview of your bloc in position</span>
      </div>

      <section class="summary-card review-section" aria-label="Your bloc">
        <img class="summary-logo" src={props.business.logo.url} alt="" />
        <span class="stack">
          <strong>Bloc {props.bloc.name}</strong>
          <span class="hint">
            {props.business.trading} · {props.business.category}
          </span>
          <span class="hint">
            {term().label} · {shortDate(start())} – {shortDate(termEnd(props.venue, term(), start()))}
          </span>
        </span>
        <Button class="text-button" onClick={props.onEdit}>
          Edit
        </Button>
      </section>

      <dl class="price-lines review-section">
        <div>
          <dt>Bloc, {term().label}</dt>
          <dd>{money(term().price)}</dd>
        </div>
        <div>
          <dt>Tax ({price().tax.label})</dt>
          <dd>{money(price().taxAmount)}</dd>
        </div>
        <div class="price-total">
          <dt>Total</dt>
          <dd>{money(price().total)}</dd>
        </div>
      </dl>

      <section class="stack gap-12 review-section" aria-labelledby="dollar-title">
        <h2 id="dollar-title" class="step-title">
          Where each dollar goes
        </h2>
        <div class="split-bar" aria-hidden="true">
          <For each={split()}>{(part) => <span style={{ "flex-grow": part.amount }}>{part.short}</span>}</For>
        </div>
        <dl class="price-lines">
          <For each={split()}>
            {(part) => (
              <div>
                <dt>{part.label}</dt>
                <dd>{money(part.amount)}</dd>
              </div>
            )}
          </For>
        </dl>
        <p class="hint">Flat fabrication fee · 10% to your cause · 40% to the venue</p>
      </section>

      <section class="stack gap-12 review-section" aria-labelledby="next-title">
        <h2 id="next-title" class="step-title">
          What happens next
        </h2>
        <Progress items={STATUSES} current={-1} />
        <ol class="hint notes">
          <li>The venue reviews your logo within 5 business days.</li>
          <li>Once approved, it goes up on the install day, expected {longDate(start())}.</li>
        </ol>
      </section>

      <div class="stack gap-12 review-section">
        <Button class="continue strong" onClick={props.onPay}>
          Pay {money(price().total)}
        </Button>
        <p class="hint center">You're charged only when the venue approves your logo.</p>
        <SaveButton onClick={props.onSave} />
      </div>
    </>
  )
}

export { Progress, ReviewStep, STATUSES }
