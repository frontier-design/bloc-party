import { jobs, todayIso, wallOf } from "./data"

// Made-up rate: Blocparty pays per mark printed and delivered, once a month on the 1st, for last month's deliveries.
export const RATE = 45
export const BANK = "RBC ····2290"

type Line = { on: string; business: string; code: string; wallId: string }

// Deliveries from before this prototype's job list.
const EARLIER: Line[] = [
  { on: "2026-09-10", business: "Cabbagetown Cycles", code: "a3", wallId: "north-concourse" },
  { on: "2026-09-01", business: "Riverdale Books", code: "b1", wallId: "entrance-a" },
  { on: "2026-10-10", business: "Little Italy Gelato", code: "d2", wallId: "north-concourse" },
  { on: "2026-10-01", business: "Bloorcourt Barbers", code: "e1", wallId: "entrance-a" },
  { on: "2026-10-01", business: "Distillery Candles", code: "f2", wallId: "upper-c" },
  { on: "2026-11-10", business: "Queen West Vinyl", code: "b4", wallId: "north-concourse" },
  { on: "2026-11-01", business: "Annex Ramen", code: "c2", wallId: "entrance-a" },
  { on: "2026-11-10", business: "Dundas Dental", code: "e3", wallId: "north-concourse" },
  { on: "2026-11-01", business: "Liberty Pilates", code: "a2", wallId: "upper-c" },
]

const MONTHS = ["2026-12", "2026-11", "2026-10", "2026-09"]

export const $ = (n: number) => `$${n.toLocaleString()}`
const at = (iso: string) => new Date(`${iso}T00:00`)
const short = (iso: string) => at(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" })

const payDay = (month: string) => {
  const d = at(`${month}-01`)
  d.setMonth(d.getMonth() + 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`
}

export type Statement = {
  id: string
  month: string
  lines: (Line & { amount: number })[]
  total: number
  payDate: string
  paid: boolean
}

// One statement per month: marks delivered here (live, so marking a delivery shows up) plus earlier ones.
export const statements = (): Statement[] =>
  MONTHS.map((id) => {
    const delivered = jobs()
      .filter((j) => j.delivered?.startsWith(id))
      .map((j) => ({ on: j.delivered!, business: j.business, code: j.code, wallId: j.wallId }))
    const lines = [...delivered, ...EARLIER.filter((l) => l.on.startsWith(id))]
      .sort((a, b) => b.on.localeCompare(a.on))
      .map((l) => ({ ...l, amount: RATE }))
    const payDate = payDay(id)
    return {
      id,
      month: at(`${id}-01`).toLocaleDateString("en-US", { month: "long", year: "numeric" }),
      lines,
      total: lines.reduce((sum, l) => sum + l.amount, 0),
      payDate,
      paid: payDate <= todayIso(),
    }
  })

export const findStatement = (id: string) => statements().find((s) => s.id === id)
export const payLabel = (s: Statement) => (s.paid ? `Paid ${short(s.payDate)}` : `Pays ${short(s.payDate)}`)
export const lineDate = (l: Line) => short(l.on)
export const day = short

export const csv = (s: Statement) => {
  const rows = [
    ["Delivered", "Mark", "Brick", "Wall", "Amount"],
    ...s.lines.map((l) => [l.on, l.business, l.code, wallOf(l.wallId).name, String(l.amount)]),
    ["", "", "", "Total", String(s.total)],
  ]
  const text = rows.map((r) => r.map((c) => `"${c.replaceAll('"', '""')}"`).join(",")).join("\n")
  return `data:text/csv;charset=utf-8,${encodeURIComponent(text)}`
}
