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
        />
        <Show when={props.suffix}>
          <span class="affix-text">{props.suffix}</span>
        </Show>
      </div>
    </Field>
  )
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
