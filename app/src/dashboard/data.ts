import { createSignal } from "solid-js"
import { cutoff, installDay as fabInstallDay } from "../fabricator/data"

export type BlocStatus = "open" | "closed" | "awaiting" | "changes" | "approved" | "scheduled" | "on-wall"

export type Bloc = {
  status: BlocStatus
  business?: string
  legal?: string
  category?: string
  website?: string
  term?: string // the term's name, as booked
  note?: string // the venue's note when it asked for changes
  // Short dates as shown, e.g. "Jan 31": pre-authorised, decision due, install day, term start and end, new logo by.
  dates?: Record<string, string>
}

// A term the venue offers on one wall: its name, how many months it runs, its price.
export type Term = { id: number; name: string; months: number; price: number }

export type Wall = {
  id: string
  name: string
  location: string
  photo: string | null
  colour: string
  logoColour: string // every logo on this wall is printed in it
  affiliation: string
  brickWidth: number // cm
  brickHeight: number // cm
  rows: number
  perRow: number
  terms: Term[]
  perks: string[] // each up to PERK_MAX characters
  state: "draft" | "live"
  checks: { measurements: boolean; layout: boolean }
  edited: string
  blocs: Record<string, Bloc>
}

let termId = 0
// Every new wall starts with these three.
export const defaultTerms = (scale = 1): Term[] => [
  { id: ++termId, name: "Full season", months: 7, price: Math.round(1000 * scale) },
  { id: ++termId, name: "Annual", months: 12, price: Math.round(1800 * scale) },
  { id: ++termId, name: "Three years", months: 36, price: Math.round(3200 * scale) },
]
export const newTermId = () => ++termId

export const PERK_MAX = 60

export const COLOURS: Record<string, string> = {
  Navy: "#13294B",
  Red: "#B4202A",
  Black: "#111111",
  White: "#FFFFFF",
  "Concrete grey": "#9A9A96",
}

export const AFFILIATIONS = ["None", "Toronto Maple Leafs", "Toronto Raptors", "Toronto Blue Jays", "Toronto FC"]

export const STATUS_LABEL: Record<BlocStatus, string> = {
  open: "Open",
  closed: "Closed",
  awaiting: "Awaiting approval",
  changes: "Changes requested",
  approved: "Approved",
  scheduled: "Scheduled",
  "on-wall": "On the wall",
}

export const STATUSES = Object.keys(STATUS_LABEL) as BlocStatus[]

// Codes: a letter for the brick's place in its row, left to right, and the row counted from the bottom.
export const codeOf = (rank: number, index: number) => `${"abcdefghijklmnopqrstuvwxyz"[index]}${rank}`

export const blocCount = (wall: Wall) => wall.rows * wall.perRow

export const blocAt = (wall: Wall, code: string): Bloc => wall.blocs[code] ?? { status: "open" }

export const totals = (wall: Wall) => {
  const count = Object.fromEntries(STATUSES.map((s) => [s, 0])) as Record<BlocStatus, number>
  for (let rank = 1; rank <= wall.rows; rank++)
    for (let i = 0; i < wall.perRow; i++) count[blocAt(wall, codeOf(rank, i)).status]++
  return count
}

// ---------- Install day ----------

// The venue's one install day a month, taken from the fabricator's schedule so both panels agree.
const NEXT = new Date(`${fabInstallDay("Ford Performance Centre", 0)}T00:00`)
export const [installDay, setInstallDay] = createSignal(NEXT.getDate())

export const ordinal = (n: number) => `${n}${n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th"}`

const short = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" })
const fmt = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })

// The first install day a logo approved today still makes, after the fabricator's cutoff, e.g. "Jan 20".
export const nextInstall = () => {
  const now = new Date()
  for (let i = 0; ; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() + i, installDay())
    if (d.getTime() - cutoff() * 86400000 >= now.getTime()) return short(d)
  }
}

// The seed's install day `k` months from the next one (0 = next, -1 = the last one).
const installOn = (k: number) => new Date(NEXT.getFullYear(), NEXT.getMonth() + k, NEXT.getDate())

const TERM_MONTHS: Record<string, number> = { "Full season": 7, Annual: 12, "Three years": 36 }
type TermName = keyof typeof TERM_MONTHS

