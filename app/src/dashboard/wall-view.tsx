import { Button } from "@ui-sdk/solid/button"
import { createEffect, createSignal, For, Show } from "solid-js"
import { BrickMap } from "./brick-map"
import { blocCount, findWall, STATUS_LABEL, today, totals, updateWall, type BlocStatus, type Wall } from "./data"
import { BlocDetail, WallSettings } from "./panels"

type PanelState = { kind: "bloc"; code: string } | null

const LEGEND: BlocStatus[] = ["open", "review", "approved", "installed", "removal"]

export function WallView(props: { id: string; code?: string }) {
  const wall = () => findWall(props.id)
  // The open panel belongs to one wall, so moving to another wall starts with none.
  const [opened, setOpened] = createSignal<{ id: string; panel: PanelState }>({ id: props.id, panel: null })
  const panel = () => (opened().id === props.id ? opened().panel : null)
  const setPanel = (next: PanelState) => setOpened({ id: props.id, panel: next })
  // A link to one Bloc (from Home) opens it.
  createEffect(
    () => props.code,
    (code) => {
      if (code) setPanel({ kind: "bloc", code })
    },
  )
  return (
    <Show when={wall()} fallback={<p class="page">That wall doesn't exist. <a href="#/walls">Back to Walls</a></p>}>
      {(w) => (
        <div class="wall-layout">
          <main class="wall-main">
            <a class="back-link" href="#/walls">
              ← Walls
            </a>
            <Show when={w().state !== "draft"}>
              <Stats wall={w()} />
            </Show>
            <div class="wall-frame">
              <div class="wall-head">
                <h1 class="wall-frame-title">{w().name}</h1>
                <Show when={w().state === "draft"}>
                  <span class="pill">Draft</span>
                </Show>
              </div>
              <BrickMap
                wall={w()}
                bare={w().state === "draft"}
                selected={panel()?.code ?? null}
                onSelect={(code) => setPanel({ kind: "bloc", code })}
              />
            </div>
            <Show
              when={w().state === "draft"}
              fallback={
                <ul class="legend">
                  <For each={LEGEND}>
                    {(status) => (
                      <li>
                        <span class="swatch-brick" data-status={status} aria-hidden="true" />
                        {STATUS_LABEL[status]}
                      </li>
                    )}
                  </For>
                </ul>
              }
            >
              <p class="hint">All {blocCount(w())} Blocs open once published</p>
            </Show>
          </main>

          {/* Everything about the wall sits beside it; settings and Bloc detail open underneath. */}
          <aside class="wall-side">
            <Show when={w().state === "draft"}>
              <div class="wall-actions">
                <Button
                  class="strong"
                  data-primary=""
                  disabled={!(w().checks.measurements && w().checks.layout)}
                  onClick={() => {
                    updateWall(w().id, { state: "live", edited: `You · ${today()}` })
                    setPanel(null)
                  }}
                >
                  Publish
                </Button>
              </div>
            </Show>

            <Show when={w().state === "draft"}>
              <Checks wall={w()} />
            </Show>

            {/* A clicked Bloc takes the settings' place until it's closed. Keyed on the wall so its
                settings start fresh. */}
            <Show
              when={panel()}
              keyed
              fallback={<For each={[w().id]}>{() => <WallSettings wall={w()} />}</For>}
            >
              {(p) => (
                <BlocDetail
                  wall={w()}
                  code={p.code}
                  onClose={() => setPanel(null)}
                />
              )}
            </Show>
          </aside>
        </div>
      )}
    </Show>
  )
}

function Stats(props: { wall: Wall }) {
  const t = () => totals(props.wall)
  return (
    <div class="stats">
      <Stat label="Approved" value={t().approved} />
      <Stat label="Awaiting" value={t().review} />
      <Stat label="Installed" value={t().installed} />
    </div>
  )
}

function Stat(props: { label: string; value: number }) {
  return (
    <div class="stat">
      <span class="hint">{props.label}</span>
      <span class="stat-value">{props.value}</span>
    </div>
  )
}

function Checks(props: { wall: Wall }) {
  const items = () => [
    ["Measurements verified", props.wall.checks.measurements],
    ["Layout verified", props.wall.checks.layout],
  ] as const
  return (
    <section class="checks">
      <ul class="progress">
        <For each={items()}>
          {([label, done]) => (
            <li data-state={done ? "done" : undefined}>
              <span class="progress-box" />
              <span class="check-label">{label}</span>
              <span class="hint">{done ? "Done" : "Pending"}</span>
            </li>
          )}
        </For>
      </ul>
    </section>
  )
}

