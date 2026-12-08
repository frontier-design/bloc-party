import { Button } from "@ui-sdk/solid/button"
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxGroupLabel,
  ComboboxInput,
  ComboboxItem,
  ComboboxItemText,
  ComboboxLabel,
  ComboboxList,
  createComboboxController,
} from "@ui-sdk/solid/combobox"
import { Radio, RadioGroup, RadioIndicator } from "@ui-sdk/solid/radio"
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/solid/segmented-control"
import { animate, stagger } from "motion"
import { createEffect, createSignal, createUniqueId, flush, For, onCleanup, Show } from "solid-js"
import { easeOut, pause, reducedMotion } from "./motion-prefs"
import { findVenue, spotsOpen, venues, type Venue } from "./venues"

type View = "walls" | "map"

type VenuePickerProps = {
  defaultVenueId?: string
  defaultWallId?: string
  fromQr?: boolean
  /** Shown as the booking's "1 Venue" row instead of the search. */
  folded?: boolean
  cardRef?: (el: HTMLDivElement) => void
  /** Called once a wall is picked and the card has folded. */
  onWallPicked?: (venueId: string, wallId: string) => void
  /** True while Change has the card unfolded inside the booking. */
  onEditingChange?: (editing: boolean) => void
  /** Hands over a way to open the folded card, as Change does. */
  controls?: (api: { unfold: () => void; find: () => void }) => void
  /** A booking saved for later: the card shows its venue and wall like a QR scan, and Continue picks it back up. */
  saved?: { label: string; onContinue: () => void }
}

const NEARBY_KM = 50

const byDistance = (a: Venue, b: Venue) => a.distanceKm - b.distanceKm
const nearby = venues.filter((venue) => venue.distanceKm <= NEARBY_KM).sort(byDistance)
const elsewhere = venues.filter((venue) => venue.distanceKm > NEARBY_KM).sort(byDistance)

