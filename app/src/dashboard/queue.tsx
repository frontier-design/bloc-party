import { Button } from "@ui-sdk/solid/button"
import { createSignal, For, Show } from "solid-js"
import { decide, decided, queue, sameBusiness, type Waiting } from "./data"
import { Rows, Timeline } from "./fields"

const open = (item: Waiting) => (location.hash = `#/queue/${item.wall.id}/${item.code}`)

// Waiting marks, oldest first, beside the one being reviewed. #/queue/<wall>/<code> picks one.
export function Queue(props: { wallId?: string; code?: string }) {
  const [tab, setTab] = createSignal<"waiting" | "decided">("waiting")
  const current = () =>
    queue().find((q) => q.wall.id === props.wallId && q.code === props.code) ?? queue()[0]

  // After a decision, on to the next mark still waiting.
  const choose = (item: Waiting, decision: "Approved" | "Declined") => {
    const next = queue().find((q) => q !== item)
    decide(item, decision)
    location.hash = next ? `#/queue/${next.wall.id}/${next.code}` : "#/queue"
  }

  return (
    <div class="queue-layout">
      <aside class="queue-side">
        <h1 class="page-title">Queue</h1>
        <div class="queue-tabs">
          <Button aria-pressed={tab() === "waiting" ? "true" : "false"} onClick={() => setTab("waiting")}>
            Waiting ({queue().length})
          </Button>
          <Button aria-pressed={tab() === "decided" ? "true" : "false"} onClick={() => setTab("decided")}>
            Decided
          </Button>
        </div>
        <Show when={tab() === "waiting"} fallback={<DecidedList />}>
          <ul class="queue-list">
            <For each={queue()}>
              {(item) => (
                <li>
                  <button class="queue-item" aria-pressed={current() === item ? "true" : "false"} onClick={() => open(item)}>
                    <span class="placeholder-img x-box queue-thumb" aria-hidden="true" />
                    <span class="queue-item-text">
                      <strong>{item.bloc.business}</strong>
                      <span class="hint">
                        {item.code} · {item.wall.name}
                      </span>
                    </span>
                    <span class="hint">Due {item.bloc.dates?.due}</span>
                  </button>
                </li>
              )}
            </For>
          </ul>
        </Show>
      </aside>

      <Show when={current()} fallback={<p class="empty-state queue-clear">Queue clear</p>}>
        {(item) => <Review item={item()} onDecide={(d) => choose(item(), d)} />}
      </Show>
    </div>
  )
}

function Review(props: { item: Waiting; onDecide: (d: "Approved" | "Declined") => void }) {
  const b = () => props.item.bloc
  const d = () => b().dates ?? {}
  const others = () => sameBusiness(props.item.wall, props.item.code)
  // Failed checks flag, never block.
  const checks = () => [
    ["Readable at print size", "Pass"],
    ["Contrast on wall colour", "Pass"],
    ["Category open", "Pass"],
    others().length ? [`Already on this wall · ${others().join(", ")}`, "Flag"] : ["Not on this wall yet", "Pass"],
  ]
  return (
    <main class="queue-review">
      <div class="stack">
        <h2 class="panel-title">{b().business}</h2>
        <p class="hint">
          {b().legal} · {b().category} · {b().website}
        </p>
        <p class="hint">
          Bloc {props.item.code} · {props.item.wall.name} · row {props.item.code.slice(1)} from bottom, brick{" "}
          {props.item.code[0]}
        </p>
      </div>
      <div class="queue-previews">
        <div class="placeholder-img x-box queue-preview">
          <span class="preview-label">Mark on the wall colour</span>
        </div>
        <div class="placeholder-img x-box queue-preview">
          <span class="preview-label">In place, with neighbours</span>
        </div>
      </div>
      <section class="stack">
        <h3 class="hint">Checks</h3>
        <div class="queue-checks">
          <For each={checks()}>
            {([label, value]) => (
              <div class="stat" data-flag={value === "Flag" ? "" : undefined}>
                <span class="hint">{label}</span>
                <span class="stat-value">{value}</span>
              </div>
            )}
          </For>
        </div>
      </section>
      <section class="panel-section">
        <h3 class="hint">Term</h3>
        <Rows pairs={[["Paid", d().paid], ["Decision due", d().due]]} />
        <Timeline start={d().start ?? ""} end={d().end ?? ""} label={(d().length ?? "").split(" · ")[0]} />
      </section>
      <div class="queue-actions">
        <Button class="strong" data-primary="" onClick={() => props.onDecide("Approved")}>
          Approve
        </Button>
        <Button onClick={() => props.onDecide("Declined")}>Decline</Button>
      </div>
      <p class="hint">Declining refunds in full</p>
    </main>
  )
}

function DecidedList() {
  return (
    <Show when={decided().length} fallback={<p class="hint">Nothing decided yet</p>}>
      <ul class="queue-list">
        <For each={decided()}>
          {(item) => (
            <li class="queue-item" data-static="">
              <span class="queue-item-text">
                <strong>{item.business}</strong>
                <span class="hint">
                  {item.code} · {item.wall}
                </span>
              </span>
              <span class="hint">
                {item.decision} {item.on}
              </span>
            </li>
          )}
        </For>
      </ul>
    </Show>
  )
}
