import { Button } from "@ui-sdk/solid/button"
import { createSignal, For, Show } from "solid-js"
import { TextField } from "./fields"
import { Panel } from "./panels"
import { toaster } from "./review"

// Categories this venue doesn't accept, on every wall. Supporters in them can't book; every other category is accepted.
type Rule = { id: number; category: string; reason: string }

let nextId = 3

export const [rules, setRules] = createSignal<Rule[]>([
  { id: 1, category: "Pizza", reason: "Clashes with the venue's naming partner" },
  { id: 2, category: "Sports betting", reason: "League rule" },
  { id: 3, category: "Cannabis", reason: "" },
])

export function Rules() {
  // "new": adding a rule; a number: editing that rule.
  const [editing, setEditing] = createSignal<number | "new" | null>(null)

  return (
    <div class={editing() ? "wall-layout" : undefined}>
      <main class="page">
        <h1 class="page-title">Rules</h1>
        <table class="table rules-table">
          <thead>
            <tr>
              <th>Not accepted</th>
              <th>Reason</th>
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
                  <td class="hint">{r.reason || "–"}</td>
                </tr>
              )}
            </For>
          </tbody>
        </table>
        <Button class="strong add-wall" data-primary="" onClick={() => setEditing("new")}>
          Add category
        </Button>
      </main>

      <Show when={editing()} keyed>
        {(id) => (
          <aside class="wall-side rules-side">
            <RuleEditor id={id} onClose={() => setEditing(null)} />
          </aside>
        )}
      </Show>
    </div>
  )
}

function RuleEditor(props: { id: number | "new"; onClose: () => void }) {
  const existing = () => rules().find((r) => r.id === props.id)
  const start = existing() ?? { id: 0, category: "", reason: "" }
  const [category, setCategory] = createSignal(start.category)
  const [reason, setReason] = createSignal(start.reason)

  const save = () => {
    if (!category().trim()) return
    const rule = { id: existing()?.id ?? ++nextId, category: category().trim(), reason: reason().trim() }
    setRules((list) => (existing() ? list.map((r) => (r.id === rule.id ? rule : r)) : [...list, rule]))
    toaster(`Saved ${rule.category}`)
    props.onClose()
  }

  // Removing can be undone for 8 seconds.
  const remove = () => {
    const before = rules()
    setRules((list) => list.filter((r) => r.id !== props.id))
    toaster(`Removed ${start.category}`, { action: { label: "Undo", onAction: () => setRules(before) } })
    props.onClose()
  }

  return (
    <Panel title={existing() ? start.category : "Add category"} onClose={props.onClose}>
      <TextField label="Category" value={category()} onChange={setCategory} />
      <TextField label="Reason" value={reason()} onChange={setReason} />
      <div class="panel-actions">
        <Button class="strong" data-primary="" onClick={save}>
          Save
        </Button>
        <Button onClick={props.onClose}>Cancel</Button>
      </div>
      <Show when={existing()}>
        <button type="button" class="link-button" onClick={remove}>
          Remove
        </button>
      </Show>
    </Panel>
  )
}
