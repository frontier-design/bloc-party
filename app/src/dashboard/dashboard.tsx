import { Button } from "@ui-sdk/solid/button"
import { createSignal, For, Match, onCleanup, Show, Switch } from "solid-js"
import { AddWall } from "./add-wall"
import { findWall, queue, updateWall } from "./data"
import { Queue } from "./queue"
import { WallView } from "./wall-view"
import { WallsList } from "./walls-list"

// Hash routes, so a refresh keeps your place: #/walls, #/walls/new, #/walls/<id>.
const parse = () => location.hash.replace(/^#\/?/, "").split("/").filter(Boolean)

const TABS = ["Queue", "Walls", "Rules", "Money", "Team"]
const HREF: Record<string, string> = { Queue: "#/queue", Walls: "#/walls" }

export function Dashboard() {
  const [route, setRoute] = createSignal(parse())
  const sync = () => setRoute(parse())
  addEventListener("hashchange", sync)
  onCleanup(() => removeEventListener("hashchange", sync))
  if (!location.hash) location.hash = "#/walls"

  const wallId = () => (route()[0] === "walls" && route()[1] && route()[1] !== "new" ? route()[1] : null)
  const draft = () => {
    const id = wallId()
    const w = id ? findWall(id) : undefined
    return w?.state === "draft" ? w : undefined
  }

  return (
    <>
      <header class="top-bar">
        <a class="wordmark" href="#/walls">
          BLOCPARTY
        </a>
        <span class="venue-pill">Ford Performance Centre</span>
        <nav class="tabs" aria-label="Venue panel">
          <For each={TABS}>
            {(tab) => (
              <Button
                aria-current={tab.toLowerCase() === (route()[0] === "queue" ? "queue" : "walls") ? "page" : undefined}
                onClick={() => HREF[tab] && (location.hash = HREF[tab])}
              >
                {tab === "Queue" ? `Queue (${queue().length})` : tab}
              </Button>
            )}
          </For>
        </nav>
      </header>

      <Switch fallback={<WallsList />}>
        <Match when={route()[1] === "new"}>
          <AddWall />
        </Match>
        <Match when={route()[0] === "queue"}>
          <Queue wallId={route()[1]} code={route()[2]} />
        </Match>
        <Match when={route()[0] === "empty"}>
          <WallsList empty />
        </Match>
        <Match when={wallId()}>{(id) => <WallView id={id()} />}</Match>
      </Switch>

      <nav class="dev-panel" aria-label="Prototype controls">
        <Button onClick={() => (location.hash = "#/empty")}>Walls, empty</Button>
        <Show when={draft()}>
          {(w) => (
            <Button onClick={() => updateWall(w().id, { checks: { measurements: true, layout: true } })}>
              Finish checks
            </Button>
          )}
        </Show>
      </nav>
    </>
  )
}
