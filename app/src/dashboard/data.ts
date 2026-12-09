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

const on = (business: string, category: string, end: string): Bloc => ({
  status: "installed",
  business,
  legal: `${business} Inc.`,
  category,
  website: `${business.toLowerCase().replace(/[^a-z]/g, "")}.ca`,
  dates: { start: "Mar 1, 2026", end, installed: "Mar 3, 2026" },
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
      a6: on("Northside Coffee", "Café", "Feb 28, 2027"),
      c6: on("Harbour Yoga", "Fitness", "Aug 31, 2026"),
      d6: on("Danforth Bakery", "Bakery", "Jan 31, 2027"),
      e6: on("Ossington Tacos", "Restaurant", "Jun 30, 2026"),
      b5: { status: "review", business: "Kensington Bikes", legal: "Kensington Bike Co.", category: "Bike shop", website: "kensingtonbikes.ca", dates: { paid: "Dec 6", due: "Dec 13", length: "6 months · from Jan 1" } },
      c5: on("Maple Leaf Dental", "Dental", "Nov 30, 2026"),
      e5: { status: "removal", business: "Harbour Yoga", legal: "Harbour Yoga Ltd.", category: "Fitness", website: "harbouryoga.ca", dates: { ended: "Dec 31, 2025", remove: "Jan 31" } },
      f5: on("Queen St Barbers", "Barber", "Feb 28, 2027"),
      a4: { status: "approved", business: "Bloor Street Books", legal: "Bloor Street Books Ltd.", category: "Bookshop", website: "bloorstreetbooks.ca", dates: { install: "Jan 1", length: "3 months" } },
      b4: on("Danforth Bakery", "Bakery", "Jan 31, 2027"),
      d4: on("Harbour Yoga", "Fitness", "Aug 31, 2026"),
      b3: on("Queen St Barbers", "Barber", "Feb 28, 2027"),
      c3: on("Northside Coffee", "Café", "Jan 15, 2027"),
      d3: on("Ossington Tacos", "Restaurant", "Jun 30, 2026"),
      e3: { status: "review", business: "Danforth Bakery", legal: "Danforth Bakery Inc.", category: "Bakery", website: "danforthbakery.ca", dates: { paid: "Dec 7", due: "Dec 14", length: "1 month · from Jan 1" } },
      a2: on("Maple Leaf Dental", "Dental", "Nov 30, 2026"),
      b2: on("Kensington Bikes", "Bike shop", "Oct 31, 2026"),
      d2: on("Northside Coffee", "Café", "Feb 28, 2027"),
      e2: on("Harbour Yoga", "Fitness", "Aug 31, 2026"),
      a1: on("Danforth Bakery", "Bakery", "Jan 31, 2027"),
      c1: on("Queen St Barbers", "Barber", "Feb 28, 2027"),
      d1: on("Maple Leaf Dental", "Dental", "Nov 30, 2026"),
      f1: on("Bloor Street Books", "Bookshop", "Apr 30, 2026"),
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
      a4: on("Ossington Tacos", "Restaurant", "Jun 30, 2026"),
      b4: on("Northside Coffee", "Café", "Feb 28, 2027"),
      e3: on("Harbour Yoga", "Fitness", "Aug 31, 2026"),
      c2: { status: "review", business: "Queen St Barbers", legal: "Queen St Barbers Inc.", category: "Barber", website: "queenstbarbers.ca", dates: { paid: "Dec 8", due: "Dec 15", length: "3 months · from Jan 1" } },
      h1: on("Danforth Bakery", "Bakery", "Jan 31, 2027"),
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
