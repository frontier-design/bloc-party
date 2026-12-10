import { Button } from "@ui-sdk/solid/button"
import { For, Show } from "solid-js"
import { totals, walls } from "./data"
import { navigate } from "./motion"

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
            <Button class="strong" data-primary="" onClick={() => navigate("#/walls/new")}>
              Add wall
            </Button>
          </div>
        }
      >
        <table class="table">
          <thead>
            <tr>
              <th>Wall</th>
              <th>Status</th>
              <th>On the wall</th>
              <th>Open</th>
              <th>Awaiting approval</th>
            </tr>
          </thead>
          <tbody>
            <For each={list()}>
              {(w) => {
                const t = () => totals(w)
                const live = () => w.state === "live"
                return (
                  <tr>
                    <td>
                      <a class="strong" href={`#/walls/${w.id}`}>
                        {w.name}
                      </a>
                    </td>
                    <td>
                      <span class="pill">{live() ? "Live" : "Draft"}</span>
                    </td>
                    <td>{live() ? t().installed : "–"}</td>
                    <td>{live() ? t().open : "–"}</td>
                    <td>{live() ? t().review : "–"}</td>
                  </tr>
                )
              }}
            </For>
          </tbody>
        </table>
        <Button class="strong add-wall" data-primary="" onClick={() => navigate("#/walls/new")}>
          Add wall
        </Button>
      </Show>
    </main>
  )
}
