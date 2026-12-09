import { Button } from "@ui-sdk/solid/button"
import { Field, FieldLabel } from "@ui-sdk/solid/field"
import { Input } from "@ui-sdk/solid/input"
import type { JSX } from "@solidjs/web"
import { createSignal, Match, Show, Switch } from "solid-js"
import { AFFILIATIONS, blocAt, blocCount, COLOURS, PATTERNS, STATUS_LABEL, today, updateWall, type Wall } from "./data"
import { ChoiceField, Lock, Rows, Swatch, TextField } from "./fields"
import { createWallForm, patchOf } from "./form"

function Panel(props: { title: string; onClose?: () => void; children: JSX.Element }) {
  return (
    <aside class="panel" aria-label={props.title}>
      <div class="panel-head">
        <h2 class="panel-title">{props.title}</h2>
        <Show when={props.onClose}>
          <Button class="icon-button" aria-label="Close" onClick={props.onClose}>
            ×
          </Button>
        </Show>
      </div>
      {props.children}
    </aside>
  )
}

// ---------- Bloc detail ----------

export function BlocDetail(props: { wall: Wall; code: string; onClose: () => void }) {
  const bloc = () => blocAt(props.wall, props.code)
  const d = () => bloc().dates ?? {}
  const where = () => {
    const rank = props.code.slice(1)
    return `${props.wall.name} · row ${rank} from bottom, brick ${props.code[0]}`
  }
  return (
    <Panel title={`Bloc ${props.code}`} onClose={props.onClose}>
      <p class="hint">{where()}</p>
      <span class="pill">{STATUS_LABEL[bloc().status]}</span>
      <Show when={bloc().business}>
        <section class="panel-section">
          <h3 class="eyebrow">Business</h3>
          <p class="strong">{bloc().business}</p>
          <p class="hint">
            {bloc().legal} · {bloc().category} · {bloc().website}
          </p>
          <div class="placeholder-img x-box mark-preview">
            <span class="preview-label">Mark on the wall colour</span>
          </div>
        </section>
      </Show>
      <Switch>
        <Match when={bloc().status === "installed"}>
          <section class="panel-section">
            <h3 class="eyebrow">Term</h3>
            <Rows pairs={[["Start", d().start], ["End", d().end], ["Renewal", "Saved card · renews automatically"]]} />
          </section>
          <section class="panel-section">
            <h3 class="eyebrow">Install</h3>
            <Rows pairs={[["Installed", d().installed]]} />
            <div class="placeholder-img x-box mark-preview">
              <span class="preview-label">Install photo</span>
            </div>
          </section>
        </Match>
        <Match when={bloc().status === "review"}>
          <section class="panel-section">
            <h3 class="eyebrow">Term</h3>
            <Rows pairs={[["Paid", d().paid], ["Decision due", d().due], ["Length", d().length]]} />
          </section>
          <Button class="wide strong" data-primary="">
            Review mark
          </Button>
          <p class="hint">Opens it in Queue</p>
        </Match>
        <Match when={bloc().status === "approved"}>
          <section class="panel-section">
            <h3 class="eyebrow">Term</h3>
            <Rows pairs={[["Installs", d().install], ["Length", d().length]]} />
          </section>
        </Match>
        <Match when={bloc().status === "removal"}>
          <section class="panel-section">
            <h3 class="eyebrow">Removal</h3>
            <Rows pairs={[["Term ended", d().ended], ["Remove by", d().remove], ["Removed by", "Fabricator"]]} />
          </section>
        </Match>
      </Switch>
    </Panel>
  )
}

// ---------- Wall settings ----------

