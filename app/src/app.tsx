import { animate, stagger } from "motion"
import { createMemo, createSignal, flush, For, Show } from "solid-js"
import { BlocStep } from "./bloc-step"
import { BusinessStep } from "./business-step"
import { easeOut } from "./motion-prefs"
import { VenuePicker } from "./venue-picker"
import { findVenue } from "./venues"

type Stage = "venue" | "bloc" | "business"
type Picked = { venueId: string; wallId: string }

const STEPS = [
  { n: 1, label: "Venue" },
  { n: 2, label: "Bloc" },
  { n: 3, label: "Business" },
  { n: 4, label: "Review" },
]

function qrSelection(): Picked | null {
  const params = new URLSearchParams(location.search)
  const venue = findVenue(params.get("venue"))
  const wall = venue?.walls.find((w) => w.id === params.get("wall"))
  return venue && wall ? { venueId: venue.id, wallId: wall.id } : null
}

function App() {
  const qr = qrSelection()
  const [stage, setStage] = createSignal<Stage>(qr ? "bloc" : "venue")
  const [picked, setPicked] = createSignal<Picked | null>(qr)
  const [editingVenue, setEditingVenue] = createSignal(false)
  const [blocName, setBlocName] = createSignal("")
  let main!: HTMLElement
  let card: HTMLElement | undefined

  // A new object per pick, so the Bloc step below starts fresh for each wall.
  const booking = createMemo(() => {
    const venue = findVenue(picked()?.venueId)
    const wall = venue?.walls.find((w) => w.id === picked()?.wallId)
    return venue && wall ? { venue, wall } : null
  })
  const all = (selector: string) => [...main.querySelectorAll<HTMLElement>(selector)]

  // Swap the page around the venue card, then slide the card from where it was to where it lands.
  const swap = (next: Stage) => {
    const before = card?.getBoundingClientRect().top ?? 0
    setStage(next)
    flush()
    const after = card?.getBoundingClientRect().top ?? 0
    if (card) animate(card, { y: [before - after, 0] }, easeOut(300))
  }

  // Wall picked and the card has folded: the wordmark leaves, the steps stagger in, then the sections.
  // Picking again from inside the booking only swaps the sections below.
  const advance = async (venueId: string, wallId: string) => {
    const first = stage() === "venue"
    setPicked({ venueId, wallId })
    if (first) {
      const wordmark = main.querySelector<HTMLElement>(".wordmark")
      if (wordmark) await animate(wordmark, { opacity: 0, y: -12 }, easeOut(200))
      swap("bloc")
    } else {
      flush()
    }
    const steps = first ? all(".step") : []
    const sections = all(".bloc-section")
    for (const el of [...steps, ...sections]) el.style.opacity = "0"
    if (first) {
      await animate(steps, { opacity: [0, 1], y: [-8, 0] }, { ...easeOut(250), delay: stagger(0.06) })
    }
    await animate(sections, { opacity: [0, 1], y: [12, 0] }, { ...easeOut(250), delay: stagger(0.08) })
  }

  // Bloc done: the venue card and bloc sections lift away, the stepper moves on, the business sections stagger in.
  const toBusiness = async (name: string) => {
    setBlocName(name)
    const leaving = [card, ...all(".bloc-section")].filter((el): el is HTMLElement => Boolean(el))
    await animate(leaving, { opacity: 0, y: -12 }, { ...easeOut(200), delay: stagger(0.04) })
    setStage("business")
    flush()
    main.parentElement?.scrollTo({ top: 0 })
    const sections = all(".business-section")
    for (const el of sections) el.style.opacity = "0"
    await animate(sections, { opacity: [0, 1], y: [12, 0] }, { ...easeOut(250), delay: stagger(0.08) })
  }

  const current = () => (stage() === "business" ? 3 : 2)

  return (
    <main ref={main} class="landing">
      <Show
        when={stage() !== "venue"}
        fallback={<h1 class="wordmark">BLOC PARTY</h1>}
      >
        <ol class="steps" aria-label="Booking steps">
          <For each={STEPS}>
            {(step) => (
              <li class="step" aria-current={step.n === current() ? "step" : undefined}>
                {step.n} {step.label}
              </li>
            )}
          </For>
        </ol>
      </Show>
      <Show when={stage() !== "business"}>
        <VenuePicker
          defaultVenueId={qr?.venueId}
          defaultWallId={qr?.wallId}
          fromQr={qr !== null}
          folded={stage() === "bloc"}
          cardRef={(el) => (card = el)}
          onWallPicked={advance}
          onEditingChange={setEditingVenue}
        />
      </Show>
      <Show when={stage() === "bloc" && booking()} keyed>
        {(b) => (
          <BlocStep venue={b.venue} wall={b.wall} collapsed={editingVenue()} onContinue={toBusiness} />
        )}
      </Show>
      <Show when={stage() === "business"}>
        <BusinessStep blocName={blocName()} />
      </Show>
    </main>
  )
}

export { App }
