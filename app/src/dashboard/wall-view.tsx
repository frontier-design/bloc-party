import { Button } from "@ui-sdk/solid/button"
import { createSignal, For, Match, Show, Switch } from "solid-js"
import { BrickMap } from "./brick-map"
import { blocCount, findWall, STATUS_LABEL, today, totals, updateWall, type BlocStatus, type Wall } from "./data"
import { Lock } from "./fields"
import { BlocDetail, WallSettings } from "./panels"

type PanelState = { kind: "bloc"; code: string } | { kind: "settings" } | null

const LEGEND: BlocStatus[] = ["open", "review", "approved", "installed", "removal"]

export function WallView(props: { id: string }) {
  const wall = () => findWall(props.id)
  // The open panel belongs to one wall, so moving to another wall starts with none.
  const [opened, setOpened] = createSignal<{ id: string; panel: PanelState }>({ id: props.id, panel: null })
  const panel = () => (opened().id === props.id ? opened().panel : null)
  const setPanel = (next: PanelState) => setOpened({ id: props.id, panel: next })
  return (
    <Show when={wall()} fallback={<p class="page">That wall doesn't exist. <a href="#/walls">Back to Walls</a></p>}>
      {(w) => (
        <div class="wall-layout">
          <main class="wall-main">
            <a class="back-link" href="#/walls">
              ← Walls
            </a>
            <div class="wall-frame">
              <span class="hint">{[w().name, w().location].filter(Boolean).join(" · ")}</span>
              <BrickMap
                wall={w()}
                bare={w().state === "draft"}
                selected={panel()?.kind === "bloc" ? (panel() as { code: string }).code : null}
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
            <div class="wall-head">
              <h1 class="page-title">{w().name}</h1>
              <Show when={w().state === "draft"}>
                <span class="pill">Draft</span>
              </Show>
            </div>
            <div class="wall-actions">
              <Show
                when={w().state === "draft"}
                fallback={
                  <Button aria-pressed={panel()?.kind === "settings" ? "true" : "false"} onClick={() => setPanel({ kind: "settings" })}>
                    <Lock /> Wall settings
                  </Button>
                }
              >
                <Button onClick={() => setPanel({ kind: "settings" })}>Edit wall</Button>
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
              </Show>
            </div>

            <Show when={w().state === "draft"} fallback={<Stats wall={w()} />}>
              <Checks wall={w()} />
            </Show>

            <Switch>
              <Match when={panel()?.kind === "settings"}>
                <WallSettings wall={w()} onClose={() => setPanel(null)} />
              </Match>
              <Match when={panel()?.kind === "bloc" && (panel() as { code: string })}>
                {(p) => <BlocDetail wall={w()} code={p().code} onClose={() => setPanel(null)} />}
              </Match>
            </Switch>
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
      <Stat label="On the wall" value={t().installed} />
      <Stat label="Approved, awaiting install" value={t().approved} />
      <Stat label="Open" value={t().open} />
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
      <h2 class="eyebrow">Before you can publish</h2>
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

