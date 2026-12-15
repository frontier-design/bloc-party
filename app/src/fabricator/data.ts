import { createSignal } from "solid-js"

// The fabricator's side: marks to print for every venue they serve, handed over on each venue's delivery day.
// Blocparty installs and removes them; the fabricator never works at the wall.

export type FabWall = {
  id: string
  name: string
  venue: string
  location: string
  colour: string
  brickWidth: number // cm
  brickHeight: number // cm
  rows: number
  perRow: number
  offset: boolean
  // Marks delivered before this job list.
  up: { code: string; business: string; on: string }[]
}

export type Job = {
  id: string
  wallId: string
  code: string
  business: string
  due: string // the venue's delivery day, yyyy-mm-dd
  printed?: string
  delivered?: string
  problem?: string
}

const WALLS: FabWall[] = [
  {
    id: "north-concourse",
    name: "North concourse wall",
    venue: "Rogers Centre",
    location: "Gate 5",
    colour: "White",
    brickWidth: 50,
    brickHeight: 25,
    rows: 5,
    perRow: 6,
    offset: true,
    up: [
      { code: "a1", business: "Queen West Records", on: "2026-10-02" },
      { code: "c1", business: "Parkdale Pizza", on: "2026-10-02" },
      { code: "e2", business: "Liberty Gym", on: "2026-11-04" },
      { code: "b4", business: "Trinity Dental", on: "2026-09-12" },
      { code: "f5", business: "Annex Comics", on: "2026-11-04" },
    ],
  },
  {
    id: "entrance-a",
    name: "Entrance wall A",
    venue: "Ford Performance Centre",
    location: "Facing the main doors",
    colour: "Navy",
    brickWidth: 60,
    brickHeight: 27,
    rows: 6,
    perRow: 6,
    offset: true,
    up: [
      { code: "b1", business: "Dundas Dry Cleaning", on: "2026-09-20" },
      { code: "d2", business: "Corso Gelato", on: "2026-10-15" },
      { code: "f4", business: "Riverdale Vet", on: "2026-11-01" },
      { code: "c6", business: "Bathurst Bikes", on: "2026-10-15" },
    ],
  },
  {
    id: "upper-c",
    name: "Upper deck wall C",
    venue: "Ford Performance Centre",
    location: "Section 500, north stairs",
    colour: "Concrete grey",
    brickWidth: 50,
    brickHeight: 25,
    rows: 4,
    perRow: 8,
    offset: false,
    up: [
      { code: "a2", business: "Midtown Optical", on: "2026-10-09" },
      { code: "d1", business: "Cabbagetown Cafe", on: "2026-11-12" },
      { code: "g4", business: "Little Italy Wines", on: "2026-09-28" },
    ],
  },
  {
    id: "south-gate",
    name: "South gate wall",
    venue: "Rogers Centre",
    location: "Gate 9 ramp",
    colour: "Black",
    brickWidth: 50,
    brickHeight: 25,
    rows: 5,
    perRow: 7,
    offset: true,
    up: [
      { code: "c4", business: "Gerrard Noodles", on: "2026-07-08" },
      { code: "a5", business: "Yonge Street Shoes", on: "2026-11-09" },
      { code: "g2", business: "Kensington Cheese", on: "2026-10-07" },
    ],
  },
  {
    id: "galleria",
    name: "Galleria wall",
    venue: "Scotiabank Arena",
    location: "Galleria, by the Bay St doors",
    colour: "White",
    brickWidth: 60,
    brickHeight: 30,
    rows: 5,
    perRow: 8,
    offset: true,
    up: [
      { code: "f4", business: "Bay St Optics", on: "2026-06-18" },
      { code: "b5", business: "King West Tailors", on: "2026-11-19" },
      { code: "e1", business: "Distillery Candles", on: "2026-10-20" },
      { code: "h2", business: "Union Station Coffee", on: "2026-09-19" },
    ],
  },
  {
    id: "upper-bowl",
    name: "Upper bowl wall",
    venue: "Scotiabank Arena",
    location: "Section 300, east",
    colour: "Red",
    brickWidth: 50,
    brickHeight: 25,
    rows: 4,
    perRow: 6,
    offset: false,
    up: [
      { code: "e1", business: "Front St Fitness", on: "2026-07-18" },
      { code: "c4", business: "Leaside Hardware", on: "2026-11-19" },
    ],
  },
]


