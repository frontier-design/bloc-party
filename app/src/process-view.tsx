import type { JSX } from "@solidjs/web"
import { createSignal, For, onCleanup, Show } from "solid-js"
import { TickIcon } from "./bloc-step"

// Earlier versions of what's on screen, kept beside the phone so old ideas stay easy to look back at.
// Each sits behind a small triangle level with the element it replaced. They sit in a white box and do
// nothing outside themselves.

export type ProcessContext = {
  venue: string
  wall: string
  blocsOpen: string
  bloc: string | null
  steps: { n: number; label: string }[]
  current: number | undefined
}

/** One earlier version, titled with what changed after it. */
type Version = { title: string; view: JSX.Element }
const v = (title: string, view: JSX.Element): Version => ({ title, view })

type Item = {
  id: string
  /** What the element is, for the triangle's label. */
  name: string
  /** The current element in the phone this replaced. */
  anchor: string
  versions: (ctx: ProcessContext) => Version[]
}

const back = () => (
  <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M15 5l-7 7 7 7" />
  </svg>
)
const cross = () => (
  <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
)

function OldTick(props: { bloc: string }) {
  const [ticked, setTicked] = createSignal(false)
  return (
    <div class="bloc-summary">
      <strong>Bloc {props.bloc}</strong>
      <button
        class="tick-button"
        data-ticked={ticked() ? "" : undefined}
        aria-pressed={ticked() ? "true" : "false"}
        aria-label={`Confirm bloc ${props.bloc}`}
        onClick={() => setTicked((t) => !t)}
      >
        <TickIcon />
      </button>
    </div>
  )
}

const ITEMS: Item[] = [
  {
    id: "top-bar",
    name: "top bar",
    anchor: ".step-bar",
    versions: (ctx) => [
      v("Moved venue to page", <div class="top-bar">
        <button class="icon-button" aria-label="Back">
          {back()}
        </button>
        <span class="venue-bar-text">
          <strong>{ctx.venue}</strong>
          <span class="hint">Step 2 of 4</span>
        </span>
      </div>),
      v("X became the wordmark", <div class="top-bar">
        <button class="icon-button" aria-label="Cancel">
          {cross()}
        </button>
      </div>),
      v("Renamed Register to Save", <div class="top-bar">
        <button class="logo-button">BLOCPARTY</button>
        <button class="account-button">Register</button>
      </div>),
    ],
  },
  {
    id: "steps",
    name: "step tabs",
    anchor: ".steps",
    versions: (ctx) => [
      v("Greyed out later steps", <ol class="steps">
        <For each={ctx.steps}>
          {(step) => (
            <li class="step" aria-current={step.n === ctx.current ? "step" : undefined}>
              {step.n} {step.label}
            </li>
          )}
        </For>
      </ol>),
    ],
  },
  {
    id: "wall",
    name: "wall confirm",
    anchor: ".qr-walls",
    versions: (ctx) => [
      v("Added the other walls", <div class="stack gap-12">
        <div class="wall-cards">
          <span class="wall-card process-checked">
            <span class="placeholder-img iso" aria-hidden="true">
              <span>Isometric</span>
            </span>
            <span class="wall-card-name">{ctx.wall}</span>
            <span class="hint">{ctx.blocsOpen}</span>
          </span>
        </div>
        <button class="continue">Confirm</button>
      </div>),
    ],
  },
  {
    id: "tick",
    name: "bloc tick",
    anchor: ".bloc-summary",
    versions: (ctx) => [v("Continue replaced the tick", <OldTick bloc={ctx.bloc ?? "a4"} />)],
  },
  {
    id: "form",
    name: "details form",
    anchor: ".details-next",
    versions: () => [
      v("Added a Next button", <div class="stack gap-6">
        <span>What kind of business?</span>
        <button class="select-trigger">
          Select a category
          <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
      </div>),
    ],
  },
  {
    id: "save",
    name: "save link",
    anchor: ".save-link",
    versions: () => [
      v("Renamed to Sign up to save, on every step", <p class="center">
        <button class="link-button">Save and continue later</button>
      </p>),
      v("Renamed to Register to Save", <button class="continue">Sign up to save</button>),
      v("Button became a link", <button class="continue">Register to Save</button>),
    ],
  },
  {
    id: "discard",
    name: "sign-in sheet",
    anchor: ".sheet p.center",
    versions: () => [v("Removed Discard", <button class="continue">Discard</button>)],
  },
]

type Pin = { item: Item; x: number; y: number }

// Where each anchor sits now, checked every frame so it follows scrolling and animations.
function usePins(phone: () => HTMLElement | null) {
  const [pins, setPins] = createSignal<Pin[]>([])
  let frame = 0
  let last = ""
  const measure = () => {
    frame = requestAnimationFrame(measure)
    const box = phone()?.getBoundingClientRect()
    if (!box) return
    const found: Pin[] = []
    for (const item of ITEMS) {
      const el = [...document.querySelectorAll<HTMLElement>(`.phone ${item.anchor}`)].find(
        (e) => !e.closest("[inert]") && e.getClientRects().length > 0,
      )
      if (!el) continue
      const r = el.getBoundingClientRect()
      const y = r.top + r.height / 2
      if (y < box.top + 40 || y > box.bottom - 40) continue
      // Folded away or covered by something else: nothing to point at.
      if (!el.contains(document.elementFromPoint(r.left + r.width / 2, y))) continue
      found.push({ item, x: box.right, y: Math.round(y) })
    }
    const key = found.map((s) => `${s.item.id}:${s.y}`).join() + box.right
    if (key !== last) {
      last = key
      setPins(found)
    }
  }
  frame = requestAnimationFrame(measure)
  onCleanup(() => cancelAnimationFrame(frame))
  return pins
}

export function ProcessView(props: { ctx: ProcessContext }) {
  const pins = usePins(() => document.querySelector<HTMLElement>(".phone"))
  // One open at a time: opening another closes the last.
  const [open, setOpen] = createSignal<string | null>(null)

  return (
    <div class="process" aria-label="Earlier versions">
      <For each={pins()} keyed={(s) => s.item.id}>
        {(pin) => {
          const id = pin().item.id
          const shown = () => open() === id
          return (
            <div
              class="process-item"
              data-up={pin().y > innerHeight / 2 ? "" : undefined}
              style={{ left: `${pin().x + 14}px`, top: `${pin().y}px` }}
            >
              <button
                class="process-marker"
                aria-expanded={shown() ? "true" : "false"}
                aria-label={shown() ? `Close earlier ${pin().item.name}` : `Earlier ${pin().item.name}`}
                onClick={() => setOpen(shown() ? null : id)}
              >
                <Show when={shown()} fallback={<span class="process-triangle" aria-hidden="true" />}>
                  <svg viewBox="0 0 10 10" aria-hidden="true">
                    <path d="M2 2l6 6M8 2 2 8" />
                  </svg>
                </Show>
              </button>
              <Show when={shown()}>
                <div class="process-versions">
                  <For each={pin().item.versions(props.ctx)}>
                    {(version) => (
                      <div class="process-version">
                        <span class="process-title">{version.title}</span>
                        {version.view}
                      </div>
                    )}
                  </For>
                </div>
              </Show>
            </div>
          )
        }}
      </For>
    </div>
  )
}