const venueName = (id: string) => findVenue(id)?.name ?? id
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`
const areasOf = (venue: Venue) => [...new Set(venue.walls.map((wall) => wall.area))]

const LIST_SHUT = "inset(0px -24px 100% -24px)"
const LIST_OPEN = "inset(0px -24px -24px -24px)"

function SearchIcon() {
  return (
    <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  )
}

function VenueOption(props: { venue: Venue }) {
  const details = createUniqueId()
  return (
    <ComboboxItem
      value={props.venue.id}
      label={props.venue.name}
      keywords={[props.venue.city]}
      class="venue-option"
      data-venue={props.venue.id}
      aria-describedby={details}
    >
      <span class="placeholder-img thumb" aria-hidden="true" />
      <span class="stack">
        <ComboboxItemText class="venue-option-name" />
        {/* Hidden from the option's name so it's chosen by venue name; still read as its description. */}
        <span id={details} class="hint" aria-hidden="true">
          {props.venue.city} · {plural(props.venue.walls.length, "wall")} ·{" "}
          {plural(spotsOpen(props.venue), "spot")} open
        </span>
      </span>
    </ComboboxItem>
  )
}

function VenuePicker(props: VenuePickerProps) {
  const search = createComboboxController<string>()
  const [venueId, setVenueId] = createSignal<string | null>(props.defaultVenueId ?? null)
  const [wallId, setWallId] = createSignal<string | null>(props.defaultWallId ?? null)
  const [fromQr, setFromQr] = createSignal(props.fromQr ?? false)
  const [open, setOpen] = createSignal(false)
  const [view, setView] = createSignal<View>("walls")
  const [area, setArea] = createSignal<string | null>(null)
  const [bar, setBar] = createSignal<HTMLDivElement>()
  let card!: HTMLDivElement
  let body!: HTMLDivElement
  let list: HTMLDivElement | undefined

  const venue = () => findVenue(venueId())
  const wall = () => venue()?.walls.find((w) => w.id === wallId())
  const shownWalls = () => venue()?.walls.filter((w) => !area() || w.area === area()) ?? []
  const wallsIn = (name: string) => venue()?.walls.filter((w) => w.area === name) ?? []

  const chooseVenue = (id: string | null) => {
    if (id) fly(id)
    setVenueId(id)
    setWallId(null)
    setFromQr(false)
    setView("walls")
    setArea(null)
  }

  // Arriving from a venue's QR code, venue and wall are already chosen: Find your bloc
  // opens the card on that wall to confirm it, or Change goes back to searching.
  const [qrReview, setQrReview] = createSignal(false)
  let findButton: HTMLElement | undefined
  const findBloc = async () => {
    if (findButton) await animate(findButton, { opacity: 0 }, easeOut(120))
    setQrReview(true)
    lift(true)
  }

  const change = () => {
    setFromQr(false)
    setQrReview(false)
    search.focus()
    search.setQuery("")
    search.setOpen(true)
  }

  // Find your Bloc elsewhere on the page: open the QR wall, or start the search.
  const find = () => {
    card.scrollIntoView({ block: "nearest", behavior: reducedMotion.matches ? "auto" : "smooth" })
    if (fromQr() && wall()) {
      if (!qrReview()) void findBloc()
    } else if (!venue()) {
      change()
    }
  }

  // In the booking, Change unfolds the card in place; it folds again once a wall is picked,
  // or on Escape / a press outside, which puts back the venue and wall it had.
  const [editing, setEditing] = createSignal(false)
  const folded = () => Boolean(props.folded) && !editing()
  let committed = { venueId: venueId(), wallId: wallId() }
  let folding = false

  const expanded = () => Boolean(venue() && (!fromQr() || qrReview()) && !folded())

  // Picking a wall folds the card: the section fades, the body closes, then the bar's contents go.
  const fold = async () => {
    lift(false)
    await animate(body.firstElementChild as HTMLElement, { opacity: 0 }, easeOut(120))
    await animate(body, { height: [`${body.offsetHeight}px`, "0px"] }, easeOut(250))
    const bits = [...(bar()?.children ?? [])] as HTMLElement[]
    await animate(bits, { opacity: 0 }, easeOut(120))
  }

  const pickWall = async (id: string | null) => {
    setWallId(id)
    const v = venueId()
    if (!id || !v || !props.onWallPicked || folding) return
    folding = true
    await pause(150)
    await fold()
    committed = { venueId: v, wallId: id }
    const wasEditing = editing()
    setEditing(false)
    folding = false
    props.onWallPicked(v, id)
    if (wasEditing) props.onEditingChange?.(false)
  }

  const unfold = () => {
    setEditing(true)
    props.onEditingChange?.(true)
    setWallId(null)
    flush()
    change()
  }
  props.controls?.({ unfold, find })

  const dismiss = async () => {
    if (!editing() || folding) return
    folding = true
    props.onEditingChange?.(false)
    await fold()
    setVenueId(committed.venueId)
    setWallId(committed.wallId)
    setEditing(false)
    folding = false
  }

  // The folded row's contents fade in once the page has swapped around it.
  let wasFolded = folded()
  createEffect(
    folded,
    (folded) => {
      if (folded && !wasFolded) {
        animate([...(bar()?.children ?? [])] as HTMLElement[], { opacity: [0, 1] }, easeOut(200))
      }
      wasFolded = folded
    },
  )

  // The picked venue's name flies from the list up into the search field; its details fade out.
  let flight: PromiseLike<unknown> | undefined
  let picking = false
  let trayBottom: number | undefined

  // Size the body so the card ends where the list did. Runs after the bar has re-rendered,
  // and the card scales from its centre, so its bottom moves (1 + scale) / 2 per pixel of height.
  const fillTray = () => {
    if (trayBottom === undefined) return
    const scale = card.getBoundingClientRect().width / card.offsetWidth
    const overshoot = card.getBoundingClientRect().bottom - trayBottom
    body.style.height = `${body.offsetHeight - (overshoot * 2) / (1 + scale)}px`
    trayBottom = undefined
  }
  const fly = (id: string) => {
    const option = document.querySelector<HTMLElement>(`.venue-option[data-venue="${id}"]`)
    const name = option?.querySelector<HTMLElement>(".venue-option-name")
    const details = option?.querySelector<HTMLElement>(".hint")
    const input = card.querySelector<HTMLInputElement>(".venue-input")
    if (!name || !input || reducedMotion.matches) return
    if (details) animate(details, { opacity: 0 }, easeOut(100))

    const from = name.getBoundingClientRect()
    const to = input.getBoundingClientRect()
    const scale = card.getBoundingClientRect().width / card.offsetWidth
    const ghost = document.createElement("span")
    ghost.className = "venue-ghost"
    ghost.textContent = name.textContent
    Object.assign(ghost.style, {
      left: `${from.left}px`,
      top: `${from.top}px`,
      font: getComputedStyle(input).font,
    })
    document.body.append(ghost)
    name.style.visibility = "hidden"
    input.style.opacity = "0"

    // The card takes over the open list's height, so the tray looks like it never closed.
    if (list) {
      picking = true
      trayBottom = list.getBoundingClientRect().bottom
    }

    const x = to.left + parseFloat(getComputedStyle(input).paddingLeft) * scale - from.left
    const y = to.top + (to.height - ghost.offsetHeight * scale) / 2 - from.top
    flight = animate(ghost, { x, y, scale }, easeOut(300)).then(() => {
      ghost.remove()
      input.style.opacity = ""
    })
  }

  // Then the card body grows, the wall cards stagger in, and the rest of the section follows.
  let firstRun = true
  let run = 0
  const reveal = async (shown: string | null) => {
    const current = ++run
    const landed = flight
    flight = undefined
    fillTray()
    const from = `${body.offsetHeight}px`
    if (!shown) {
      animate(body, { height: [from, "0px"] }, easeOut(250))
      return
    }
    animate(body.firstElementChild as HTMLElement, { opacity: 1 }, { duration: 0 })
    const cards = [...body.querySelectorAll<HTMLElement>(".wall-card")]
    const rest = [...body.querySelectorAll<HTMLElement>(".venue-card-inner > *")].filter(
      (el) => !el.classList.contains("wall-cards"),
    )
    for (const el of [...cards, ...rest]) el.style.opacity = "0"

    await landed
    if (current !== run) return
    const content = (body.firstElementChild as HTMLElement).offsetHeight
    await animate(body, { height: [from, `${content}px`] }, easeOut(250))
    if (current !== run) return
    body.style.height = "auto"
    await animate(
      cards,
      { opacity: [0, 1], y: [12, 0] },
      { ...easeOut(250), delay: stagger(0.06, { startDelay: 0.1 }) },
    )
    if (current !== run) return
    animate(rest, { opacity: [0, 1] }, easeOut(200))
  }
  createEffect(
    () => (expanded() ? venueId() : null),
    (shown) => {
      if (firstRun) {
        firstRun = false
        body.style.height = shown ? "auto" : "0px"
        return
      }
      void reveal(shown)
    },
  )

  // The card stays lifted while it's in use: anything inside it raises it, and only Escape,
  // a press outside it, or tabbing out of it lowers it.
  let raised = false
  const lift = (next: boolean) => {
    // Only the home page lifts the card; inside the booking it stays flat.
    if (next && props.folded) return
    if (next === raised) return
    raised = next
    animate(
      card,
      next
        ? { scale: 1.05, boxShadow: "0 6px 20px rgba(0, 0, 0, 0.15)" }
        : { scale: 1, boxShadow: "0 0px 0px rgba(0, 0, 0, 0)" },
      easeOut(150),
    )
  }
  const inPicker = (target: EventTarget | null) =>
    target instanceof Node && (card.contains(target) || Boolean(list?.contains(target)))
  const leave = () => {
    lift(false)
    void dismiss()
  }
  const pressed = (event: PointerEvent) => (inPicker(event.target) ? lift(true) : leave())
  const keyed = (event: KeyboardEvent) => {
    if (!inPicker(event.target)) return
    if (event.key === "Escape") leave()
    else lift(true)
  }
  const focused = (event: FocusEvent) => (inPicker(event.target) ? lift(true) : leave())
  document.addEventListener("pointerdown", pressed, true)
  document.addEventListener("keydown", keyed, true)
  document.addEventListener("focusin", focused)
  onCleanup(() => {
    document.removeEventListener("pointerdown", pressed, true)
    document.removeEventListener("keydown", keyed, true)
    document.removeEventListener("focusin", focused)
  })

  // ui-sdk keeps the list mounted until animations on it finish, if they start as it closes.
  const openChange = (next: boolean) => {
    setOpen(next)
    if (next || !list) return
    if (picking) animate(list, { opacity: [1, 0] }, easeOut(100))
    else animate(list, { clipPath: [LIST_OPEN, LIST_SHUT] }, easeOut(150))
    picking = false
  }

  const listMounted = (el: HTMLDivElement) => {
    list = el
    animate(el, { clipPath: [LIST_SHUT, LIST_OPEN] }, easeOut(150))
  }

  const meta = () => {
    const v = venue()
    if (!v) return ""
    const w = wall()
    if (fromQr() && w && props.saved) return `${w.location} · ${props.saved.label}`
    if (fromQr() && w) return `${v.city} · ${w.location} · from QR code`
    return ""
  }


  return (
    <section class="venue-picker" data-has-venue={venue() ? "" : undefined}>
      <Combobox
        controller={search}
        value={venueId()}
        onValueChange={(next) => chooseVenue(next)}
        itemToLabel={venueName}
        onOpenChange={openChange}
        autoHighlight
      >
        <ComboboxLabel class="visually-hidden">Venue</ComboboxLabel>
        <div
          ref={(el) => {
            card = el
            props.cardRef?.(el)
          }}
          class="venue-card"
          data-open={open() ? "" : undefined}
          data-expanded={expanded() ? "" : undefined}
        >
          <div ref={setBar} class="venue-bar">
            <Show
              when={!folded()}
              fallback={
                <>
                  <span class="step-num">1</span>
                  <span class="venue-bar-text">
                    <span class="step-title">Venue</span>
                    <span class="hint">{venue()?.name}</span>
                  </span>
                  <Button class="icon-button" aria-label="Change venue" onClick={unfold}>
                    <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" />
                    </svg>
                  </Button>
                </>
              }
            >
              <SearchIcon />
              <div class="venue-bar-text">
                <ComboboxInput class="venue-input" placeholder="Search venues or cities" />
                <Show when={!open() && meta()}>
                  <span class="hint">{meta()}</span>
                </Show>
              </div>
              <Show when={venue() && !open()}>
                <Button class="icon-button" aria-label="Change venue" onClick={change}>
                  <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" />
                  </svg>
                </Button>
              </Show>
            </Show>
          </div>
          <div ref={body} class="venue-card-body">
            <div class="venue-card-inner">
            <Show when={fromQr() && wall()}>
              {(w) => (
                <>
                  <span id="qr-wall-label" class="section-title">
                    Pick a wall
                  </span>
                  <RadioGroup
                    class="wall-cards qr-walls"
                    aria-labelledby="qr-wall-label"
                    value={wallId()}
                    onValueChange={(next) => next && setWallId(next)}
                  >
                    <For each={venue()!.walls}>
                      {(option) => (
                        <label class="wall-card" data-sold-out={option.spotsOpen === 0 ? "" : undefined}>
                          <span class="placeholder-img iso" aria-hidden="true">
                            <span>Isometric</span>
                          </span>
                          <span class="wall-card-name">{option.location}</span>
                          <span class="hint" aria-hidden="true">
                            {option.spotsOpen === 0 ? "Sold out" : `${plural(option.spotsOpen, "spot")} open`}
                          </span>
                          <Radio
                            value={option.id}
                            class="radio visually-hidden"
                            disabled={option.spotsOpen === 0}
                            aria-label={option.location}
                          />
                        </label>
                      )}
                    </For>
                  </RadioGroup>
                  <Button class="continue" onClick={() => void pickWall(w().id)}>
                    Confirm
                  </Button>
                </>
              )}
            </Show>
            <Show when={venue() && !fromQr()}>
              <SegmentedControl
                class="segmented"
                aria-label="Browse by"
                value={view()}
                onValueChange={(next) => next && setView(next as View)}
              >
                <SegmentedControlIndicator class="segmented-indicator" />
                <SegmentedControlItem value="walls" class="segmented-item">
                  Walls
                </SegmentedControlItem>
                <SegmentedControlItem value="map" class="segmented-item">
                  Map
                </SegmentedControlItem>
              </SegmentedControl>

              <Show when={view() === "walls"}>
                <div class="section-head">
                  <span id="pick-wall-label" class="section-title">
                    Pick a wall
                  </span>
                  <Show when={area()}>
                    <Button class="text-button" onClick={() => setArea(null)}>
                      Show all walls
                    </Button>
                  </Show>
                </div>
                <Show when={area()}>
                  <p class="hint">In {area()}</p>
                </Show>
                <RadioGroup
                  class="wall-cards"
                  aria-labelledby="pick-wall-label"
                  value={wallId()}
                  onValueChange={(next) => void pickWall(next)}
                >
                  <For each={shownWalls()}>
                    {(w) => {
                      const details = createUniqueId()
                      return (
                      <label class="wall-card" data-sold-out={w.spotsOpen === 0 ? "" : undefined}>
                        <span class="placeholder-img iso" aria-hidden="true">
                          <span>Isometric</span>
                        </span>
                        <span class="wall-card-name">{w.location}</span>
                        <span id={details} class="hint" aria-hidden="true">
                          {w.spotsOpen === 0 ? "Sold out" : `${plural(w.spotsOpen, "spot")} open`}
                        </span>
                        <Radio
                          value={w.id}
                          class="radio visually-hidden"
                          disabled={w.spotsOpen === 0}
                          aria-describedby={details}
                        >
                          <RadioIndicator class="radio-indicator" />
                        </Radio>
                      </label>
                      )
                    }}
                  </For>
                </RadioGroup>
              </Show>

              <Show when={view() === "map"}>
                <span id="pick-area-label" class="section-title">
                  Pick an area on the floor plan
                </span>
                <RadioGroup
                  class="floor-plan"
                  aria-labelledby="pick-area-label"
                  value={area()}
                  onValueChange={(next) => setArea(next)}
                >
                  <span class="placeholder-img plan" aria-hidden="true" />
                  <For each={areasOf(venue()!)}>
                    {(name) => (
                      <label class="area-pin">
                        <Radio value={name} class="radio">
                          <RadioIndicator class="radio-indicator" />
                        </Radio>
                        {name}
                      </label>
                    )}
                  </For>
                </RadioGroup>
                <Show when={area()}>
                  {(name) => (
                    <>
                      <p class="hint">
                        {name()} · {plural(wallsIn(name()).length, "wall")} ·{" "}
                        {plural(
                          wallsIn(name()).reduce((sum, w) => sum + w.spotsOpen, 0),
                          "spot",
                        )}{" "}
                        open
                      </p>
                      <Button class="outline-button" onClick={() => setView("walls")}>
                        See walls in this area
                      </Button>
                    </>
                  )}
                </Show>
              </Show>
            </Show>
            </div>
          </div>
        </div>
        {/* sideOffset={0} falls back to the 4px default in ui-sdk 0.1.0-beta.23; -1 overlaps the bar's padding by a pixel instead. */}
        <ComboboxContent ref={listMounted} class="venue-list" anchor={bar()} sideOffset={-1}>
          <ComboboxEmpty class="empty">No venues match that search.</ComboboxEmpty>
          <ComboboxList>
            <ComboboxGroup>
              <ComboboxGroupLabel class="eyebrow">Near you</ComboboxGroupLabel>
              <For each={nearby}>{(v) => <VenueOption venue={v} />}</For>
            </ComboboxGroup>
            <ComboboxGroup>
              <ComboboxGroupLabel class="eyebrow">Other cities</ComboboxGroupLabel>
              <For each={elsewhere}>{(v) => <VenueOption venue={v} />}</For>
            </ComboboxGroup>
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      <Show when={fromQr() && wall() && !qrReview() && !folded()}>
        <Button
          ref={(el: HTMLElement) => (findButton = el)}
          class="find-button"
          onClick={() => (props.saved ? props.saved.onContinue() : void findBloc())}
        >
          {props.saved ? "Continue" : "Find your bloc"}
        </Button>
      </Show>
    </section>
  )
}

export { VenuePicker }
