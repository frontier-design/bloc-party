import { createSignal } from "solid-js"
import { newTermId, PERK_MAX, type Term, type Wall } from "./data"

// What the venue can change on a wall, as the strings the inputs hold. Blocparty sets the layout.
export type TermValues = { id: number; name: string; months: string; price: string }
export type PerkValues = { id: number; text: string }
export type WallValues = {
  name: string
  location: string
  colour: string
  logoColour: string
  affiliation: string
  terms: TermValues[]
  perks: PerkValues[]
}

const valuesOf = (w: Wall): WallValues => ({
  name: w.name,
  location: w.location,
  colour: w.colour,
  logoColour: w.logoColour,
  affiliation: w.affiliation,
  terms: w.terms.map((t) => ({ id: t.id, name: t.name, months: String(t.months), price: String(t.price) })),
  perks: w.perks.map((text) => ({ id: newTermId(), text })),
})

const num = (s: string, min: number, max: number) => Math.min(max, Math.max(min, Number(s) || min))

export const patchOf = (v: WallValues) => ({
  name: v.name.trim() || "Untitled wall",
  location: v.location.trim(),
  colour: v.colour,
  logoColour: v.logoColour,
  affiliation: v.affiliation,
  terms: v.terms.map(
    (t): Term => ({ id: t.id, name: t.name.trim() || "Untitled term", months: num(t.months, 1, 120), price: num(t.price, 0, 99999) }),
  ),
  perks: v.perks.map((p) => p.text.trim().slice(0, PERK_MAX)).filter(Boolean),
})

export function createWallForm(from: Wall) {
  const [values, setValues] = createSignal<WallValues>(valuesOf(from))
  const set =
    <K extends keyof WallValues>(key: K) =>
    (value: WallValues[K]) =>
      setValues((prev) => ({ ...prev, [key]: value }))
  const setTerm = (id: number, key: "name" | "months" | "price") => (value: string) =>
    setValues((prev) => ({ ...prev, terms: prev.terms.map((t) => (t.id === id ? { ...t, [key]: value } : t)) }))
  const addTerm = () =>
    setValues((prev) => ({ ...prev, terms: [...prev.terms, { id: newTermId(), name: "", months: "12", price: "" }] }))
  // A wall always keeps at least one term.
  const removeTerm = (id: number) =>
    setValues((prev) => (prev.terms.length > 1 ? { ...prev, terms: prev.terms.filter((t) => t.id !== id) } : prev))
  const setPerk = (id: number) => (text: string) =>
    setValues((prev) => ({ ...prev, perks: prev.perks.map((p) => (p.id === id ? { ...p, text: text.slice(0, PERK_MAX) } : p)) }))
  const addPerk = () => setValues((prev) => ({ ...prev, perks: [...prev.perks, { id: newTermId(), text: "" }] }))
  const removePerk = (id: number) => setValues((prev) => ({ ...prev, perks: prev.perks.filter((p) => p.id !== id) }))
  const reset = (wall: Wall) => setValues(valuesOf(wall))
  return { values, set, setTerm, addTerm, removeTerm, setPerk, addPerk, removePerk, reset }
}
