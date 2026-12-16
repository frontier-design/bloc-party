import { Field, FieldLabel } from "@ui-sdk/solid/field"
import { Input } from "@ui-sdk/solid/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@ui-sdk/solid/select"
import { For, Show } from "solid-js"
import { COLOURS } from "./data"

// Shared by the Add wall form (label above) and Wall settings (label beside, class "inline").
export function TextField(props: {
  label: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  numeric?: boolean
  prefix?: string
  suffix?: string
  inline?: boolean
}) {
  return (
    <Field class="field" data-inline={props.inline ? "" : undefined}>
      <FieldLabel>{props.label}</FieldLabel>
      <div class="affix">
        <Show when={props.prefix}>
          <span class="affix-text">{props.prefix}</span>
        </Show>
        <Input
          class="text-input"
          placeholder={props.placeholder}
          inputmode={props.numeric ? "numeric" : undefined}
          value={props.value}
          onValueChange={(v) => props.onChange(props.numeric ? v.replace(/\D/g, "").slice(0, 4) : v)}
          onKeyDown={props.numeric ? (event: KeyboardEvent) => step(event, props.onChange) : undefined}
        />
        <Show when={props.suffix}>
          <span class="affix-text">{props.suffix}</span>
        </Show>
      </div>
    </Field>
  )
}

// Up and down arrows nudge a number by 1, or by 10 with Shift, staying within 0–9999.
function step(event: KeyboardEvent, onChange: (value: string) => void) {
  if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return
  event.preventDefault()
  const by = (event.key === "ArrowUp" ? 1 : -1) * (event.shiftKey ? 10 : 1)
  onChange(String(Math.min(9999, Math.max(0, (Number((event.currentTarget as HTMLInputElement).value) || 0) + by))))
}

export function ChoiceField(props: {
  label: string
  items: readonly string[]
  value: string
  onChange: (value: string) => void
  colour?: boolean
  inline?: boolean
}) {
  return (
    <Field class="field" data-inline={props.inline ? "" : undefined}>
      <FieldLabel>{props.label}</FieldLabel>
      <Select items={[...props.items]} value={props.value} onValueChange={(next) => next && props.onChange(next)}>
        <SelectTrigger class="select-trigger">
          <span class="select-value">
            <Show when={props.colour}>
              <Swatch name={props.value} />
            </Show>
            <SelectValue />
          </span>
          <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </SelectTrigger>
        <SelectContent class="select-content" sideOffset={-1}>
          <For each={[...props.items]}>
            {(item) => (
              <SelectItem class="select-item" value={item}>
                <Show when={props.colour}>
                  <Swatch name={item} />
                </Show>
                {item}
              </SelectItem>
            )}
          </For>
        </SelectContent>
      </Select>
    </Field>
  )
}

export function Swatch(props: { name: string }) {
  return <span class="swatch" style={{ background: COLOURS[props.name] ?? "#fff" }} aria-hidden="true" />
}

export function Rows(props: { pairs: [string, string | undefined][] }) {
  return (
    <dl class="rows">
      <For each={props.pairs}>
        {([k, v]) => (
          <div>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        )}
      </For>
    </dl>
  )
}

export function Lock(props: { open?: boolean }) {
  return (
    <svg class="lock" viewBox="0 0 16 20" aria-hidden="true">
      <rect x="1.5" y="9" width="13" height="9.5" />
      <path d={props.open ? "M4.5 9V5.5a3.5 3.5 0 0 1 7 0v.5" : "M4.5 9V5.5a3.5 3.5 0 0 1 7 0V9"} />
    </svg>
  )
}

// A term as a bar from start to end, filled up to today, with a red line and date at today.
// A term that hasn't started runs from today instead: empty until the start, then the term in black.
export function Timeline(props: { start: string; end: string; label?: string }) {
  const from = () => Date.parse(props.start)
  const to = () => Date.parse(props.end)
  const now = Date.now()
  const upcoming = () => from() > now && to() > from()
  const lead = () => (upcoming() ? (from() - now) / (to() - now) : 0)
  const done = () => {
    if (upcoming()) return 0
    if (!(to() > from())) return 0
    return Math.min(1, Math.max(0, (now - from()) / (to() - from())))
  }
  return (
    <div class="timeline" role="img" aria-label={`${props.start} to ${props.end}`}>
      <div class="timeline-bar">
        <span
          class="timeline-fill"
          style={{ left: `${lead() * 100}%`, width: `${(upcoming() ? 1 - lead() : done()) * 100}%` }}
        />
        <span class="timeline-today" style={{ left: `${done() * 100}%` }}>
          {/* Near either end the date hangs inward so it stays inside the bar's width. */}
          <span
            class="timeline-today-date"
            style={{ transform: `translateX(${done() < 0.2 ? "-2px" : done() > 0.8 ? "calc(-100% + 2px)" : "-50%"})` }}
          >
            {new Date().toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
          </span>
        </span>
      </div>
      <div class="timeline-dates" style={{ "padding-left": `${lead() * 100}%` }}>
        <span>{props.start}</span>
        <Show when={props.label}>
          <span class="hint">{props.label}</span>
        </Show>
        <span>{props.end}</span>
      </div>
    </div>
  )
}

// One brick drawn to the wall's proportions with its width and height marked by dimension lines, and for an
// offset wall the half brick that starts every other row, marked with the offset.
export function BrickDiagram(props: { width: number; height: number; pattern: string }) {
  const W = 180
  const H = () => (W * props.height) / props.width
  const offset = () => props.pattern === "Half-brick offset"
  const O = 90
  const x = () => (offset() ? O + 8 : 0)
  const dimension = (x1: number, y1: number, x2: number, y2: number) => (
    <line x1={x1} y1={y1} x2={x2} y2={y2} marker-start="url(#brick-bar)" marker-end="url(#brick-bar)" />
  )
  return (
    <figure class="brick-diagram">
      <svg viewBox={`-1 -1 ${x() + W + 2} ${H() + 20}`} width={x() + W + 2} role="img" aria-label={`Brick ${props.width} by ${props.height} cm, ${props.pattern}`}>
        <defs>
          <marker id="brick-bar" viewBox="0 0 2 10" refX="1" refY="5" markerWidth="2" markerHeight="10" markerUnits="userSpaceOnUse" orient="auto">
            <line x1="1" y1="0" x2="1" y2="10" stroke="currentColor" stroke-width="1" />
          </marker>
        </defs>
        <Show when={offset()}>
          <rect class="brick-diagram-offset" x="0" y="0" width={O} height={H()} />
          {dimension(8, H() / 2, O - 8, H() / 2)}
          <text x={O / 2} y={H() / 2 - 6} text-anchor="middle">
            {props.width / 2} cm
          </text>
          <text class="brick-diagram-caption" x={O / 2} y={H() + 15} text-anchor="middle">
            Offset
          </text>
        </Show>
        <rect x={x()} y="0" width={W} height={H()} />
        {dimension(x() + 22, 12, x() + W - 10, 12)}
        <text x={x() + 22 + (W - 32) / 2} y="28" text-anchor="middle">
          {props.width} cm
        </text>
        {dimension(x() + 12, 22, x() + 12, H() - 8)}
        <text x={x() + 20} y={H() / 2 + 18} dominant-baseline="middle">
          {props.height} cm
        </text>
        <Show when={!offset()}>
          <text class="brick-diagram-caption" x={W / 2} y={H() + 15} text-anchor="middle">
            Stacked, no offset
          </text>
        </Show>
      </svg>
    </figure>
  )
}