export const wallOf = (id: string) => WALLS.find((w) => w.id === id)!

// Each venue takes one delivery a month, always on the same day; every job there is due on it.
const DELIVERY_DAY: Record<string, number> = { "Rogers Centre": 10, "Ford Performance Centre": 1, "Scotiabank Arena": 20 }
export const deliveryDay = (venue: string) => DELIVERY_DAY[venue]
export const ordinal = (n: number) => `${n}${n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th"}`
export const deliveryOn = (wallId: string, month: string) => `${month}-${String(DELIVERY_DAY[wallOf(wallId).venue]).padStart(2, "0")}`

// Compact rows: id, wall, code, business, delivery month, then printed date, delivered, or a problem.
type Row = [string, string, string, string, string, { printed?: string; delivered?: true; problem?: string }?]
const ROWS: Row[] = [
  // Ford Performance Centre, the 1st
  ["7", "entrance-a", "c3", "Northside Coffee", "2026-12", { printed: "2026-11-27", delivered: true }],
  ["8", "upper-c", "h1", "Danforth Bakery", "2026-12", { printed: "2026-11-29", delivered: true }],
  ["5", "entrance-a", "a4", "Bloor Street Books", "2027-01"],
  ["6", "upper-c", "f3", "Leslieville Pets", "2027-01"],
  ["12", "entrance-a", "e4", "Corso Gelato", "2027-01", { printed: "2026-12-11" }],
  ["13", "upper-c", "b1", "Riverdale Vet", "2027-01", { printed: "2026-12-12" }],
  ["14", "entrance-a", "b6", "Bathurst Bikes", "2027-02"],
  // Rogers Centre, the 10th
  ["9", "north-concourse", "f1", "Ossington Tacos", "2026-11", { printed: "2026-11-06", delivered: true }],
  ["15", "south-gate", "d1", "Roncesvalles Deli", "2026-12", { problem: "Print file problem" }],
  ["16", "north-concourse", "c2", "Parkdale Print", "2026-12", { printed: "2026-12-08" }],
  ["17", "south-gate", "b3", "Trinity Bellwoods Tea", "2026-12", { printed: "2026-12-09" }],
  ["2", "north-concourse", "b2", "Roncy Flowers", "2027-01"],
  ["3", "north-concourse", "d3", "Junction Climbing", "2027-01"],
  ["18", "south-gate", "a1", "St. Lawrence Cheese", "2027-01"],
  ["20", "north-concourse", "a3", "Corktown Cycles", "2027-02"],
  // Scotiabank Arena, the 20th
  ["22", "galleria", "d3", "Chinatown Tea", "2026-12", { printed: "2026-12-13" }],
  ["23", "galleria", "a2", "Yorkville Florist", "2026-12"],
  ["24", "galleria", "c1", "Spadina Dumplings", "2026-12"],
  ["26", "upper-bowl", "b2", "Leslie St Brewing", "2026-12"],
  ["27", "galleria", "h5", "Harbourfront Kayak", "2027-01"],
  ["29", "upper-bowl", "a3", "Danforth Music", "2027-01"],
  ["30", "galleria", "g1", "Queen St Barbers", "2027-02"],
]

const SEED: Job[] = ROWS.map(([id, wallId, code, business, month, extra]) => {
  const due = deliveryOn(wallId, month)
  return {
    id,
    wallId,
    code,
    business,
    due,
    ...(extra?.printed ? { printed: extra.printed } : {}),
    ...(extra?.delivered ? { delivered: due } : {}),
    ...(extra?.problem ? { problem: extra.problem } : {}),
  }
})

