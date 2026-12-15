import { createSignal } from "solid-js"

export type BlocStatus = "open" | "review" | "approved" | "installed" | "removal"

export type Bloc = {
  status: BlocStatus
  business?: string
  legal?: string
  category?: string
  website?: string
  // Short dates as shown, e.g. "Jan 31": paid, decision due, install, term end, remove by.
  dates?: Record<string, string>
}

export type Wall = {
  id: string
  name: string
  location: string
  photo: string | null
  colour: string
  affiliation: string
  brickWidth: number // cm
  brickHeight: number // cm
  rows: number
  perRow: number
  pattern: Pattern
  prices: { "1": number; "3": number; "6": number }
  state: "draft" | "live"
  checks: { measurements: boolean; layout: boolean }
  edited: string
  blocs: Record<string, Bloc>
}

export const PATTERNS = ["Half-brick offset", "Stacked"] as const
export type Pattern = (typeof PATTERNS)[number]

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
  review: "Awaiting approval",
  approved: "Approved, awaiting install",
  installed: "On the wall",
  removal: "Pending removal",
}

// Codes: a letter for the brick's place in its row, left to right, and the row counted from the bottom.
export const codeOf = (rank: number, index: number) => `${"abcdefghijklmnopqrstuvwxyz"[index]}${rank}`

export const blocCount = (wall: Wall) => wall.rows * wall.perRow

export const blocAt = (wall: Wall, code: string): Bloc => wall.blocs[code] ?? { status: "open" }

export const totals = (wall: Wall) => {
  const count = { open: 0, review: 0, approved: 0, installed: 0, removal: 0 }
  for (let rank = 1; rank <= wall.rows; rank++)
    for (let i = 0; i < wall.perRow; i++) count[blocAt(wall, codeOf(rank, i)).status]++
  return count
}

const fmt = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })

// An installed Bloc whose term starts on the 1st of a month in 2026 (1–12) and runs 1, 3 or 6 months.
const on = (business: string, category: string, startMonth: number, months: 1 | 3 | 6): Bloc => ({
  status: "installed",
  business,
  legal: `${business} Inc.`,
  category,
  website: `${business.toLowerCase().replace(/[^a-z]/g, "")}.ca`,
  dates: {
    start: fmt(new Date(2026, startMonth - 1, 1)),
    end: fmt(new Date(2026, startMonth - 1 + months, 0)),
    installed: fmt(new Date(2026, startMonth - 1, 3)),
  },
})

