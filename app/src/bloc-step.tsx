import { Button } from "@ui-sdk/solid/button"
import { Popover, PopoverArrow, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger } from "@ui-sdk/solid/popover"
import { Radio, RadioGroup } from "@ui-sdk/solid/radio"
import { animate, stagger } from "motion"
import { createEffect, createMemo, createSignal, For, Show } from "solid-js"
import { closeFold, openFold } from "./folds"
import { easeOut } from "./motion-prefs"
import { SaveButton } from "./save-button"
import {
  CENTREPIECE,
  DEFAULT_TERMS,
  fileOf,
  rankOf,
  spotName,
  spotsOf,
  termsOf,
  WALL_COLS,
  WALL_ROWS,
  type Holder,
  type Spot,
  type Term,
  type Venue,
  type Wall,
} from "./venues"

export type { Term }
export const TERMS = DEFAULT_TERMS

const range = (n: number) => Array.from({ length: n }, (_, i) => i + 1)

// When a term runs, all in one place. Terms start and end on the venue's install day.
// A term starts on the first install day whose cutoff falls after the venue has had time to approve.
const APPROVAL_DAYS = 7
const installOn = (venue: Venue, year: number, month: number) => new Date(year, month, venue.installDay)
const addDays = (date: Date, days: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)
export const termStart = (venue: Venue, from = new Date()) => {
  const approved = addDays(from, APPROVAL_DAYS)
  for (let month = from.getMonth(); ; month++) {
    const day = installOn(venue, from.getFullYear(), month)
    if (addDays(day, -venue.cutoffDays) >= approved) return day
  }
}
// A term ends on the install day its length in months after it starts (exact seasons are still open).
export const termEnd = (venue: Venue, term: Term, start = termStart(venue)) =>
  installOn(venue, start.getFullYear(), start.getMonth() + term.months)
// Secure renewal closes one install day before the term ends.
export const renewBy = (venue: Venue, term: Term, start = termStart(venue)) => {
  const end = termEnd(venue, term, start)
  return installOn(venue, end.getFullYear(), end.getMonth() - 1)
}
export const shortDate = (date: Date) =>
  date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })
export const longDate = (date: Date) =>
  date.toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" })
const dollars = (n: number) => `$${n.toLocaleString("en-CA")}`

// The wall as a grid of blocs around the venue's centrepiece; the chosen bloc says "You".
export function SpotGrid(props: {
  wall: Wall
  spots: Spot[]
  labelledBy: string
  value: string | null
  onChange: (id: string) => void
}) {
  return (
    <div class="wall-frame">
      <span class="hint">{props.wall.location}</span>
      <RadioGroup
        class="spot-grid"
        aria-labelledby={props.labelledBy}
        value={props.value}
        onValueChange={(next) => next && props.onChange(next)}
      >
        <span
          class="placeholder-img x-box"
          aria-hidden="true"
          style={{
            "grid-row": `${CENTREPIECE.row} / span ${CENTREPIECE.rows}`,
            "grid-column": `${CENTREPIECE.col + 1} / span ${CENTREPIECE.cols}`,
          }}
        />
        <For each={range(WALL_ROWS)}>
          {(row) => (
            <span class="axis" aria-hidden="true" style={{ "grid-row": `${row}`, "grid-column": "1" }}>
              {rankOf(row)}
            </span>
          )}
        </For>
        <For each={range(WALL_COLS)}>
          {(col) => (
            <span class="axis" aria-hidden="true" style={{ "grid-row": `${WALL_ROWS + 1}`, "grid-column": `${col + 1}` }}>
              {fileOf(col)}
            </span>
          )}
        </For>
        <For each={props.spots}>
          {(s) => (
            <Show
              when={s.holder}
              fallback={
                <Radio
                  value={s.id}
                  class="spot"
                  aria-label={spotName(s)}
                  style={{ "grid-row": `${s.row}`, "grid-column": `${s.col + 1}` }}
                >
                  {props.value === s.id ? "You" : ""}
                </Radio>
              }
            >
              {(holder) => <TakenSpot spot={s} holder={holder()} />}
            </Show>
          )}
        </For>
      </RadioGroup>
    </div>
  )
}

// A taken bloc isn't selectable; tapping it shows whose it is and since when.
function TakenSpot(props: { spot: Spot; holder: Holder }) {
  return (
    <Popover>
      <PopoverTrigger
        class="spot"
        data-taken=""
        aria-label={`${spotName(props.spot)}, taken`}
        style={{ "grid-row": `${props.spot.row}`, "grid-column": `${props.spot.col + 1}` }}
      >
        Taken
      </PopoverTrigger>
      {/* On the edge columns the card lines up with the bloc's outer edge so it stays inside the phone. */}
      <PopoverContent
        class="taken-card"
        side="top"
        align={props.spot.col === 1 ? "start" : props.spot.col === WALL_COLS ? "end" : "center"}
        sideOffset={8}
        arrowPadding={8}
      >
        <PopoverArrow class="taken-arrow" />
        <PopoverTitle class="taken-name">{props.holder.name}</PopoverTitle>
        <PopoverDescription class="hint">
          Since {props.holder.since.toLocaleDateString(undefined, { month: "long", year: "numeric" })}
        </PopoverDescription>
      </PopoverContent>
    </Popover>
  )
}

