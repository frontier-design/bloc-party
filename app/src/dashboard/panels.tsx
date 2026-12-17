import { Button } from "@ui-sdk/solid/button"
import { Field, FieldLabel } from "@ui-sdk/solid/field"
import { Input } from "@ui-sdk/solid/input"
import type { JSX } from "@solidjs/web"
import { createSignal, For, Match, Show, Switch } from "solid-js"
import { AFFILIATIONS, blocAt, blocCount, COLOURS, PERK_MAX, restoreBloc, setClosed, STATUS_LABEL, today, updateWall, type Wall } from "./data"
import { ChoiceField, Lock, Rows, Swatch, TextField, Timeline } from "./fields"
import { createWallForm, patchOf } from "./form"
import { foldOpen, panelIn } from "./motion"
import { Review, toaster } from "./review"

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
    // The business leads; the Bloc's code rides beside it. A Bloc with nobody on it is just its status.
    <Panel title={bloc().business ?? STATUS_LABEL[bloc().status]} tag={props.code} onClose={props.onClose}>
      <Show when={bloc().business}>
        <p class="hint panel-sub">
          {bloc().legal} · {bloc().category} · {bloc().website}
        </p>
        <span class="pill">{STATUS_LABEL[bloc().status]}</span>
        <section class="panel-section">
          <div class="placeholder-img x-box logo-preview">
            <span class="preview-label">
              Logo · {props.wall.logoColour} on {props.wall.colour}
            </span>
          </div>
        </section>
      </Show>
      <Switch>
        <Match when={bloc().status === "on-wall"}>
          <section class="panel-section">
            <Timeline start={d().start ?? ""} end={d().end ?? ""} label={bloc().term} />
            <Rows pairs={[["Renewal", "Saved card · renews automatically"]]} />
          </section>
          <section class="panel-section">
            <Rows pairs={[["Installed", d()["on-wall"]]]} />
            <div class="placeholder-img x-box logo-preview">
              <span class="preview-label">Install photo</span>
            </div>
          </section>
        </Match>
        <Match when={bloc().status === "awaiting"}>
          <Review wall={props.wall} code={props.code} />
        </Match>
        <Match when={bloc().status === "changes"}>
          <section class="panel-section">
            <Rows pairs={[["Note", bloc().note], ["New logo by", d().by]]} />
            <Timeline start={d().start ?? ""} end={d().end ?? ""} label={bloc().term} />
          </section>
        </Match>
        <Match when={bloc().status === "approved" || bloc().status === "scheduled"}>
          <section class="panel-section">
            <Rows pairs={[["Install day", d().install]]} />
            <Timeline start={d().start ?? ""} end={d().end ?? ""} label={bloc().term} />
          </section>
        </Match>
      </Switch>
      <CloseBloc wall={props.wall} code={props.code} />
    </Panel>
  )
}

// Close or reopen one Bloc. Closing one a supporter is on asks first.
function CloseBloc(props: { wall: Wall; code: string }) {
  const bloc = () => blocAt(props.wall, props.code)
  const [confirming, setConfirming] = createSignal(false)
  const apply = (closed: boolean) => {
    const { wall, code } = props
    const before = bloc()
    setClosed(wall, code, closed)
    setConfirming(false)
    toaster(`${closed ? "Closed" : "Reopened"} ${code}`, {
      action: { label: "Undo", onAction: () => restoreBloc(wall.id, code, before) },
    })
  }
  return (
    <Show
      when={bloc().status !== "closed"}
      fallback={
        <div class="panel-actions">
          <Button onClick={() => apply(false)}>Reopen bloc</Button>
        </div>
      }
    >
      <Show
        when={confirming()}
        fallback={
          <button type="button" class="link-button" onClick={() => (bloc().business ? setConfirming(true) : apply(true))}>
            Close bloc
          </button>
        }
      >
        <div class="close-confirm" ref={foldOpen}>
          <p>Blocparty will offer {bloc().business} another bloc.</p>
          <div class="panel-actions">
            <Button class="strong" data-primary="" onClick={() => apply(true)}>
              Close bloc
            </Button>
            <Button onClick={() => setConfirming(false)}>Cancel</Button>
          </div>
        </div>
      </Show>
    </Show>
  )
}

// ---------- Wall settings ----------

// Always shown, read-only. Live walls are locked: a password unlocks editing and saving locks again.
// Draft walls don't lock until they're published, so Edit needs no password. Blocparty sets the layout.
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
                  <dt>Logo colour</dt>
                  <dd>
                    <Swatch name={props.wall.logoColour} /> {props.wall.logoColour} · {COLOURS[props.wall.logoColour]}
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
                  ["Brick size", `${props.wall.brickWidth} × ${props.wall.brickHeight} cm`],
                  ["Blocs on this wall", String(blocCount(props.wall))],
                ]}
              />
            </Section>
            <Section>
              <div class="stats">
                <For each={props.wall.terms}>
                  {(t) => (
                    <div class="stat">
                      <span class="hint">
                        {t.name} · {t.months} mo
                      </span>
                      <span class="stat-value">${t.price.toLocaleString()}</span>
                    </div>
                  )}
                </For>
              </div>
            </Section>
            <Show when={props.wall.perks.length}>
              <Section>
                <ul class="perk-list">
                  <For each={props.wall.perks}>{(perk) => <li>{perk}</li>}</For>
                </ul>
              </Section>
            </Show>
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
          <ChoiceField inline colour label="Logo colour" items={Object.keys(COLOURS)} value={v().logoColour} onChange={form.set("logoColour")} />
          <ChoiceField inline label="Affiliation" items={AFFILIATIONS} value={v().affiliation} onChange={form.set("affiliation")} />
        </Section>
        {/* Terms: name, months, price, remove. A wall keeps at least one. */}
        <Section>
          <ul class="term-rows">
            <For each={v().terms}>
              {(t) => (
                <li>
                  <TextField hideLabel label="Term name" value={t.name} placeholder="Term" onChange={form.setTerm(t.id, "name")} />
                  <TextField hideLabel numeric label="Months" suffix="mo" value={t.months} onChange={form.setTerm(t.id, "months")} />
                  <TextField hideLabel numeric label="Price" prefix="$" value={t.price} onChange={form.setTerm(t.id, "price")} />
                  <Button
                    class="icon-button"
                    aria-label={`Remove ${t.name || "term"}`}
                    disabled={v().terms.length < 2}
                    onClick={() => form.removeTerm(t.id)}
                  >
                    ×
                  </Button>
                </li>
              )}
            </For>
          </ul>
          <button type="button" class="link-button" onClick={form.addTerm}>
            Add term
          </button>
        </Section>
        {/* Perks: shown on this wall's page after its wall sign is scanned. */}
        <Section>
          <ul class="term-rows perk-rows">
            <For each={v().perks}>
              {(p) => (
                <li>
                  <TextField hideLabel label="Perk" value={p.text} placeholder="Perk" onChange={form.setPerk(p.id)} />
                  <span class="hint">{PERK_MAX - p.text.length}</span>
                  <Button class="icon-button" aria-label={`Remove ${p.text || "perk"}`} onClick={() => form.removePerk(p.id)}>
                    ×
                  </Button>
                </li>
              )}
            </For>
          </ul>
          <button type="button" class="link-button" onClick={form.addPerk}>
            Add perk
          </button>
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
