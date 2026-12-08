import { Portal } from "@solidjs/web"
import { animate, stagger } from "motion"
import { createMemo, createSignal, flush, For, onCleanup, Show, untrack } from "solid-js"
import { AccountSheet } from "./account-sheet"
import { BlocStep, type Term } from "./bloc-step"
import { BusinessStep, type Business } from "./business-step"
import { DetailsStep, SpotStep } from "./logo-first"
import { Account } from "./account"
import { Confirmation, type BookedBloc } from "./confirmation"
import { easeOut } from "./motion-prefs"
import { LandingInfo } from "./landing"
import { OpenQuestions, type QuestionScreen } from "./open-questions"
import { ProcessView, type ProcessContext } from "./process-view"
import { setSignedIn, signedIn } from "./session"
import { ReviewStep } from "./review-step"
import { VenuePicker } from "./venue-picker"
import { findVenue } from "./venues"

type Stage = "venue" | "bloc" | "business" | "review" | "booked" | "account"
type Picked = { venueId: string; wallId: string }
// Primary: spot first, then details, logo and term. Alt: spot and term first, then business and logo.
type Flow = "primary" | "alt"
type Spot = { name: string; spotId: string }
type Draft = {
  flow: Flow
  spot: Spot | null
  picked: Picked
  stage: "bloc" | "business" | "review"
  bloc: { name: string; spotId: string; term: Term } | null
  business: Business | null
}

