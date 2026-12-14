import { jobs, todayIso, wallOf, type Job } from "./data"

// Made-up rates: Blocparty pays per finished job, once a month on the 1st, for last month's jobs.
export const RATE = { install: 45, remove: 25 } as const
export const BANK = "RBC ····2290"

type Line = { on: string; kind: Job["kind"]; business: string; code: string; wallId: string }

// Jobs from before this prototype's job list.
const EARLIER: Line[] = [
  { on: "2026-09-08", kind: "install", business: "Cabbagetown Cycles", code: "a3", wallId: "north-concourse" },
  { on: "2026-09-17", kind: "install", business: "Riverdale Books", code: "b1", wallId: "entrance-a" },
  { on: "2026-09-29", kind: "remove", business: "Corktown Coffee", code: "c4", wallId: "upper-c" },
  { on: "2026-10-03", kind: "install", business: "Little Italy Gelato", code: "d2", wallId: "north-concourse" },
  { on: "2026-10-11", kind: "install", business: "Bloorcourt Barbers", code: "e1", wallId: "entrance-a" },
  { on: "2026-10-19", kind: "remove", business: "Cabbagetown Cycles", code: "a3", wallId: "north-concourse" },
  { on: "2026-10-27", kind: "install", business: "Distillery Candles", code: "f2", wallId: "upper-c" },
  { on: "2026-11-05", kind: "install", business: "Queen West Vinyl", code: "b4", wallId: "north-concourse" },
  { on: "2026-11-12", kind: "install", business: "Annex Ramen", code: "c2", wallId: "entrance-a" },
  { on: "2026-11-14", kind: "remove", business: "Parkdale Print", code: "d1", wallId: "upper-c" },
  { on: "2026-11-21", kind: "install", business: "Dundas Dental", code: "e3", wallId: "north-concourse" },
  { on: "2026-11-26", kind: "install", business: "Liberty Pilates", code: "a2", wallId: "upper-c" },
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

// One statement per month: jobs finished here (live, so marking one done shows up) plus earlier ones.
export const statements = (): Statement[] =>
  MONTHS.map((id) => {
    const finished = jobs()
      .filter((j) => j.done?.on.startsWith(id))
      .map((j) => ({ on: j.done!.on, kind: j.kind, business: j.business, code: j.code, wallId: j.wallId }))
    const lines = [...finished, ...EARLIER.filter((l) => l.on.startsWith(id))]
      .sort((a, b) => b.on.localeCompare(a.on))
      .map((l) => ({ ...l, amount: RATE[l.kind] }))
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
    ["Date", "Job", "Brick", "Wall", "Type", "Amount"],
    ...s.lines.map((l) => [l.on, l.business, l.code, wallOf(l.wallId).name, l.kind, String(l.amount)]),
    ["", "", "", "", "Total", String(s.total)],
  ]
  const text = rows.map((r) => r.map((c) => `"${c.replaceAll('"', '""')}"`).join(",")).join("\n")
  return `data:text/csv;charset=utf-8,${encodeURIComponent(text)}`
}
