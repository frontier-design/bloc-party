import { Button } from "@ui-sdk/solid/button"
import { createSignal, For, Match, Show, Switch } from "solid-js"
import { BrickMap } from "./brick-map"
import { AFFILIATIONS, blocCount, COLOURS, PATTERNS, setWalls, slug, today, type Wall } from "./data"
import { ChoiceField, Rows, TextField } from "./fields"
import { createWallForm, patchOf } from "./form"
import { navigate, swap } from "./motion"

const STEPS = ["Basics", "Look", "Layout", "Pricing", "Review"]

export function AddWall() {
  const [step, setStep0] = createSignal(0)
  let body: HTMLDivElement | undefined
  // Steps swap like the booking app's pages.
  const setStep = (next: number | ((s: number) => number)) => {
    const n = typeof next === "function" ? next(step()) : next
    if (n !== step()) swap(body, () => setStep0(n))
  }
  const form = createWallForm()
  const v = form.values

  const saveDraft = () => {
    const id = slug(v().name)
    const wall: Wall = {
      ...patchOf(v()),
      id,
      state: "draft",
      checks: { measurements: false, layout: false },
      edited: `You · ${today()}`,
      blocs: {},
    }
    setWalls((ws) => [...ws, wall])
    navigate(`#/walls/${id}`)
  }

  return (
    <main class="page form-page">
      <a class="back-link" href="#/walls">
        ← Walls
      </a>
      <h1 class="page-title">Add wall</h1>
      {/* Earlier steps go back; later ones wait until you reach them. */}
      <ol class="steps">
        <For each={STEPS}>
          {(label, i) => (
            <li class="step" aria-current={i() === step() ? "step" : undefined} data-later={i() > step() ? "" : undefined}>
              <Show when={i() < step()} fallback={`${i() + 1} ${label}`}>
                <button class="step-link" onClick={() => setStep(i())}>
                  {i() + 1} {label}
                </button>
              </Show>
            </li>
          )}
        </For>
      </ol>

      <div class="form-body" ref={(el: HTMLDivElement) => (body = el)}>
        <Switch>
          <Match when={step() === 0}>
            <TextField label="Name" placeholder="Concourse wall B" value={v().name} onChange={form.set("name")} />
            <TextField
              label="Where in the venue"
              placeholder="By the food court, level 100"
              value={v().location}
              onChange={form.set("location")}
            />
            <div class="field">
              <span class="field-label">Photo of the wall</span>
              <label
                class="dropzone"
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault()
                  const file = event.dataTransfer?.files[0]
                  if (file) form.set("photo")(file.name)
                }}
              >
                <input
                  class="visually-hidden"
                  type="file"
                  accept="image/*"
                  onChange={(event) => {
                    const file = event.currentTarget.files?.[0]
                    if (file) form.set("photo")(file.name)
                  }}
                />
                <Show when={v().photo} fallback={<span>Drop a photo or <u>browse</u></span>}>
                  <span class="strong">{v().photo}</span>
                  <span class="hint">Drop another to replace it</span>
                </Show>
              </label>
            </div>
          </Match>
          <Match when={step() === 1}>
            <ChoiceField colour label="Wall colour" items={Object.keys(COLOURS)} value={v().colour} onChange={form.set("colour")} />
            <ChoiceField label="Affiliation" items={AFFILIATIONS} value={v().affiliation} onChange={form.set("affiliation")} />
          </Match>
          <Match when={step() === 2}>
            <div class="field-row">
              <TextField numeric label="Brick width" suffix="cm" value={v().brickWidth} onChange={form.set("brickWidth")} />
              <TextField numeric label="Brick height" suffix="cm" value={v().brickHeight} onChange={form.set("brickHeight")} />
            </div>
            <div class="field-row">
              <TextField numeric label="Rows" value={v().rows} onChange={form.set("rows")} />
              <TextField numeric label="Bricks per row" value={v().perRow} onChange={form.set("perRow")} />
            </div>
            <ChoiceField label="Pattern" items={PATTERNS} value={v().pattern} onChange={(p) => form.set("pattern")(p as Wall["pattern"])} />
            <button class="link-button">Ask Blocparty to set up this layout</button>
            <div class="field">
              <span class="hint">Preview · {blocCount(form.preview())} Blocs</span>
              <div class="preview-frame">
                <BrickMap wall={form.preview()} bare scale={0.5} />
              </div>
            </div>
          </Match>
          <Match when={step() === 3}>
            <TextField numeric label="1 month" prefix="$" value={v().p1} onChange={form.set("p1")} />
            <TextField numeric label="3 months" prefix="$" value={v().p3} onChange={form.set("p3")} />
            <TextField numeric label="6 months" prefix="$" value={v().p6} onChange={form.set("p6")} />
          </Match>
          <Match when={step() === 4}>
            {(() => {
              const p = () => patchOf(v())
              return (
                <>
                  <ReviewSection title="Basics" onEdit={() => setStep(0)}>
                    <Rows pairs={[["Name", p().name], ["Where", p().location || "–"], ["Photo", p().photo ?? "–"]]} />
                  </ReviewSection>
                  <ReviewSection title="Look" onEdit={() => setStep(1)}>
                    <Rows pairs={[["Wall colour", `${p().colour} · ${COLOURS[p().colour]}`], ["Affiliation", p().affiliation]]} />
                  </ReviewSection>
                  <ReviewSection title="Layout" onEdit={() => setStep(2)}>
                    <Rows
                      pairs={[
                        ["Brick size", `${p().brickWidth} × ${p().brickHeight} cm`],
                        ["Rows", String(p().rows)],
                        ["Bricks per row", String(p().perRow)],
                        ["Pattern", p().pattern],
                      ]}
                    />
                  </ReviewSection>
                  <ReviewSection title="Pricing" onEdit={() => setStep(3)}>
                    <Rows pairs={[["1 month", `$${p().prices["1"]}`], ["3 months", `$${p().prices["3"]}`], ["6 months", `$${p().prices["6"]}`]]} />
                  </ReviewSection>
                  <p class="hint">Settings lock when you publish.</p>
                </>
              )
            })()}
          </Match>
        </Switch>
      </div>

      <div class="form-actions">
        <Show when={step() > 0}>
          <Button onClick={() => setStep((s) => s - 1)}>Back</Button>
        </Show>
        <Show
          when={step() === STEPS.length - 1}
          fallback={
            <Button class="strong grow" data-primary="" onClick={() => setStep((s) => s + 1)}>
              Continue
            </Button>
          }
        >
          <Button class="strong grow" data-primary="" onClick={saveDraft}>
            Save draft
          </Button>
        </Show>
      </div>
    </main>
  )
}

function ReviewSection(props: { title: string; onEdit: () => void; children: any }) {
  return (
    <section class="review-section">
      <div class="section-head">
        <h2 class="strong">{props.title}</h2>
        <button class="link-button" onClick={props.onEdit}>
          Edit
        </button>
      </div>
      {props.children}
    </section>
  )
}
