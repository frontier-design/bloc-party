import { For, Show } from "solid-js"
import { totals, walls } from "./data"
import { WallPreview } from "./wall-preview"

export function WallsList(props: { empty?: boolean }) {
  const list = () => (props.empty ? [] : walls())
  return (
    <main class="page">
      <h1 class="page-title">Walls</h1>
      <Show
        when={list().length}
        fallback={
          <div class="empty-state">
            <p class="strong">No walls yet</p>
          </div>
        }
      >
        <ul class="wall-cards">
          <For each={list()}>
            {(w) => {
              const t = () => totals(w)
              const live = () => w.state === "live"
              return (
                <li class="wall-card">
                  <span class="wall-card-head">
                    <a class="strong" href={`#/walls/${w.id}`}>
                      {w.name}
                    </a>
                    <span class="pill">{live() ? "Live" : "Draft"}</span>
                  </span>
                  <span class="hint">{w.location}</span>
                  <WallPreview wall={w} />
                  <dl class="wall-card-figures">
                    <div>
                      <dt class="hint">On the wall</dt>
                      <dd>{live() ? t()["on-wall"] : "–"}</dd>
                    </div>
                    <div>
                      <dt class="hint">Open</dt>
                      <dd>{live() ? t().open : "–"}</dd>
                    </div>
                    <div>
                      <dt class="hint">Awaiting approval</dt>
                      <dd>{live() ? t().awaiting : "–"}</dd>
                    </div>
                  </dl>
                </li>
              )
            }}
          </For>
        </ul>
      </Show>
    </main>
  )
}
