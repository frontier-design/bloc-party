import { Button } from "@ui-sdk/solid/button"
import { animate, stagger } from "motion"
import { createEffect, createMemo, createSignal, onCleanup, Show } from "solid-js"
import { SpotGrid, TermCards, TERMS, TickIcon, type Term } from "./bloc-step"
import {
  createDetails,
  createMark,
  DetailsFields,
  isAutofill,
  MarkFields,
  type Details,
  type Mark,
} from "./business-step"
import { closeFold, openFold } from "./folds"
import { easeOut } from "./motion-prefs"
import { spotName, spotsOf, type Venue, type Wall } from "./venues"

const PencilIcon = () => (
  <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" />
  </svg>
)

// Fold one section into its header, open the next, and stagger in what's inside it.
const handOver = async (from: HTMLElement, to: HTMLElement, parts: string) => {
  await closeFold(from)
  const items = [...to.querySelectorAll<HTMLElement>(parts)]
  for (const el of items) el.style.opacity = "0"
  await openFold(to)
  animate(items, { opacity: [0, 1], y: [12, 0] }, { ...easeOut(250), delay: stagger(0.06) })
}

// Step 1 of the logo-first flow: the logo, then a spot on the wall with the logo previewed in it.
function LogoSpotStep(props: {
  venue: Venue
  wall: Wall
  collapsed?: boolean
  initial?: { mark: Mark; spotId: string }
  onConfirm?: () => void
  onContinue: (next: { mark: Mark; name: string; spotId: string }) => void
  onSave: () => void
}) {
  const init = props.initial
  const mark = createMark(init?.mark)
  const spots = createMemo(() => spotsOf(props.wall, `${props.venue.id}/${props.wall.id}`))
  const [logoDone, setLogoDone] = createSignal(Boolean(init))
  const [spotId, setSpotId] = createSignal<string | null>(init?.spotId ?? null)
  const [confirmed, setConfirmed] = createSignal(Boolean(init))
  const spot = () => spots().find((s) => s.id === spotId())
  const ready = () => (logoDone() ? confirmed() : mark.logo() !== null)
  let logoFold!: HTMLDivElement
  let spotFold!: HTMLDivElement

  // While the venue card is open for a change, both sections fold; then the open one comes back.
  let wasCollapsed = Boolean(props.collapsed)
  createEffect(
    () => Boolean(props.collapsed),
    (collapsed) => {
      if (collapsed === wasCollapsed) return
      wasCollapsed = collapsed
      if (collapsed) {
        closeFold(logoFold)
        closeFold(spotFold)
      } else if (!logoDone()) {
        openFold(logoFold)
      } else if (!confirmed()) {
        openFold(spotFold)
      }
    },
  )

  const appear = (el: HTMLElement) => animate(el, { opacity: [0, 1], y: [6, 0] }, easeOut(200))

  const toSpot = async () => {
    setLogoDone(true)
    await handOver(logoFold, spotFold, ".step-body > *")
  }
  const editLogo = async () => {
    setLogoDone(false)
    setConfirmed(false)
    await closeFold(spotFold)
    await openFold(logoFold)
  }
  const confirm = async () => {
    props.onConfirm?.()
    await closeFold(spotFold)
    setConfirmed(true)
  }
  const changeSpot = async () => {
    setConfirmed(false)
    await openFold(spotFold)
  }

  const autofill = (event: KeyboardEvent) => {
    if (!isAutofill(event) || logoDone()) return
    event.preventDefault()
    mark.fill()
  }
  document.addEventListener("keydown", autofill)
  onCleanup(() => document.removeEventListener("keydown", autofill))

  return (
    <>
      <section class="step-card bloc-section" aria-labelledby="logo-title">
        <div class="step-head">
          <span class="step-num">2</span>
          <span class="venue-bar-text">
            <h2 id="logo-title" class="step-title">
              Your logo
            </h2>
            <Show when={logoDone()}>
              <span class="hint">{mark.logo()?.name} · uploaded</span>
            </Show>
          </span>
          <Show when={logoDone()}>
            <Button class="text-button" onClick={editLogo}>
              Edit
            </Button>
          </Show>
        </div>
        <div
          ref={(el) => {
            logoFold = el
            if (init) el.style.height = "0px"
          }}
          class="step-fold"
          inert={logoDone() || props.collapsed}
        >
          <div class="step-body">
            <MarkFields mark={mark} previewLabel="Your logo on a sample bloc" />
          </div>
        </div>
      </section>

      <section class="step-card bloc-section" aria-labelledby="spot-title">
        <div class="step-head">
          <span class="step-num">3</span>
          <span class="venue-bar-text">
            <h2 id="spot-title" class="step-title">
              Select a spot
            </h2>
            <Show when={!logoDone()}>
              <span class="hint">Add your logo first</span>
            </Show>
            <Show when={confirmed() && spot()}>
              {(s) => (
                <span ref={appear} class="hint">
                  Bloc {spotName(s())}
                </span>
              )}
            </Show>
          </span>
          <Show when={confirmed()}>
            <Button class="icon-button" aria-label="Change spot" onClick={changeSpot}>
              <PencilIcon />
            </Button>
          </Show>
        </div>
        <div
          ref={(el) => {
            spotFold = el
            el.style.height = "0px"
          }}
          class="step-fold"
          inert={!logoDone() || confirmed() || props.collapsed}
        >
          <div class="step-body">
            <SpotGrid
              wall={props.wall}
              spots={spots()}
              labelledBy="spot-title"
              value={spotId()}
              onChange={setSpotId}
              logoUrl={mark.logo()?.url}
            />
            <Show when={spot()}>
              {(s) => (
                <div ref={appear} class="bloc-summary">
                  <strong>Bloc {spotName(s())}</strong>
                  <Button class="tick-button" aria-label={`Confirm bloc ${spotName(s())}`} onClick={confirm}>
                    <TickIcon />
                  </Button>
                </div>
              )}
            </Show>
          </div>
        </div>
      </section>

      <Button
        class="continue bloc-section"
        disabled={!ready()}
        focusableWhenDisabled
        onClick={() => {
          if (!logoDone()) toSpot()
          else props.onContinue({ mark: mark.value(), name: spotName(spot()!), spotId: spotId()! })
        }}
      >
        Continue
      </Button>
      <button class="link-button center bloc-section" onClick={props.onSave}>
        Save and continue later
      </button>
    </>
  )
}