// A term's start and end, both on install days.
const span = (k: number, term: TermName) => ({ start: fmt(installOn(k)), end: fmt(installOn(k + TERM_MONTHS[term])) })

const details = (business: string, category: string) => ({
  business,
  legal: `${business} Inc.`,
  category,
  website: `${business.toLowerCase().replace(/[^a-z]/g, "")}.ca`,
})

// A Bloc On the wall since the install day `ago` months before the next one.
const on = (business: string, category: string, ago: number, term: TermName): Bloc => ({
  status: "on-wall",
  ...details(business, category),
  term,
  dates: { ...span(-ago, term), up: fmt(installOn(-ago)) },
})

// A Bloc whose term starts on install day `k` (0 = next).
const booked = (status: BlocStatus, business: string, category: string, k: number, term: TermName, dates: Record<string, string> = {}): Bloc => ({
  status,
  ...details(business, category),
  term,
  dates: { ...span(k, term), install: short(installOn(k)), ...dates },
})

const SEED: Wall[] = [
  {
    id: "entrance-a",
    name: "Entrance wall A",
    location: "Facing the main doors",
    photo: "entrance-a.jpg",
    colour: "Navy",
    logoColour: "White",
    affiliation: "Toronto Maple Leafs",
    brickWidth: 60,
    brickHeight: 27,
    rows: 6,
    perRow: 6,
    terms: defaultTerms(),
    perks: ["Two tickets to a Leafs practice", "Seen by every family walking in"],
    state: "live",
    checks: { measurements: true, layout: true },
    edited: "Sam Lee · Mar 2, 2026",
    blocs: {
      a6: on("Northside Coffee", "Café", 4, "Full season"),
      f6: booked("awaiting", "Roncy Flowers", "Florist", 1, "Annual", { paid: "Dec 8", due: "Dec 15" }),
      a5: booked("awaiting", "Leslieville Pets", "Pet shop", 1, "Full season", { paid: "Dec 9", due: "Dec 16" }),
      d5: booked("awaiting", "Junction Climbing", "Fitness", 1, "Three years", { paid: "Dec 9", due: "Dec 16" }),
      c6: on("Harbour Yoga", "Fitness", 6, "Full season"),
      d6: on("Danforth Bakery", "Bakery", 5, "Full season"),
      e6: on("Ossington Tacos", "Restaurant", 1, "Annual"),
      b5: booked("awaiting", "Kensington Bikes", "Bike shop", 1, "Annual", { paid: "Dec 6", due: "Dec 13" }),
      c5: on("Maple Leaf Dental", "Dental", 3, "Annual"),
      // Its term ends on the next install day.
      e5: on("Harbour Yoga", "Fitness", 7, "Full season"),
      b1: booked("scheduled", "Corso Gelato", "Café", 0, "Annual"),
      b6: booked("approved", "Bathurst Bikes", "Bike shop", 1, "Annual"),
      f5: on("Queen St Barbers", "Barber", 4, "Full season"),
      a4: booked("scheduled", "Bloor Street Books", "Bookshop", 0, "Annual"),
      c4: {
        ...booked("changes", "Annex Comics", "Comic shop", 1, "Full season", { paid: "Dec 5", by: "Dec 19" }),
        note: "The lettering is too thin to read at brick size. Could you send a bolder version?",
      },
      b4: on("Danforth Bakery", "Bakery", 2, "Annual"),
      d4: on("Harbour Yoga", "Fitness", 6, "Full season"),
      b3: on("Queen St Barbers", "Barber", 1, "Annual"),
      c3: on("Northside Coffee", "Café", 5, "Full season"),
      d3: on("Ossington Tacos", "Restaurant", 1, "Annual"),
      e3: booked("awaiting", "Danforth Bakery", "Bakery", 1, "Full season", { paid: "Dec 7", due: "Dec 14" }),
      a2: on("Maple Leaf Dental", "Dental", 3, "Annual"),
      b2: on("Kensington Bikes", "Bike shop", 2, "Annual"),
      d2: on("Northside Coffee", "Café", 4, "Full season"),
      e2: on("Harbour Yoga", "Fitness", 6, "Full season"),
      a1: on("Danforth Bakery", "Bakery", 5, "Full season"),
      c1: on("Queen St Barbers", "Barber", 1, "Annual"),
      d1: on("Maple Leaf Dental", "Dental", 3, "Three years"),
      f1: on("Bloor Street Books", "Bookshop", 1, "Three years"),
    },
  },
  {
    id: "concourse-b",
    name: "Concourse wall B",
    location: "By the food court, level 100",
    photo: "concourse-b.jpg",
    colour: "Red",
    logoColour: "White",
    affiliation: "Toronto Raptors",
    brickWidth: 60,
    brickHeight: 27,
    rows: 6,
    perRow: 6,
    terms: defaultTerms(),
    perks: [],
    state: "draft",
    checks: { measurements: true, layout: false },
    edited: "Sam Lee · Dec 8, 2026",
    blocs: {},
  },
  {
    id: "upper-c",
    name: "Upper deck wall C",
    location: "Section 500, north stairs",
    photo: "upper-c.jpg",
    colour: "Concrete grey",
    logoColour: "Black",
    affiliation: "None",
    brickWidth: 50,
    brickHeight: 25,
    rows: 4,
    perRow: 8,
    terms: defaultTerms(0.6),
    perks: ["Invitation to the season opening gala", "Two tickets to a home game", "Meet the team at a supporters night"],
    state: "live",
    checks: { measurements: true, layout: true },
    edited: "Sam Lee · Feb 11, 2026",
    blocs: {
      a4: on("Ossington Tacos", "Restaurant", 6, "Full season"),
      b4: on("Northside Coffee", "Café", 4, "Full season"),
      // A sign hangs over it.
      h4: { status: "closed" },
      // Its term ends on the next install day.
      e3: on("Harbour Yoga", "Fitness", 7, "Full season"),
      f3: booked("scheduled", "Leslieville Pets", "Pet shop", 0, "Full season"),
      b1: booked("scheduled", "Riverdale Vet", "Vet", 0, "Full season"),
      c2: booked("awaiting", "Queen St Barbers", "Barber", 1, "Annual", { paid: "Dec 8", due: "Dec 15" }),
      h1: on("Danforth Bakery", "Bakery", 1, "Annual"),
    },
  },
]

