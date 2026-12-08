import { animate, stagger } from "motion"
import { createSignal, flush, For, Show } from "solid-js"
import { BlocStep } from "./bloc-step"
import { easeOut } from "./motion-prefs"
import { VenuePicker } from "./venue-picker"
import { findVenue } from "./venues"

type Stage = "venue" | "bloc"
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
  let main!: HTMLElement
  let card: HTMLElement | undefined

  const venue = () => findVenue(picked()?.venueId)
  const wall = () => venue()?.walls.find((w) => w.id === picked()?.wallId)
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
  const advance = async (venueId: string, wallId: string) => {
    setPicked({ venueId, wallId })
    const wordmark = main.querySelector<HTMLElement>(".wordmark")
    if (wordmark) await animate(wordmark, { opacity: 0, y: -12 }, easeOut(200))
    swap("bloc")
    const steps = all(".step")
    const sections = all(".bloc-section")
    for (const el of [...steps, ...sections]) el.style.opacity = "0"
    await animate(steps, { opacity: [0, 1], y: [-8, 0] }, { ...easeOut(250), delay: stagger(0.06) })
    await animate(sections, { opacity: [0, 1], y: [12, 0] }, { ...easeOut(250), delay: stagger(0.08) })
  }

  // Change on the folded venue step: the booking leaves and the wordmark comes back.
  const retreat = async () => {
    await animate(all(".step, .bloc-section"), { opacity: 0 }, easeOut(150))
    swap("venue")
    setPicked(null)
    const wordmark = main.querySelector<HTMLElement>(".wordmark")
    if (wordmark) animate(wordmark, { opacity: [0, 1], y: [-12, 0] }, easeOut(200))
  }

  return (
    <main ref={main} class="landing">
      <Show
        when={stage() === "bloc"}
        fallback={<h1 class="wordmark">BLOC PARTY</h1>}
      >
        <ol class="steps" aria-label="Booking steps">
          <For each={STEPS}>
            {(step) => (
              <li class="step" aria-current={step.n === 2 ? "step" : undefined}>
                {step.n} {step.label}
              </li>
            )}
          </For>
        </ol>
      </Show>
      <VenuePicker
        defaultVenueId={qr?.venueId}
        defaultWallId={qr?.wallId}
        fromQr={qr !== null}
        folded={stage() === "bloc"}
        cardRef={(el) => (card = el)}
        onWallPicked={advance}
        onUnfold={retreat}
      />
      <Show when={stage() === "bloc" && venue() && wall()}>
        <BlocStep venue={venue()!} wall={wall()!} />
      </Show>
    </main>
  )
}

export { App }
