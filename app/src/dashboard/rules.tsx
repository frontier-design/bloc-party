import { Button } from "@ui-sdk/solid/button"
import { Input } from "@ui-sdk/solid/input"
import { createSignal, For, Show } from "solid-js"
import { walls } from "./data"
import { ChoiceField, TextField } from "./fields"
import { Panel } from "./panels"
import { toaster } from "./review"

// Category rules apply to every wall. Locked categories can't reach checkout; caps are checked at payment.
type Kind = "Locked" | "Capped" | "Reserved"
type Rule = { id: number; category: string; kind: Kind; cap: string; reason: string }

const KINDS: Kind[] = ["Locked", "Capped", "Reserved"]
let nextId = 5

const [rules, setRules] = createSignal<Rule[]>([
  { id: 1, category: "Pizza", kind: "Locked", cap: "", reason: "Naming sponsor's category" },
  { id: 2, category: "Sports betting", kind: "Locked", cap: "", reason: "League rule" },
  { id: 3, category: "Café", kind: "Capped", cap: "4", reason: "Keep the mix local" },
  { id: 4, category: "Bakery", kind: "Capped", cap: "5", reason: "" },
  { id: 5, category: "Nonprofit", kind: "Reserved", cap: "", reason: "Held for local nonprofits" },
])
const [names, setNames] = createSignal(["Northgate Pizza", "Lakeshore Coffee Co.", "Sliceworks", "Brewline Café"])

// Blocs sold or waiting in a category, across every wall.
const taken = (category: string) =>
  walls().reduce(
    (n, w) => n + Object.values(w.blocs).filter((b) => b.status !== "open" && b.category?.toLowerCase() === category.toLowerCase()).length,
    0,
  )

export function Rules() {
  // null: Protected names; "new": adding a rule; a number: editing that rule.
  const [editing, setEditing] = createSignal<number | "new" | null>(null)

  return (
    <div class="wall-layout">
      <main class="page">
        <h1 class="page-title">Rules</h1>
        <table class="table rules-table">
          <thead>
            <tr>
              <th>Category</th>
              <th>Rule</th>
              <th>Cap</th>
              <th>Taken now</th>
              <th>Reason (internal)</th>
            </tr>
          </thead>
          <tbody>
            <For each={rules()}>
              {(r) => (
                <tr data-selected={editing() === r.id ? "" : undefined}>
                  <td>
                    <button type="button" class="link-button strong" onClick={() => setEditing(r.id)}>
                      {r.category}
                    </button>
                  </td>
                  <td>
                    <span class="pill" data-kind={r.kind}>
                      {r.kind}
                    </span>
                  </td>
                  <td>{r.kind === "Capped" ? r.cap : "–"}</td>
                  <td>{taken(r.category)}</td>
                  <td class="hint">{r.reason || "–"}</td>
                </tr>
              )}
            </For>
            <tr>
              <td class="hint">All other categories</td>
              <td>
                <span class="pill">Open</span>
              </td>
              <td>–</td>
              <td />
              <td />
            </tr>
          </tbody>
        </table>
        <Button class="strong add-wall" data-primary="" onClick={() => setEditing("new")}>
          Add rule
        </Button>
        <p class="hint">Tightening a rule never removes an approved Bloc</p>
      </main>

      <aside class="wall-side rules-side">
        <Show when={editing()} keyed fallback={<ProtectedNames />}>
          {(id) => <RuleEditor id={id} onClose={() => setEditing(null)} />}
        </Show>
      </aside>
    </div>
  )
}

function RuleEditor(props: { id: number | "new"; onClose: () => void }) {
  const existing = () => rules().find((r) => r.id === props.id)
  const start = existing() ?? { id: 0, category: "", kind: "Capped" as Kind, cap: "", reason: "" }
  const [category, setCategory] = createSignal(start.category)
  const [kind, setKind] = createSignal<Kind>(start.kind)
  const [cap, setCap] = createSignal(start.cap)
  const [reason, setReason] = createSignal(start.reason)

  const save = () => {
    if (!category().trim()) return
    const rule = { id: existing()?.id ?? ++nextId, category: category().trim(), kind: kind(), cap: cap(), reason: reason().trim() }
    setRules((list) => (existing() ? list.map((r) => (r.id === rule.id ? rule : r)) : [...list, rule]))
    toaster(`Saved ${rule.category}`)
    props.onClose()
  }

  // Deleting can be undone for 8 seconds.
  const remove = () => {
    const before = rules()
    setRules((list) => list.filter((r) => r.id !== props.id))
    toaster(`Deleted ${start.category}`, { action: { label: "Undo", onAction: () => setRules(before) } })
    props.onClose()
  }

  return (
    <Panel title={existing() ? start.category : "New rule"} onClose={props.onClose}>
      <TextField label="Category" value={category()} onChange={setCategory} />
      <ChoiceField label="Rule" items={KINDS} value={kind()} onChange={(k) => setKind(k as Kind)} />
      <Show when={kind() === "Capped"}>
        <TextField numeric label="Cap" suffix="Blocs" value={cap()} onChange={setCap} />
      </Show>
      <TextField label="Reason (internal)" value={reason()} onChange={setReason} />
      <Show when={existing()}>
        <p class="hint">{taken(start.category)} Blocs in this category now</p>
      </Show>
      <div class="panel-actions">
        <Button class="strong" data-primary="" onClick={save}>
          Save
        </Button>
        <Button onClick={props.onClose}>Cancel</Button>
      </div>
      <Show when={existing()}>
        <button type="button" class="link-button" onClick={remove}>
          Delete rule
        </button>
      </Show>
    </Panel>
  )
}

function ProtectedNames() {
  const [draft, setDraft] = createSignal("")
  const add = (event: SubmitEvent) => {
    event.preventDefault()
    const n = draft().trim()
    if (n && !names().includes(n)) setNames((list) => [...list, n])
    setDraft("")
  }
  return (
    <Panel title="Protected names">
      <p class="hint">Similar business names are flagged for your review</p>
      <form class="name-add" onSubmit={add}>
        <Input class="text-input" aria-label="Add a name" placeholder="Add a name" value={draft()} onValueChange={setDraft} />
        <Button type="submit">Add</Button>
      </form>
      <ul class="chips">
        <For each={names()}>
          {(n) => (
            <li class="chip">
              {n}
              <button type="button" aria-label={`Remove ${n}`} onClick={() => setNames((list) => list.filter((x) => x !== n))}>
                ×
              </button>
            </li>
          )}
        </For>
      </ul>
    </Panel>
  )
}