// Always shown, read-only. Live walls are locked: a password unlocks editing and saving locks again.
// Draft walls don't lock until they're published, so Edit needs no password.
export function WallSettings(props: { wall: Wall }) {
  const draft = () => props.wall.state === "draft"
  const [mode, setMode] = createSignal<"locked" | "unlock" | "edit">("locked")
  const [password, setPassword] = createSignal("")
  const form = createWallForm(props.wall)
  const v = form.values

  const edit = () => {
    form.reset(props.wall)
    setPassword("")
    setMode("edit")
  }
  const save = () => {
    updateWall(props.wall.id, { ...patchOf(v()), edited: `You · ${today()}` })
    setMode("locked")
  }

  return (
    <Panel title="Wall settings">
      <div class="lock-row">
        <Lock open={draft() || mode() === "edit"} />
        <strong>{mode() === "edit" ? "Editing" : draft() ? "Locks when published" : "Locked"}</strong>
        <Show when={mode() === "locked"}>
          <Button class="lock-action" onClick={() => (draft() ? edit() : setMode("unlock"))}>
            {draft() ? "Edit" : "Unlock"}
          </Button>
        </Show>
      </div>
      <Show when={mode() === "unlock"}>
        <form
          class="unlock"
          onSubmit={(event) => {
            event.preventDefault()
            if (password()) edit()
          }}
        >
          <Field class="field">
            <FieldLabel>Password</FieldLabel>
            <div class="unlock-row">
              <Input class="text-input" type="password" ref={(el: HTMLInputElement) => queueMicrotask(() => el.focus())} value={password()} onValueChange={setPassword} />
              <Button type="submit" class="strong" data-primary="">
                Unlock
              </Button>
            </div>
          </Field>
        </form>
      </Show>
      <Show
        when={mode() === "edit"}
        fallback={
          <>
            <Section title="Wall">
              <Rows pairs={[["Name", props.wall.name], ["Location", props.wall.location]]} />
            </Section>
            <Section title="Look">
              <dl class="rows">
                <div>
                  <dt>Wall colour</dt>
                  <dd>
                    <Swatch name={props.wall.colour} /> {props.wall.colour} · {COLOURS[props.wall.colour]}
                  </dd>
                </div>
                <div>
                  <dt>Affiliation</dt>
                  <dd>{props.wall.affiliation}</dd>
                </div>
              </dl>
            </Section>
            <Section title="Layout">
              <Rows
                pairs={[
                  ["Rows", String(props.wall.rows)],
                  ["Bricks per row", String(props.wall.perRow)],
                  ["Brick size", `${props.wall.brickWidth} × ${props.wall.brickHeight} cm`],
                  ["Pattern", props.wall.pattern],
                ]}
              />
            </Section>
            <Section title="Pricing">
              <Rows
                pairs={[
                  ["1 month", `$${props.wall.prices["1"]}`],
                  ["3 months", `$${props.wall.prices["3"]}`],
                  ["6 months", `$${props.wall.prices["6"]}`],
                ]}
              />
            </Section>
            <Section title="Blocs">
              <Rows pairs={[["Blocs on this wall", String(blocCount(props.wall))]]} />
            </Section>
            <p class="hint">Last edited by {props.wall.edited}</p>
          </>
        }
      >
        <Section title="Wall">
          <TextField inline label="Name" value={v().name} onChange={form.set("name")} />
          <TextField inline label="Location" value={v().location} onChange={form.set("location")} />
        </Section>
        <Section title="Look">
          <ChoiceField inline colour label="Wall colour" items={Object.keys(COLOURS)} value={v().colour} onChange={form.set("colour")} />
          <ChoiceField inline label="Affiliation" items={AFFILIATIONS} value={v().affiliation} onChange={form.set("affiliation")} />
        </Section>
        <Section title="Layout">
          <TextField inline numeric label="Rows" value={v().rows} onChange={form.set("rows")} />
          <TextField inline numeric label="Bricks per row" value={v().perRow} onChange={form.set("perRow")} />
          <TextField inline numeric label="Brick width" suffix="cm" value={v().brickWidth} onChange={form.set("brickWidth")} />
          <TextField inline numeric label="Brick height" suffix="cm" value={v().brickHeight} onChange={form.set("brickHeight")} />
          <ChoiceField inline label="Pattern" items={PATTERNS} value={v().pattern} onChange={(p) => form.set("pattern")(p as Wall["pattern"])} />
        </Section>
        <Section title="Pricing">
          <TextField inline numeric label="1 month" prefix="$" value={v().p1} onChange={form.set("p1")} />
          <TextField inline numeric label="3 months" prefix="$" value={v().p3} onChange={form.set("p3")} />
          <TextField inline numeric label="6 months" prefix="$" value={v().p6} onChange={form.set("p6")} />
        </Section>
        <Section title="Blocs">
          <Rows pairs={[["Blocs on this wall", String(blocCount(form.preview()))]]} />
        </Section>
        <div class="panel-actions">
          <Button class="strong" data-primary="" onClick={save}>
            {draft() ? "Save" : "Save and lock"}
          </Button>
          <Button onClick={() => setMode("locked")}>Cancel</Button>
        </div>
      </Show>
    </Panel>
  )
}

function Section(props: { title: string; children: JSX.Element }) {
  return (
    <section class="panel-section">
      <h3 class="eyebrow">{props.title}</h3>
      {props.children}
    </section>
  )
}