// Step 2 of the logo-first flow: business details, then the term.
function DetailsTermStep(props: {
  initial?: { details: Details | null; termId: string | null }
  onContinue: (next: { details: Details; term: Term }) => void
  onSave: () => void
}) {
  const init = props.initial
  const details = createDetails(init?.details)
  const [detailsDone, setDetailsDone] = createSignal(Boolean(init?.details))
  const [termId, setTermId] = createSignal<string | null>(init?.termId ?? null)
  const ready = () => (detailsDone() ? termId() !== null : details.valid())
  let detailsFold!: HTMLDivElement
  let termFold!: HTMLDivElement

  const toTerm = async () => {
    setDetailsDone(true)
    await handOver(detailsFold, termFold, ".term-card, .term-note")
  }
  const editDetails = async () => {
    setDetailsDone(false)
    await closeFold(termFold)
    await openFold(detailsFold)
  }

  const autofill = (event: KeyboardEvent) => {
    if (!isAutofill(event)) return
    event.preventDefault()
    if (!detailsDone()) details.fill()
    else setTermId(TERMS.find((t) => t.best)!.id)
  }
  document.addEventListener("keydown", autofill)
  onCleanup(() => document.removeEventListener("keydown", autofill))

  return (
    <>
      <section class="step-card business-section" aria-labelledby="details-title">
        <div class="step-head">
          <span class="step-num">1</span>
          <span class="venue-bar-text">
            <h2 id="details-title" class="step-title">
              Business details
            </h2>
            <Show when={detailsDone()}>
              <span class="hint">
                {details.trading()} · {details.category()}
              </span>
            </Show>
          </span>
          <Show when={detailsDone()}>
            <Button class="text-button" onClick={editDetails}>
              Edit
            </Button>
          </Show>
        </div>
        <div
          ref={(el) => {
            detailsFold = el
            if (init?.details) el.style.height = "0px"
          }}
          class="step-fold"
          inert={detailsDone()}
        >
          <div class="step-body">
            <DetailsFields details={details} />
          </div>
        </div>
      </section>

      <section class="step-card business-section" aria-labelledby="term-title">
        <div class="step-head">
          <span class="step-num">2</span>
          <span class="venue-bar-text">
            <h2 id="term-title" class="step-title">
              Select a term
            </h2>
            <Show when={!detailsDone()}>
              <span class="hint">Add your business details first</span>
            </Show>
          </span>
        </div>
        <div
          ref={(el) => {
            termFold = el
            if (!init?.details) el.style.height = "0px"
          }}
          class="step-fold"
          inert={!detailsDone()}
        >
          <div class="step-body">
            <TermCards labelledBy="term-title" value={termId()} onChange={setTermId} />
          </div>
        </div>
      </section>

      <Button
        class="continue business-section"
        disabled={!ready()}
        focusableWhenDisabled
        onClick={() => {
          if (!detailsDone()) toTerm()
          else props.onContinue({ details: details.value(), term: TERMS.find((t) => t.id === termId())! })
        }}
      >
        Continue
      </Button>
      <button class="link-button center business-section" onClick={props.onSave}>
        Save and continue later
      </button>
    </>
  )
}

export { DetailsTermStep, LogoSpotStep }
