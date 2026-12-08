import { Button } from "@ui-sdk/solid/button"
import { Popover, PopoverArrow, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger } from "@ui-sdk/solid/popover"
import { Radio, RadioGroup } from "@ui-sdk/solid/radio"
import { animate, stagger } from "motion"
import { createEffect, createMemo, createSignal, For, Show } from "solid-js"
import { closeFold, openFold } from "./folds"
import { easeOut } from "./motion-prefs"
import { SaveButton } from "./save-button"
import {
  BIG_AD,
  fileOf,
  rankOf,
  spotName,
  spotsOf,
  WALL_COLS,
  WALL_ROWS,
  type Holder,
  type Spot,
  type Venue,
  type Wall,
} from "./venues"

export type Term = { id: string; label: string; months: number; price: number; best?: boolean }

export const TERMS: Term[] = [
  { id: "1m", label: "1 month", months: 1, price: 150 },
  { id: "3m", label: "3 months", months: 3, price: 420 },
  { id: "6m", label: "6 months", months: 6, price: 780, best: true },
]

const range = (n: number) => Array.from({ length: n }, (_, i) => i + 1)

// Installs happen on the 1st of each month, so every term starts on the next one.
const now = new Date()
export const installDate = new Date(now.getFullYear(), now.getMonth() + 1, 1)
export const termEnd = (months: number) =>
  new Date(installDate.getFullYear(), installDate.getMonth() + months, 0)
export const shortDate = (date: Date) => date.toLocaleDateString(undefined, { month: "short", day: "numeric" })
export const longDate = (date: Date) =>
  date.toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" })

// The wall as a grid of spots around the big ad; the chosen spot says "You".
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
            "grid-row": `${BIG_AD.row} / span ${BIG_AD.rows}`,
            "grid-column": `${BIG_AD.col + 1} / span ${BIG_AD.cols}`,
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

const monthsSince = (date: Date) => {
  const now = new Date()
  return (now.getFullYear() - date.getFullYear()) * 12 + now.getMonth() - date.getMonth()
}

// A taken spot isn't selectable; tapping it shows who holds it and for how long.
function TakenSpot(props: { spot: Spot; holder: Holder }) {
  const months = () => monthsSince(props.holder.since)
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
      {/* On the edge columns the card lines up with the spot's outer edge so it stays inside the phone. */}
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
          Since {props.holder.since.toLocaleDateString(undefined, { month: "long", year: "numeric" })} ·{" "}
          {months()} {months() === 1 ? "month" : "months"}
        </PopoverDescription>
      </PopoverContent>
    </Popover>
  )
}

// The three terms as cards, then when the term starts.
export function TermCards(props: { labelledBy: string; value: string | null; onChange: (id: string) => void }) {
  return (
    <>
      <RadioGroup
        class="term-cards"
        aria-labelledby={props.labelledBy}
        value={props.value}
        onValueChange={(next) => next && props.onChange(next)}
      >
        <For each={TERMS}>
          {(term) => (
            <label class="term-card">
              <Show when={term.best}>
                <span class="term-badge">Best value</span>
              </Show>
              <span class="term-text">
                <strong>{term.label}</strong>
                <strong class="term-price">${term.price}</strong>
                <span class="hint">
                  {shortDate(installDate)} – {shortDate(termEnd(term.months))}
                </span>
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
      <p class="term-note">Installs happen monthly. Your term starts {longDate(installDate)}.</p>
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

// Step 2 of booking: pick a spot on the wall, confirm it, then pick a term.
function BlocStep(props: {
  venue: Venue
  wall: Wall
  collapsed?: boolean
  /** Coming back to this step: the spot stays confirmed and the term picked. */
  initial?: { spotId: string; termId: string }
  onConfirm?: () => void
  onContinue: (bloc: { name: string; spotId: string; term: Term }) => void
  onSave: () => void
}) {
  const init = props.initial
  const spots = createMemo(() => spotsOf(props.wall, `${props.venue.id}/${props.wall.id}`))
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

  // The spot section folds into its header, then the term section opens and its cards stagger in.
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
              Select a spot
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
            <Button class="icon-button" aria-label="Change spot" onClick={changeSpot}>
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
              <span class="hint">Pick a spot first</span>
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
            <TermCards labelledBy="term-title" value={termId()} onChange={setTermId} />
          </div>
        </div>
      </section>

      <Button
          class="continue bloc-section"
          disabled={!ready()}
          focusableWhenDisabled
          onClick={() =>
            props.onContinue({ name: spotName(spot()!), spotId: spotId()!, term: TERMS.find((t) => t.id === termId())! })
          }
        >
          Continue
        </Button>
      <SaveButton class="bloc-section" onClick={props.onSave} />
      <p class="hint center bloc-section">Your spot is held for 10 minutes once selected</p>
    </>
  )
}

export { BlocStep }