const SEED: Wall[] = [
  {
    id: "entrance-a",
    name: "Entrance wall A",
    location: "Facing the main doors",
    photo: "entrance-a.jpg",
    colour: "Navy",
    affiliation: "Toronto Maple Leafs",
    brickWidth: 60,
    brickHeight: 27,
    rows: 6,
    perRow: 6,
    pattern: "Half-brick offset",
    prices: { "1": 150, "3": 420, "6": 780 },
    state: "live",
    checks: { measurements: true, layout: true },
    edited: "Sam Lee · Mar 2, 2026",
    blocs: {
      a6: on("Northside Coffee", "Café", 9, 6),
      f6: { status: "review", business: "Roncy Flowers", legal: "Roncesvalles Flowers Ltd.", category: "Florist", website: "roncyflowers.ca", dates: { paid: "Dec 8", due: "Dec 15", length: "3 months · from Jan 1", start: "Jan 1, 2027", end: "Mar 31, 2027" } },
      a5: { status: "review", business: "Leslieville Pets", legal: "Leslieville Pet Supply Inc.", category: "Pet shop", website: "leslievillepets.ca", dates: { paid: "Dec 9", due: "Dec 16", length: "1 month · from Jan 1", start: "Jan 1, 2027", end: "Jan 31, 2027" } },
      d5: { status: "review", business: "Junction Climbing", legal: "Junction Climbing Gym Inc.", category: "Fitness", website: "junctionclimbing.ca", dates: { paid: "Dec 9", due: "Dec 16", length: "6 months · from Jan 1", start: "Jan 1, 2027", end: "Jun 30, 2027" } },
      c6: on("Harbour Yoga", "Fitness", 7, 6),
      d6: on("Danforth Bakery", "Bakery", 8, 6),
      e6: on("Ossington Tacos", "Restaurant", 12, 1),
      b5: { status: "review", business: "Kensington Bikes", legal: "Kensington Bike Co.", category: "Bike shop", website: "kensingtonbikes.ca", dates: { paid: "Dec 6", due: "Dec 13", length: "6 months · from Jan 1", start: "Jan 1, 2027", end: "Jun 30, 2027" } },
      c5: on("Maple Leaf Dental", "Dental", 10, 3),
      e5: { status: "removal", business: "Harbour Yoga", legal: "Harbour Yoga Ltd.", category: "Fitness", website: "harbouryoga.ca", dates: { ended: "Nov 30, 2026", remove: "Jan 1" } },
      e4: { status: "installed", business: "Corso Gelato", legal: "Corso Gelato Inc.", category: "Café", website: "corsogelato.ca", dates: { start: "Jan 1, 2027", end: "Mar 31, 2027", installed: "Dec 11, 2026" } },
      b6: { status: "approved", business: "Bathurst Bikes", legal: "Bathurst Bikes Ltd.", category: "Bike shop", website: "bathurstbikes.ca", dates: { install: "Feb 1", length: "3 months" } },
      f5: on("Queen St Barbers", "Barber", 9, 6),
      a4: { status: "approved", business: "Bloor Street Books", legal: "Bloor Street Books Ltd.", category: "Bookshop", website: "bloorstreetbooks.ca", dates: { install: "Jan 1", length: "3 months" } },
      b4: on("Danforth Bakery", "Bakery", 11, 3),
      d4: on("Harbour Yoga", "Fitness", 7, 6),
      b3: on("Queen St Barbers", "Barber", 12, 3),
      c3: on("Northside Coffee", "Café", 8, 6),
      d3: on("Ossington Tacos", "Restaurant", 12, 1),
      e3: { status: "review", business: "Danforth Bakery", legal: "Danforth Bakery Inc.", category: "Bakery", website: "danforthbakery.ca", dates: { paid: "Dec 7", due: "Dec 14", length: "1 month · from Jan 1", start: "Jan 1, 2027", end: "Jan 31, 2027" } },
      a2: on("Maple Leaf Dental", "Dental", 10, 3),
      b2: on("Kensington Bikes", "Bike shop", 11, 3),
      d2: on("Northside Coffee", "Café", 9, 6),
      e2: on("Harbour Yoga", "Fitness", 7, 6),
      a1: on("Danforth Bakery", "Bakery", 8, 6),
      c1: on("Queen St Barbers", "Barber", 12, 3),
      d1: on("Maple Leaf Dental", "Dental", 10, 3),
      f1: on("Bloor Street Books", "Bookshop", 12, 1),
    },
  },
  {
    id: "concourse-b",
    name: "Concourse wall B",
    location: "By the food court, level 100",
    photo: "concourse-b.jpg",
    colour: "Red",
    affiliation: "Toronto Raptors",
    brickWidth: 60,
    brickHeight: 27,
    rows: 6,
    perRow: 6,
    pattern: "Half-brick offset",
    prices: { "1": 120, "3": 330, "6": 600 },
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
    affiliation: "None",
    brickWidth: 50,
    brickHeight: 25,
    rows: 4,
    perRow: 8,
    pattern: "Stacked",
    prices: { "1": 90, "3": 240, "6": 450 },
    state: "live",
    checks: { measurements: true, layout: true },
    edited: "Sam Lee · Feb 11, 2026",
    blocs: {
      a4: on("Ossington Tacos", "Restaurant", 7, 6),
      b4: on("Northside Coffee", "Café", 9, 6),
      e3: { status: "removal", business: "Harbour Yoga", legal: "Harbour Yoga Ltd.", category: "Fitness", website: "harbouryoga.ca", dates: { ended: "Dec 31, 2026", remove: "Jan 1" } },
      f3: { status: "approved", business: "Leslieville Pets", legal: "Leslieville Pet Supply Inc.", category: "Pet shop", website: "leslievillepets.ca", dates: { install: "Jan 1", length: "1 month" } },
      b1: { status: "installed", business: "Riverdale Vet", legal: "Riverdale Vet Clinic Inc.", category: "Vet", website: "riverdalevet.ca", dates: { start: "Jan 1, 2027", end: "Jun 30, 2027", installed: "Dec 12, 2026" } },
      c2: { status: "review", business: "Queen St Barbers", legal: "Queen St Barbers Inc.", category: "Barber", website: "queenstbarbers.ca", dates: { paid: "Dec 8", due: "Dec 15", length: "3 months · from Jan 1", start: "Jan 1, 2027", end: "Mar 31, 2027" } },
      h1: on("Danforth Bakery", "Bakery", 12, 1),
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
    .filter(([c, b]) => c !== code && b.status !== "open" && b.business === wall.blocs[code]?.business)
    .map(([c]) => c)

// Puts a Bloc back as it was, for Undo.
export const restoreBloc = (wallId: string, code: string, bloc: Bloc) => {
  const wall = findWall(wallId)
  if (wall) updateWall(wallId, { blocs: { ...wall.blocs, [code]: bloc } })
}

// Approve sends it to fabrication; decline refunds in full and opens the Bloc again.
export const decide = (wall: Wall, code: string, decision: "Approved" | "Declined") => {
  const bloc = blocAt(wall, code)
  const blocs = { ...wall.blocs }
  if (decision === "Approved")
    blocs[code] = {
      ...bloc,
      status: "approved",
      dates: { install: "Jan 1", length: (bloc.dates?.length ?? "").split(" · ")[0] },
    }
  else delete blocs[code]
  updateWall(wall.id, { blocs })
}