export const [walls, setWalls] = createSignal<Wall[]>(SEED)

export const findWall = (id: string) => walls().find((w) => w.id === id)

export const updateWall = (id: string, patch: Partial<Wall>) =>
  setWalls((ws) => ws.map((w) => (w.id === id ? { ...w, ...patch } : w)))

export const today = () => new Date().toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })

export const slug = (name: string) =>
  `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "wall"}-${Date.now().toString(36)}`

// ---------- Review ----------

// Other Blocs this business already has on the same wall.
export const sameBusiness = (wall: Wall, code: string) =>
  Object.entries(wall.blocs)
    .filter(([c, b]) => c !== code && b.business && b.business === wall.blocs[code]?.business)
    .map(([c]) => c)

// Puts a Bloc back as it was, for Undo.
export const restoreBloc = (wallId: string, code: string, bloc: Bloc) => {
  const wall = findWall(wallId)
  if (wall) updateWall(wallId, { blocs: { ...wall.blocs, [code]: bloc } })
}

// Approve charges the pre-authorised payment and waits for its batch. Asking for changes keeps the
// supporter on the Bloc with a note. Declining releases the payment and opens the Bloc again.
export type Decision = "Approved" | "Changes requested" | "Declined"
export const decide = (wall: Wall, code: string, decision: Decision, note = "") => {
  const bloc = blocAt(wall, code)
  const blocs = { ...wall.blocs }
  if (decision === "Approved") blocs[code] = { ...bloc, status: "approved", dates: { ...bloc.dates, install: nextInstall() } }
  else if (decision === "Changes requested") {
    const by = new Date(Date.now() + 7 * 86400000).toLocaleDateString("en-US", { month: "short", day: "numeric" })
    blocs[code] = { ...bloc, status: "changes", note, dates: { ...bloc.dates, by } }
  } else delete blocs[code]
  updateWall(wall.id, { blocs })
}

// Closing takes a Bloc out of use; Blocparty offers any supporter on it another Bloc. Reopening makes it Open.
export const setClosed = (wall: Wall, code: string, closed: boolean) => {
  const blocs = { ...wall.blocs }
  if (closed) blocs[code] = { status: "closed" }
  else delete blocs[code]
  updateWall(wall.id, { blocs })
}
