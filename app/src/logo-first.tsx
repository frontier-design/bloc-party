import { Button } from "@ui-sdk/solid/button"
import { animate, stagger } from "motion"
import { createEffect, createMemo, createSignal, onCleanup, Show } from "solid-js"
import { SpotGrid, TermCards, type Term } from "./bloc-step"
import {
  createDetails,
  createMark,
  DetailsFields,
  isAutofill,
  MarkFields,
  type Business,
} from "./business-step"
import { closeFold, openFold } from "./folds"
import { SaveButton } from "./save-button"
import { easeOut } from "./motion-prefs"
import { spotName, spotsOf, termsOf, type Venue, type Wall } from "./venues"

const PencilIcon = () => (
  <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" />
  </svg>
)

// Open a section and stagger in what's inside it.
const reveal = async (fold: HTMLElement, parts: string) => {
  const items = [...fold.querySelectorAll<HTMLElement>(parts)]
  for (const el of items) el.style.opacity = "0"
  await openFold(fold)
  animate(items, { opacity: [0, 1], y: [12, 0] }, { ...easeOut(250), delay: stagger(0.06) })
}

// Step 1 of the primary flow: a bloc on the wall, under the venue card.
// Nothing follows it on the page, so picking a bloc is enough to continue.
function SpotStep(props: {
  venue: Venue
  wall: Wall
  collapsed?: boolean
  initial?: { spotId: string }
  onPick?: (next: { name: string; spotId: string }) => void
  onContinue: (next: { name: string; spotId: string }) => void
  onSave: () => void
}) {
  const spots = createMemo(() => spotsOf(props.wall, `${props.venue.id}/${props.wall.id}`))
  const [spotId, setSpotId] = createSignal<string | null>(props.initial?.spotId ?? null)
  const spot = () => spots().find((s) => s.id === spotId())
  let spotFold!: HTMLDivElement

  // While the venue card is open for a change, the bloc folds away, then comes back.
  let wasCollapsed = Boolean(props.collapsed)
  createEffect(
    () => Boolean(props.collapsed),
    (collapsed) => {
      if (collapsed === wasCollapsed) return
      wasCollapsed = collapsed
      if (collapsed) closeFold(spotFold)
      else openFold(spotFold)
    },
  )

  const appear = (el: HTMLElement) => animate(el, { opacity: [0, 1], y: [6, 0] }, easeOut(200))

  const pick = (id: string) => {
    setSpotId(id)
    // The new id isn't readable until the next flush, so look the bloc up directly.
    const picked = spots().find((s) => s.id === id)
    if (picked) props.onPick?.({ name: spotName(picked), spotId: id })
  }

  return (
    <>
      <section class="step-card bloc-section" aria-labelledby="spot-title">
        <div class="step-head">
          <span class="step-num">2</span>
          <h2 id="spot-title" class="step-title">
            Select a bloc
          </h2>
        </div>
        <div ref={spotFold} class="step-fold" inert={props.collapsed}>
          <div class="step-body">
            <SpotGrid wall={props.wall} spots={spots()} labelledBy="spot-title" value={spotId()} onChange={pick} />
            <Show when={spot()}>
              {(s) => (
                <div ref={appear} class="bloc-summary">
                  <strong>Bloc {spotName(s())}</strong>
                </div>
              )}
            </Show>
          </div>
        </div>
      </section>

      <Button
        class="continue bloc-section"
        disabled={!spot()}
        focusableWhenDisabled
        onClick={() => props.onContinue({ name: spotName(spot()!), spotId: spotId()! })}
      >
        Continue
      </Button>
      <SaveButton class="bloc-section" onClick={props.onSave} />
    </>
  )
}

type Phase = "details" | "logo" | "term"