export const [jobs, setJobs] = createSignal<Job[]>(SEED)

export const findJob = (id: string) => jobs().find((j) => j.id === id)

export const updateJob = (id: string, patch: Partial<Job>) =>
  setJobs((list) => list.map((j) => (j.id === id ? { ...j, ...patch } : j)))

// Hands a venue's whole delivery over; Blocparty installs from there.
export const markDelivered = (ids: string[], on: string | undefined) =>
  setJobs((list) => list.map((j) => (ids.includes(j.id) ? { ...j, delivered: on } : j)))

const at = (iso: string) => new Date(`${iso}T00:00`)
export const short = (iso: string) => at(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" })
export const todayIso = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}
export const overdue = (job: Job) => !job.delivered && job.due < todayIso()

// Jobs not yet delivered, one group per wall: the most urgent wall first, the most urgent job first within it.
export const visits = () => {
  const todo = jobs()
    .filter((j) => !j.delivered)
    .sort((a, b) => a.due.localeCompare(b.due) || Number(!!a.printed) - Number(!!b.printed))
  const order: string[] = []
  for (const j of todo) if (!order.includes(j.wallId)) order.push(j.wallId)
  return order.map((id) => ({ wall: wallOf(id), jobs: todo.filter((j) => j.wallId === id) }))
}

// Every brick on a wall is one of these to the fabricator.
export type BlocStatus = "print" | "printed" | "delivered" | "open"
export type Bloc = { status: BlocStatus; business?: string; job?: Job; on?: string }

export const STATUS_LABEL: Record<BlocStatus, string> = {
  print: "To print",
  printed: "Printed",
  delivered: "Delivered",
  open: "Open",
}

export const statusOfJob = (j: Job): BlocStatus => (j.delivered ? "delivered" : j.printed ? "printed" : "print")

// The latest job on a brick wins; otherwise whatever was delivered before.
export const blocAt = (wall: FabWall, code: string): Bloc => {
  const here = jobs().filter((j) => j.wallId === wall.id && j.code === code)
  const job = here.find((j) => !j.delivered) ?? here.sort((a, b) => b.due.localeCompare(a.due))[0]
  if (job) return { status: statusOfJob(job), business: job.business, job, on: job.delivered ?? job.printed }
  const up = wall.up.find((u) => u.code === code)
  return up ? { status: "delivered", business: up.business, on: up.on } : { status: "open" }
}

export const codeAt = (wall: FabWall, r: number, i: number) => `${"abcdefghijklmnopqrstuvwxyz"[i]}${wall.rows - r}`

// Every wall, the most urgent first; walls with nothing to do go last.
export const wallsByUrgency = () => {
  const busy = visits().map((v) => v.wall)
  return [...busy, ...WALLS.filter((w) => !busy.includes(w))]
}

export const todoOn = (wallId: string) => visits().find((v) => v.wall.id === wallId)?.jobs ?? []

export const venuesWithWalls = () => {
  const walls = wallsByUrgency()
  return [...new Set(walls.map((w) => w.venue))].map((name) => ({ name, walls: walls.filter((w) => w.venue === name) }))
}

// A delivery is one venue's monthly batch: every mark due on its day, across its walls.
export type Delivery = { key: string; due: string; venue: string; jobs: Job[]; todo: Job[]; printed: number; delivered: boolean; late: boolean }
export const deliveries = (): Delivery[] => {
  const all = [...jobs()].sort((a, b) => a.due.localeCompare(b.due))
  const keys = [...new Set(all.map((j) => `${j.due}|${wallOf(j.wallId).venue}`))]
  return keys.map((key) => {
    const [due, venue] = key.split("|")
    const list = all.filter((j) => j.due === due && wallOf(j.wallId).venue === venue)
    const todo = list.filter((j) => !j.delivered)
    const delivered = todo.length === 0
    return { key, due, venue, jobs: list, todo, printed: list.filter((j) => j.printed).length, delivered, late: !delivered && due < todayIso() }
  })
}
