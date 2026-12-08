import { Portal } from "@solidjs/web"
import { animate, stagger } from "motion"
import { createMemo, createSignal, flush, For, onCleanup, Show, untrack } from "solid-js"
import { AccountSheet } from "./account-sheet"
import { BlocStep, type Term } from "./bloc-step"
import { BusinessStep, type Business } from "./business-step"
import { Confirmation } from "./confirmation"
import { easeOut } from "./motion-prefs"
import { LandingInfo } from "./landing"
import { ReviewStep } from "./review-step"
import { VenuePicker } from "./venue-picker"
import { findVenue } from "./venues"

type Stage = "venue" | "bloc" | "business" | "review" | "booked"
type Picked = { venueId: string; wallId: string }

const STEPS = [
  { n: 1, label: "Venue" },
  { n: 2, label: "Bloc" },
  { n: 3, label: "Business" },
  { n: 4, label: "Review" },
]
const STEP_OF: Partial<Record<Stage, number>> = { bloc: 2, business: 3, review: 4 }
const HOLD_MS = 10 * 60 * 1000

const clock = (ms: number) => {
  const s = Math.ceil(ms / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`
}

function qrSelection(): Picked | null {
  const params = new URLSearchParams(location.search)
  const venue = findVenue(params.get("venue"))
  const wall = venue?.walls.find((w) => w.id === params.get("wall"))
  return venue && wall ? { venueId: venue.id, wallId: wall.id } : null
}

function App() {
  const qr = qrSelection()
  const [start, setStart] = createSignal(qr)
  const [stage, setStage] = createSignal<Stage>("venue")
  const [picked, setPicked] = createSignal<Picked | null>(qr)
  const [editingVenue, setEditingVenue] = createSignal(false)
  const [bloc, setBloc] = createSignal<{ name: string; spotId: string; term: Term } | null>(null)
  // The confirmed spot is held for a while; the clock ticks every second.
  const [holdUntil, setHoldUntil] = createSignal<number | null>(null)
  const [now, setNow] = createSignal(Date.now())
  const tick = setInterval(() => setNow(Date.now()), 1000)
  onCleanup(() => clearInterval(tick))
  const holdLeft = () => Math.max(0, (holdUntil() ?? 0) - now())
  let venueControls: { unfold: () => void; find: () => void } | undefined
  // Bumped on restart so the venue card is built fresh for a new booking.
  const [run, setRun] = createSignal(1)
  const [business, setBusiness] = createSignal<Business | null>(null)
  const [paidOn, setPaidOn] = createSignal(new Date())
  const [signedIn, setSignedIn] = createSignal(false)
  // Why the account sheet is up: to pay, to save and come back later, or to leave the booking.
  const [sheet, setSheet] = createSignal<"pay" | "save" | "cancel" | "signup" | null>(null)
  let main!: HTMLElement
  let card: HTMLElement | undefined

  // A new object per pick, so the Bloc step below starts fresh for each wall.
  const booking = createMemo(() => {
    const venue = findVenue(picked()?.venueId)
    const wall = venue?.walls.find((w) => w.id === picked()?.wallId)
    return venue && wall ? { venue, wall } : null
  })
  const all = (selector: string) => [...main.querySelectorAll<HTMLElement>(selector)]
  const showsSteps = () => STEP_OF[stage()] !== undefined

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
    setBloc(null)
    setHoldUntil(null)
    if (first) {
      const leaving = all(".wordmark, .landing-section")
      await animate(leaving, { opacity: 0, y: -12 }, easeOut(200))
      swap("bloc")
    } else {
      flush()
    }
    const steps = first ? all(".cancel-x, .step") : []
    const sections = all(".bloc-section")
    for (const el of [...steps, ...sections]) el.style.opacity = "0"
    if (first) {
      await animate(steps, { opacity: [0, 1], y: [-8, 0] }, { ...easeOut(250), delay: stagger(0.06) })
    }
    await animate(sections, { opacity: [0, 1], y: [12, 0] }, { ...easeOut(250), delay: stagger(0.08) })
  }

  // Between pages: the current sections lift away one by one, the stepper moves on,
  // and the next page's sections stagger in from the top of the screen.
  const go = async (next: Stage, beforeSwap?: () => void) => {
    const from = stage()
    const leaving =
      from === "venue"
        ? [...main.children].filter((el) => el instanceof HTMLElement)
        : from === "bloc"
          ? [card!, ...all(".bloc-section")]
          : all(`.${from}-section`)
    const stepsLeave = showsSteps() && STEP_OF[next] === undefined
    if (stepsLeave) leaving.unshift(...all(".cancel-x, .step, .hold"))
    await animate(leaving, { opacity: 0, y: -12 }, { ...easeOut(200), delay: stagger(0.04) })
    beforeSwap?.()
    setStage(next)
    flush()
    main.parentElement?.scrollTo({ top: 0 })
    const entering =
      next === "venue"
        ? [...main.children].filter((el) => el instanceof HTMLElement)
        : next === "bloc"
          ? [card!, ...all(".bloc-section")]
          : all(`.${next}-section`)
    for (const el of entering) el.style.opacity = "0"
    await animate(entering, { opacity: [0, 1], y: [12, 0] }, { ...easeOut(250), delay: stagger(0.08) })
  }

  // Confirming a spot starts the hold: the page makes room, then the timer fades in.
  const startHold = async () => {
    const shown = holdUntil() !== null
    setNow(Date.now())
    setHoldUntil(Date.now() + HOLD_MS)
    if (shown) return
    flush()
    const fold = main.querySelector<HTMLElement>(".hold-fold")
    const hold = fold?.firstElementChild as HTMLElement | null
    if (!fold || !hold) return
    hold.style.opacity = "0"
    await animate(fold, { height: ["0px", `${hold.offsetHeight}px`] }, easeOut(250))
    fold.style.height = "auto"
    await animate(hold, { opacity: [0, 1] }, easeOut(200))
  }

  // Earlier steps in the stepper take you back; the venue step opens the venue card.
  const goToStep = async (n: number) => {
    if (n === 1 && editingVenue()) return
    if (stage() !== "bloc") await go(n === 3 ? "business" : "bloc")
    if (n === 1) venueControls?.unfold()
  }

  const pay = () => {
    setHoldUntil(null)
    setPaidOn(new Date())
    go("booked")
  }

  const startPay = () => (signedIn() ? pay() : setSheet("pay"))

  // Signed in: the sheet drops away, then payment carries on if that's why it opened.
  const signedInFromSheet = async () => {
    const reason = sheet()
    setSignedIn(true)
    setSheet(null)
    if (reason === "pay") pay()
    if (reason === "cancel" || reason === "save") restart()
  }

  const discard = () => {
    setSheet(null)
    restart()
  }

  // Back to the start for another booking, optionally as if a venue's QR code was scanned.
  const goHome = (from: Picked | null) =>
    go("venue", () => {
      setStart(from)
      setPicked(from)
      setBloc(null)
      setBusiness(null)
      setHoldUntil(null)
      setSheet(null)
      setEditingVenue(false)
      setRun((n) => n + 1)
    })
  const restart = () => goHome(null)

  // Same as pressing Cmd+Shift+Enter: fills whatever form is open.
  const autofill = () =>
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", metaKey: true, shiftKey: true }))

  return (
    <main ref={main} class="landing">
      <Portal>
        <nav class="dev-panel" aria-label="Prototype controls">
          <button onClick={restart}>Home screen</button>
          <button onClick={() => goHome(qr ?? { venueId: "rogers-centre", wallId: "1" })}>QR Home</button>
          <button onClick={autofill}>Autofill</button>
        </nav>
      </Portal>
      <Show when={stage() === "venue"}>
        <h1 class="wordmark">BLOC PARTY</h1>
      </Show>
      <Show when={showsSteps()}>
        <button class="cancel-x" aria-label="Cancel booking" onClick={() => setSheet("cancel")}>
          <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
        <ol class="steps" aria-label="Booking steps">
          <For each={STEPS}>
            {(step) => (
              <li
                class="step"
                aria-current={step.n === STEP_OF[stage()] ? "step" : undefined}
                data-later={step.n > STEP_OF[stage()]! ? "" : undefined}
              >
                <Show when={step.n < STEP_OF[stage()]!} fallback={`${step.n} ${step.label}`}>
                  <button class="step-link" onClick={() => goToStep(step.n)}>
                    {step.n} {step.label}
                  </button>
                </Show>
              </li>
            )}
          </For>
        </ol>
      </Show>
      <Show when={showsSteps() && holdUntil() !== null}>
        <div class="hold-fold">
          <p class="hold" role="timer" aria-live="off">
            <Show when={holdLeft() > 0} fallback="Hold expired">
              <span>Held for you</span>
              <strong>{clock(holdLeft())}</strong>
            </Show>
          </p>
        </div>
      </Show>
      <Show when={stage() === "venue" || stage() === "bloc" ? run() : false} keyed>
        <VenuePicker
          defaultVenueId={untrack(() => picked()?.venueId)}
          defaultWallId={untrack(() => picked()?.wallId)}
          fromQr={untrack(() => start() !== null)}
          folded={stage() === "bloc"}
          cardRef={(el) => (card = el)}
          onWallPicked={advance}
          onEditingChange={setEditingVenue}
          controls={(api) => (venueControls = api)}
        />
      </Show>
      <Show when={stage() === "venue"}>
        <LandingInfo onSignUp={() => setSheet("signup")} onFind={() => venueControls?.find()} />
      </Show>
      <Show when={stage() === "bloc" && booking()} keyed>
        {(b) => (
          <BlocStep
            venue={b.venue}
            wall={b.wall}
            collapsed={editingVenue()}
            initial={untrack(() => {
              const held = bloc()
              return held ? { spotId: held.spotId, termId: held.term.id } : undefined
            })}
            onConfirm={startHold}
            onContinue={(next) => {
              setBloc(next)
              go("business")
            }}
          />
        )}
      </Show>
      <Show when={stage() === "business" && bloc()}>
        {(b) => (
          <BusinessStep
            blocName={b().name}
            initial={untrack(business) ?? undefined}
            onContinue={(next) => {
              setBusiness(next)
              go("review")
            }}
            onSave={() => (signedIn() ? restart() : setSheet("save"))}
          />
        )}
      </Show>
      <Show when={stage() === "review" && booking() && bloc() && business() ? true : false}>
        <ReviewStep
          venue={booking()!.venue}
          bloc={bloc()!}
          business={business()!}
          onEdit={() => go("business")}
          onPay={startPay}
        />
      </Show>
      <Show when={stage() === "booked" && booking() && bloc() ? true : false}>
        <Confirmation
          venue={booking()!.venue}
          bloc={bloc()!}
          paidOn={paidOn()}
          onDone={restart}
        />
      </Show>
      <AccountSheet
        open={sheet() !== null}
        onOpenChange={(open) => !open && setSheet(null)}
        onDone={signedInFromSheet}
        onDiscard={sheet() === "cancel" ? discard : undefined}
      />
    </main>
  )
}

export { App }