// Step 2 of the primary flow: business details, then the logo, then one of the wall's terms.
// Each card has its own Next; Continue under them goes on to Review.
function DetailsStep(props: {
  venue: Venue
  wall: Wall
  blocName: string
  initial?: { business: Business; termId: string | null }
  onContinue: (next: { business: Business; term: Term }) => void
  onSave: () => void
}) {
  const init = props.initial
  const terms = () => termsOf(props.wall)
  const details = createDetails(init?.business)
  const mark = createMark(init?.business)
  const [phase, setPhase] = createSignal<Phase>(init ? "term" : "details")
  const [termId, setTermId] = createSignal<string | null>(
    terms().some((t) => t.id === init?.termId) ? init!.termId : null,
  )
  const folds = {} as Record<Phase, HTMLDivElement>
  const ready = () => details.valid() && mark.logo() !== null && termId() !== null && phase() === "term"

  // Fold the open section into its header, then open the one asked for.
  const moveTo = async (next: Phase) => {
    const from = phase()
    if (from === next) return
    setPhase(next)
    await closeFold(folds[from])
    await reveal(folds[next], next === "term" ? ".term-card, .term-note" : ".step-body > *")
  }

  const autofill = (event: KeyboardEvent) => {
    if (!isAutofill(event)) return
    event.preventDefault()
    if (phase() === "details") details.fill()
    else if (phase() === "logo") mark.fill()
    else setTermId((terms().find((t) => t.best) ?? terms()[0]).id)
  }
  document.addEventListener("keydown", autofill)
  onCleanup(() => document.removeEventListener("keydown", autofill))

  const foldRef = (p: Phase) => (el: HTMLDivElement) => {
    folds[p] = el
    if (p !== phase()) el.style.height = "0px"
  }

  return (
    <>
      <section class="step-card business-section" aria-labelledby="details-title">
        <div class="step-head">
          <span class="step-num">1</span>
          <span class="venue-bar-text">
            <h2 id="details-title" class="step-title">
              Business details
            </h2>
            <Show when={phase() !== "details"}>
              <span class="hint">
                {details.trading()} · {details.category()}
              </span>
            </Show>
          </span>
          <Show when={phase() !== "details"}>
            <Button class="text-button" onClick={() => moveTo("details")}>
              Edit
            </Button>
          </Show>
        </div>
        <div ref={foldRef("details")} class="step-fold" inert={phase() !== "details"}>
          <div class="step-body">
            <DetailsFields details={details} />
            <Button class="continue details-next" disabled={!details.valid()} focusableWhenDisabled onClick={() => moveTo("logo")}>
              Next
            </Button>
          </div>
        </div>
      </section>

      <section class="step-card business-section" aria-labelledby="logo-title">
        <div class="step-head">
          <span class="step-num">2</span>
          <span class="venue-bar-text">
            <h2 id="logo-title" class="step-title">
              Your logo
            </h2>
            <Show when={phase() === "details" && !mark.logo()}>
              <span class="hint">Add your business details first</span>
            </Show>
            <Show when={phase() !== "logo" && mark.logo()}>
              <span class="hint">{mark.logo()?.name} · uploaded</span>
            </Show>
          </span>
          <Show when={phase() !== "logo" && mark.logo()}>
            <Button class="text-button" onClick={() => moveTo("logo")}>
              Edit
            </Button>
          </Show>
        </div>
        <div ref={foldRef("logo")} class="step-fold" inert={phase() !== "logo"}>
          <div class="step-body">
            <MarkFields mark={mark} previewLabel={`Your logo on Bloc ${props.blocName}`} />
            <Button class="continue" disabled={!mark.logo()} focusableWhenDisabled onClick={() => moveTo("term")}>
              Next
            </Button>
          </div>
        </div>
      </section>

      <section class="step-card business-section" aria-labelledby="term-title">
        <div class="step-head">
          <span class="step-num">3</span>
          <span class="venue-bar-text">
            <h2 id="term-title" class="step-title">
              Select a term
            </h2>
            <Show when={phase() !== "term"}>
              <span class="hint">Add your logo first</span>
            </Show>
          </span>
        </div>
        <div ref={foldRef("term")} class="step-fold" inert={phase() !== "term"}>
          <div class="step-body">
            <TermCards venue={props.venue} terms={terms()} labelledBy="term-title" value={termId()} onChange={setTermId} />
          </div>
        </div>
      </section>

      <Button
        class="continue business-section"
        disabled={!ready()}
        focusableWhenDisabled
        onClick={() =>
          props.onContinue({
            business: { ...details.value(), ...mark.value() },
            term: terms().find((t) => t.id === termId())!,
          })
        }
      >
        Continue
      </Button>
      <SaveButton class="business-section" onClick={props.onSave} />
    </>
  )
}

export { DetailsStep, SpotStep }