const STEPS: Record<Flow, { n: number; label: string }[]> = {
  primary: [
    { n: 1, label: "Your Bloc" },
    { n: 2, label: "Details" },
    { n: 3, label: "Review" },
  ],
  alt: [
    { n: 1, label: "Venue" },
    { n: 2, label: "Bloc" },
    { n: 3, label: "Business" },
    { n: 4, label: "Review" },
  ],
}
const STEP_OF: Record<Flow, Partial<Record<Stage, number>>> = {
  primary: { bloc: 1, business: 2, review: 3 },
  alt: { bloc: 2, business: 3, review: 4 },
}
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
  const [flow, setFlow] = createSignal<Flow>("primary")
  const stepOf = (s: Stage) => STEP_OF[flow()][s]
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
  // Primary flow only: the spot from its first step, before the term is picked.
  const [spot, setSpot] = createSignal<Spot | null>(null)
  const [paidOn, setPaidOn] = createSignal(new Date())
  // Why the account sheet is up: to pay, to save and come back later, or to leave the booking.
  const [sheet, setSheet] = createSignal<"pay" | "save" | "cancel" | "signup" | null>(null)
  // A booking saved for later, and the blocs already paid for.
  const [draft, setDraft] = createSignal<Draft | null>(null)
  const [booked, setBooked] = createSignal<BookedBloc[]>([])
  let main!: HTMLElement
  let card: HTMLElement | undefined

  // A new object per pick, so the Bloc step below starts fresh for each wall.
  const booking = createMemo(() => {
    const venue = findVenue(picked()?.venueId)
    const wall = venue?.walls.find((w) => w.id === picked()?.wallId)
    return venue && wall ? { venue, wall } : null
  })
  const all = (selector: string) => [...main.querySelectorAll<HTMLElement>(selector)]
  const showsSteps = () => stepOf(stage()) !== undefined
  // Which open questions sit beside the phone: picking a spot and holding one are told apart by the hold.
  const questionScreen = (): QuestionScreen | null => {
    const s = stage()
    if (s === "venue") return "landing"
    if (s === "bloc") return holdUntil() === null ? "spot" : "held"
    if (s === "business") return "business"
    return null
  }

  // Beside the phone: open questions, or earlier versions of what's on screen.
  const [sideView, setSideView] = createSignal<"process" | "questions">("questions")
  const processContext = (): ProcessContext => {
    const b = booking()
    const open = b?.wall.spotsOpen ?? 0
    return {
      venue: b?.venue.name ?? "Rogers Centre",
      wall: b?.wall.location ?? "North concourse",
      spotsOpen: open === 0 ? "Sold out" : `${open} ${open === 1 ? "spot" : "spots"} open`,
      spot: spot()?.name ?? bloc()?.name ?? null,
      steps: STEPS[flow()],
      current: stepOf(stage()),
    }
  }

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
    setSpot(null)
    setHoldUntil(null)
    if (first) {
      const leaving = all(".wordmark, .landing-section")
      await animate(leaving, { opacity: 0, y: -12 }, easeOut(200))
      swap("bloc")
    } else {
      flush()
    }
    const steps = first ? all(".step-bar, .step") : []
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
    const stepsLeave = showsSteps() && stepOf(next) === undefined
    if (stepsLeave) leaving.unshift(...all(".step-bar, .step, .hold"))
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
    if (flow() === "primary") return go(n === 1 ? "bloc" : "business")
    if (n === 1 && editingVenue()) return
    if (stage() !== "bloc") await go(n === 3 ? "business" : "bloc")
    if (n === 1) venueControls?.unfold()
  }

  const pay = () => {
    const b = booking()
    const held = bloc()
    setHoldUntil(null)
    setPaidOn(new Date())
    if (b && held) setBooked((list) => [{ venue: b.venue, bloc: held, paidOn: paidOn() }, ...list])
    setDraft(null)
    go("booked")
  }

  const startPay = () => (signedIn() ? pay() : setSheet("pay"))

  // Signed in: the sheet drops away, then payment carries on if that's why it opened.
  const signedInFromSheet = async () => {
    const reason = sheet()
    setSignedIn(true)
    setSheet(null)
    if (reason === "pay") pay()
    if (reason === "cancel" || reason === "save") saveForLater()
  }

  const discard = () => {
    setSheet(null)
    restart()
  }

  // Back to the start for another booking, optionally as if a venue's QR code was scanned.
  const goHome = (from: Picked | null, also?: () => void) =>
    go("venue", () => {
      also?.()
      setStart(from)
      setPicked(from)
      setBloc(null)
      setBusiness(null)
      setSpot(null)
      setHoldUntil(null)
      setSheet(null)
      setEditingVenue(false)
      setRun((n) => n + 1)
    })
  const restart = () => goHome(null)

  // Keep the booking as it stands so it can be picked up from the account page.
  const saveForLater = () => {
    const where = picked()
    const step = stage()
    if (where && (step === "bloc" || step === "business" || step === "review")) {
      setDraft({ flow: flow(), spot: spot(), picked: where, stage: step, bloc: bloc(), business: business() })
    }
    restart()
  }

  const save = () => (signedIn() ? saveForLater() : setSheet("save"))

  // A saved booking shows on the home card, unless a QR scan or a picked venue is already there.
  const homeDraft = () => (stage() === "venue" && !picked() ? draft() : null)

  const draftSummary = () => {
    const d = draft()
    const venue = findVenue(d?.picked.venueId)
    const wall = venue?.walls.find((w) => w.id === d?.picked.wallId)
    if (!d || !venue || !wall) return null
    const steps = STEPS[d.flow]
    const label = steps.find((s) => s.n === STEP_OF[d.flow][d.stage])!
    const name = d.bloc?.name ?? d.spot?.name
    return {
      title: `${name ? `Bloc ${name}` : wall.name} at ${venue.name}`,
      step: `Step ${label.n} of ${steps.length} · ${label.label}`,
      short: `${name ? `Bloc ${name} · ` : ""}Step ${label.n} of ${steps.length}`,
    }
  }

  // Back into the saved booking, at the step it was left on.
  const resume = () => {
    const d = draft()
    if (!d) return
    go(d.stage, () => {
      setStart(null)
      setPicked(d.picked)
      setFlow(d.flow)
      setSpot(d.spot)
      setBloc(d.bloc)
      setBusiness(d.business)
      setHoldUntil(null)
      setEditingVenue(false)
      setDraft(null)
      setRun((n) => n + 1)
    })
  }

  const findFromAccount = async () => {
    await restart()
    venueControls?.find()
  }

  // Same as pressing Cmd+Shift+Enter: fills whatever form is open.
  const autofill = () =>
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", metaKey: true, shiftKey: true }))

  return (
    <main ref={main} class="landing">
      <Portal>
        <nav class="dev-panel" aria-label="Prototype controls">
          <button onClick={restart}>Home screen</button>
          <button
            class="flow-toggle"
            onClick={() => {
              goHome(null, () => {
                setFlow((f) => (f === "primary" ? "alt" : "primary"))
                setDraft(null)
              })
            }}
          >
            {flow() === "primary" ? "Primary flow" : "Alt flow"}
          </button>
          <button onClick={() => goHome(qr ?? { venueId: "rogers-centre", wallId: "1" })}>QR Home</button>
          <button onClick={autofill}>Autofill</button>
        </nav>
        <Show when={sideView() === "questions"} fallback={<ProcessView ctx={processContext()} />}>
          <OpenQuestions screen={questionScreen()} />
        </Show>
        <div class="view-toggle" role="group" aria-label="Beside the phone">
          <button aria-pressed={sideView() === "process" ? "true" : "false"} onClick={() => setSideView("process")}>
            Process
          </button>
          <button aria-pressed={sideView() === "questions" ? "true" : "false"} onClick={() => setSideView("questions")}>
            Questions
          </button>
        </div>
      </Portal>
      <Show when={stage() === "venue"}>
        <header class="top-bar wordmark">
          <h1 class="wordmark-title">BLOC PARTY</h1>
          <Show when={signedIn()}>
            <button class="account-button" onClick={() => go("account")}>
              Account
            </button>
          </Show>
        </header>
      </Show>
      <Show when={showsSteps()}>
        {/* The wordmark takes you home; the booking is kept so home can pick it back up. */}
        <div class="top-bar step-bar">
          <button class="logo-button" aria-label="Bloc Party home, saves your booking" onClick={saveForLater}>
            BLOC PARTY
          </button>
          <Show when={!signedIn()}>
            <button class="account-button save-top" onClick={() => setSheet("signup")}>
              Save
            </button>
          </Show>
        </div>
        <ol class="steps" aria-label="Booking steps">
          <For each={STEPS[flow()]}>
            {(step) => (
              <li
                class="step"
                aria-current={step.n === stepOf(stage()) ? "step" : undefined}
                data-later={step.n > stepOf(stage())! ? "" : undefined}
              >
                <Show when={step.n < stepOf(stage())!} fallback={`${step.n} ${step.label}`}>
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
          defaultVenueId={untrack(() => (picked() ?? homeDraft()?.picked)?.venueId)}
          defaultWallId={untrack(() => (picked() ?? homeDraft()?.picked)?.wallId)}
          fromQr={untrack(() => start() !== null || homeDraft() !== null)}
          saved={untrack(() => {
            const summary = homeDraft() && draftSummary()
            return summary ? { label: summary.short, onContinue: resume } : undefined
          })}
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
      <Show when={stage() === "bloc" && flow() === "primary" && booking()} keyed>
        {(b) => (
          <SpotStep
            venue={b.venue}
            wall={b.wall}
            collapsed={editingVenue()}
            initial={untrack(() => {
              const s = spot()
              return s ? { spotId: s.spotId } : undefined
            })}
            onPick={(next) => {
              setSpot(next)
              startHold()
            }}
            onContinue={(next) => {
              setSpot(next)
              go("business")
            }}
            onSave={save}
          />
        )}
      </Show>
      <Show when={stage() === "business" && flow() === "primary" && spot()}>
        {(s) => (
          <DetailsStep
            blocName={s().name}
            initial={untrack(() => {
              const b = business()
              return b ? { business: b, termId: bloc()?.term.id ?? null } : undefined
            })}
            onContinue={(next) => {
              setBloc({ ...s(), term: next.term })
              setBusiness(next.business)
              go("review")
            }}
            onSave={save}
          />
        )}
      </Show>
      <Show when={stage() === "bloc" && flow() === "alt" && booking()} keyed>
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
            onSave={save}
          />
        )}
      </Show>
      <Show when={stage() === "business" && flow() === "alt" && bloc()}>
        {(b) => (
          <BusinessStep
            blocName={b().name}
            initial={untrack(business) ?? undefined}
            onContinue={(next) => {
              setBusiness(next)
              go("review")
            }}
            onSave={save}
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
          onSave={save}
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
      <Show when={stage() === "account"}>
        <Account
          draft={draftSummary()}
          booked={booked()}
          onResume={resume}
          onFind={findFromAccount}
          onClose={restart}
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
