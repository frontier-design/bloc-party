import { createSignal } from "solid-js"
import type { Pattern, Wall } from "./data"

// The editable side of a wall, as the strings the inputs hold. Shared by Add wall and Wall settings.
export type WallValues = {
  name: string
  location: string
  photo: string | null
  colour: string
  affiliation: string
  brickWidth: string
  brickHeight: string
  rows: string
  perRow: string
  pattern: Pattern
  p1: string
  p3: string
  p6: string
}

const BLANK: WallValues = {
  name: "",
  location: "",
  photo: null,
  colour: "Navy",
  affiliation: "None",
  brickWidth: "60",
  brickHeight: "27",
  rows: "6",
  perRow: "6",
  pattern: "Half-brick offset",
  p1: "150",
  p3: "420",
  p6: "780",
}

const valuesOf = (w: Wall): WallValues => ({
  name: w.name,
  location: w.location,
  photo: w.photo,
  colour: w.colour,
  affiliation: w.affiliation,
  brickWidth: String(w.brickWidth),
  brickHeight: String(w.brickHeight),
  rows: String(w.rows),
  perRow: String(w.perRow),
  pattern: w.pattern,
  p1: String(w.prices["1"]),
  p3: String(w.prices["3"]),
  p6: String(w.prices["6"]),
})

const num = (s: string, min: number, max: number) => Math.min(max, Math.max(min, Number(s) || min))

export const patchOf = (v: WallValues) => ({
  name: v.name.trim() || "Untitled wall",
  location: v.location.trim(),
  photo: v.photo,
  colour: v.colour,
  affiliation: v.affiliation,
  brickWidth: num(v.brickWidth, 10, 300),
  brickHeight: num(v.brickHeight, 10, 300),
  rows: num(v.rows, 1, 26),
  perRow: num(v.perRow, 1, 26),
  pattern: v.pattern,
  prices: { "1": num(v.p1, 0, 99999), "3": num(v.p3, 0, 99999), "6": num(v.p6, 0, 99999) },
})

export function createWallForm(from?: Wall) {
  const [values, setValues] = createSignal<WallValues>(from ? valuesOf(from) : BLANK)
  const set =
    <K extends keyof WallValues>(key: K) =>
    (value: WallValues[K]) =>
      setValues((prev) => ({ ...prev, [key]: value }))
  // A wall built from the current values, for the live brick preview.
  const preview = (): Wall => ({
    ...(from ?? {
      id: "preview",
      state: "draft",
      checks: { measurements: false, layout: false },
      edited: "",
      blocs: {},
    }),
    ...patchOf(values()),
  }) as Wall
  const reset = (wall: Wall) => setValues(valuesOf(wall))
  return { values, set, preview, reset }
}
