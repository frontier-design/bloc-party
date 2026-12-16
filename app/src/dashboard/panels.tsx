import { Button } from "@ui-sdk/solid/button"
import { Field, FieldLabel } from "@ui-sdk/solid/field"
import { Input } from "@ui-sdk/solid/input"
import type { JSX } from "@solidjs/web"
import { createSignal, For, Match, Show, Switch } from "solid-js"
import { AFFILIATIONS, blocAt, blocCount, COLOURS, PATTERNS, STATUS_LABEL, today, updateWall, type Wall } from "./data"
import { BrickDiagram, ChoiceField, Lock, Rows, Swatch, TextField, Timeline } from "./fields"
import { createWallForm, patchOf } from "./form"
import { foldOpen, panelIn } from "./motion"
import { Review } from "./review"

export function Panel(props: { title: string; tag?: string; onClose?: () => void; children: JSX.Element }) {
  return (
    <aside class="panel" aria-label={props.title} ref={panelIn}>
      <div class="panel-head">
        <h2 class="panel-title">
          {props.title}
          <Show when={props.tag}>
            <span class="pill panel-tag">{props.tag}</span>
          </Show>
        </h2>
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
  return (
    // The business leads; the Bloc's code rides beside it. An open Bloc is just its status.
    <Panel title={bloc().business ?? STATUS_LABEL.open} tag={props.code} onClose={props.onClose}>
      <Show when={bloc().business}>
        <p class="hint panel-sub">
          {bloc().legal} · {bloc().category} · {bloc().website}
        </p>
        <span class="pill">{STATUS_LABEL[bloc().status]}</span>
        <section class="panel-section">
          <div class="placeholder-img x-box mark-preview">
            <span class="preview-label">Mark on the wall colour</span>
          </div>
        </section>
      </Show>
      <Switch>
        <Match when={bloc().status === "installed"}>
          <section class="panel-section">
            <Timeline start={d().start ?? ""} end={d().end ?? ""} />
            <Rows pairs={[["Renewal", "Saved card · renews automatically"]]} />
          </section>
          <section class="panel-section">
            <Rows pairs={[["Installed", d().installed]]} />
            <div class="placeholder-img x-box mark-preview">
              <span class="preview-label">Install photo</span>
            </div>
          </section>
        </Match>
        <Match when={bloc().status === "review"}>
          <Review wall={props.wall} code={props.code} />
        </Match>
        <Match when={bloc().status === "approved"}>
          <section class="panel-section">
            <Rows pairs={[["Installs", d().install], ["Length", d().length]]} />
          </section>
        </Match>
        <Match when={bloc().status === "removal"}>
          <section class="panel-section">
            <Rows pairs={[["Term ended", d().ended], ["Remove by", d().remove], ["Removed by", "Fabricator"]]} />
          </section>
        </Match>
      </Switch>
    </Panel>
  )
}

// ---------- Wall settings ----------

const PRICE_TERMS = [["1 month", "1"], ["3 months", "3"], ["6 months", "6"]] as const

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
      <Show
        when={mode() === "edit"}
        fallback={
          <>
            <Section>
              <Rows pairs={[["Name", props.wall.name], ["Location", props.wall.location]]} />
            </Section>
            <Section>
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
            <Section>
              <Rows
                pairs={[
                  ["Rows", String(props.wall.rows)],
                  ["Bricks per row", String(props.wall.perRow)],
                ]}
              />
              <BrickDiagram width={props.wall.brickWidth} height={props.wall.brickHeight} pattern={props.wall.pattern} />
            </Section>
            <Section>
              <div class="stats">
                <For each={PRICE_TERMS}>
                  {([label, key]) => (
                    <div class="stat">
                      <span class="hint">{label}</span>
                      <span class="stat-value">${props.wall.prices[key]}</span>
                    </div>
                  )}
                </For>
              </div>
            </Section>
            <Section>
              <Rows pairs={[["Blocs on this wall", String(blocCount(props.wall))]]} />
            </Section>
            <p class="hint">Last edited by {props.wall.edited}</p>
            <Show when={mode() === "locked"}>
              <Button
                class="lock-button"
                aria-label={draft() ? "Edit wall settings" : "Unlock wall settings"}
                onClick={() => (draft() ? edit() : setMode("unlock"))}
              >
                <Lock open={draft()} />
              </Button>
            </Show>
            <Show when={mode() === "unlock"}>
              <form
                class="unlock"
                ref={foldOpen}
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
          </>
        }
      >
        <Section>
          <TextField inline label="Name" value={v().name} onChange={form.set("name")} />
          <TextField inline label="Location" value={v().location} onChange={form.set("location")} />
        </Section>
        <Section>
          <ChoiceField inline colour label="Wall colour" items={Object.keys(COLOURS)} value={v().colour} onChange={form.set("colour")} />
          <ChoiceField inline label="Affiliation" items={AFFILIATIONS} value={v().affiliation} onChange={form.set("affiliation")} />
        </Section>
        <Section>
          <TextField inline numeric label="Rows" value={v().rows} onChange={form.set("rows")} />
          <TextField inline numeric label="Bricks per row" value={v().perRow} onChange={form.set("perRow")} />
          <TextField inline numeric label="Brick width" suffix="cm" value={v().brickWidth} onChange={form.set("brickWidth")} />
          <TextField inline numeric label="Brick height" suffix="cm" value={v().brickHeight} onChange={form.set("brickHeight")} />
          <ChoiceField inline label="Pattern" items={PATTERNS} value={v().pattern} onChange={(p) => form.set("pattern")(p as Wall["pattern"])} />
        </Section>
        <Section>
          <TextField inline numeric label="1 month" prefix="$" value={v().p1} onChange={form.set("p1")} />
          <TextField inline numeric label="3 months" prefix="$" value={v().p3} onChange={form.set("p3")} />
          <TextField inline numeric label="6 months" prefix="$" value={v().p6} onChange={form.set("p6")} />
        </Section>
        <Section>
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

function Section(props: { children: JSX.Element }) {
  return (
    <section class="panel-section">
      {props.children}
    </section>
  )
}