// The wall's terms as cards (one to four), then when the term is expected to start.
export function TermCards(props: {
  venue: Venue
  terms: Term[]
  labelledBy: string
  value: string | null
  onChange: (id: string) => void
}) {
  return (
    <>
      <RadioGroup
        class="term-cards"
        aria-labelledby={props.labelledBy}
        value={props.value}
        onValueChange={(next) => next && props.onChange(next)}
      >
        <For each={props.terms}>
          {(term) => (
            <label class="term-card">
              <Show when={term.best}>
                <span class="term-badge">Recommended</span>
              </Show>
              <span class="term-text">
                <strong>{term.label}</strong>
                <strong class="term-price">{dollars(term.price)}</strong>
                <span class="hint">{term.note}</span>
              </span>
              <span class="term-pick" aria-hidden="true">
                <span class="tick-box">
                  <Show when={props.value === term.id}>
                    <TickIcon />
                  </Show>
                </span>
                {props.value === term.id ? "Selected" : "Select"}
              </span>
              <Radio value={term.id} class="radio visually-hidden" aria-label={term.label} />
            </label>
          )}
        </For>
      </RadioGroup>
      <p class="term-note">Expected start {longDate(termStart(props.venue))}</p>
    </>
  )
}

export function TickIcon() {
  return (
    <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  )
}

// Step 2 of booking: pick a bloc on the wall, confirm it, then pick one of the wall's terms.
function BlocStep(props: {
  venue: Venue
  wall: Wall
  collapsed?: boolean
  /** Coming back to this step: the bloc stays confirmed and the term picked. */
  initial?: { spotId: string; termId: string }
  onConfirm?: () => void
  onContinue: (bloc: { name: string; spotId: string; term: Term }) => void
  onSave: () => void
}) {
  const init = props.initial
  const spots = createMemo(() => spotsOf(props.wall, `${props.venue.id}/${props.wall.id}`))
  const terms = () => termsOf(props.wall)
  const [spotId, setSpotId] = createSignal<string | null>(init?.spotId ?? null)
  const [confirmed, setConfirmed] = createSignal(Boolean(init))
  const [termId, setTermId] = createSignal<string | null>(init?.termId ?? null)
  const spot = () => spots().find((s) => s.id === spotId())
  const ready = () => confirmed() && termId() !== null
  let spotFold!: HTMLDivElement
  let termFold!: HTMLDivElement

  // While the venue card is open for a change, both sections fold to their headers,
  // then the one that was open reopens.
  let wasCollapsed = Boolean(props.collapsed)
  createEffect(
    () => Boolean(props.collapsed),
    (collapsed) => {
      if (collapsed === wasCollapsed) {
        if (collapsed) spotFold.style.height = "0px"
        return
      }
      wasCollapsed = collapsed
      if (collapsed) {
        closeFold(spotFold)
        closeFold(termFold)
      } else {
        openFold(confirmed() ? termFold : spotFold)
      }
    },
  )

  const appear = (el: HTMLElement) => animate(el, { opacity: [0, 1], y: [6, 0] }, easeOut(200))

  // The bloc section folds into its header, then the term section opens and its cards stagger in.
  const confirm = async () => {
    props.onConfirm?.()
    await closeFold(spotFold)
    setConfirmed(true)
    const cards = [...termFold.querySelectorAll<HTMLElement>(".term-card")]
    const note = termFold.querySelector<HTMLElement>(".term-note")!
    for (const el of [...cards, note]) el.style.opacity = "0"
    await openFold(termFold)
    await animate(cards, { opacity: [0, 1], y: [12, 0] }, { ...easeOut(250), delay: stagger(0.06) })
    animate(note, { opacity: [0, 1] }, easeOut(200))
  }

  const changeSpot = async () => {
    setConfirmed(false)
    await closeFold(termFold)
    await openFold(spotFold)
  }

  return (
    <>
      <section class="step-card bloc-section" aria-labelledby="spot-title">
        <div class="step-head">
          <span class="step-num">2</span>
          <span class="venue-bar-text">
            <h2 id="spot-title" class="step-title">
              Select a bloc
            </h2>
            <Show when={confirmed() && spot()}>
              {(s) => (
                <span ref={appear} class="hint">
                  Bloc {spotName(s())}
                </span>
              )}
            </Show>
          </span>
          <Show when={confirmed()}>
            <Button class="icon-button" aria-label="Change bloc" onClick={changeSpot}>
              <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" />
              </svg>
            </Button>
          </Show>
        </div>
        <div
          ref={(el) => {
            spotFold = el
            if (init) el.style.height = "0px"
          }}
          class="step-fold"
          inert={confirmed() || props.collapsed}
        >
          <div class="step-body">
            <SpotGrid
              wall={props.wall}
              spots={spots()}
              labelledBy="spot-title"
              value={spotId()}
              onChange={setSpotId}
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

      <section class="step-card bloc-section" aria-labelledby="term-title">
        <div class="step-head">
          <span class="step-num">3</span>
          <span class="venue-bar-text">
            <h2 id="term-title" class="step-title">
              Select a term
            </h2>
            <Show when={!confirmed()}>
              <span class="hint">Pick a bloc first</span>
            </Show>
          </span>
        </div>
        <div
          ref={(el) => {
            termFold = el
            if (!init) el.style.height = "0px"
          }}
          class="step-fold"
          inert={!confirmed() || props.collapsed}
        >
          <div class="step-body">
            <TermCards venue={props.venue} terms={terms()} labelledBy="term-title" value={termId()} onChange={setTermId} />
          </div>
        </div>
      </section>

      <Button
          class="continue bloc-section"
          disabled={!ready()}
          focusableWhenDisabled
          onClick={() =>
            props.onContinue({ name: spotName(spot()!), spotId: spotId()!, term: terms().find((t) => t.id === termId())! })
          }
        >
          Continue
        </Button>
      <SaveButton class="bloc-section" onClick={props.onSave} />
      <p class="hint center bloc-section">Your bloc is held for 10 minutes once selected</p>
    </>
  )
}

export { BlocStep }
