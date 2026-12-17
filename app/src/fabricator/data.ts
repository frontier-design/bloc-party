import { createSignal } from "solid-js"

// The fabricator's side: every venue they serve, one install day a month each. On the cutoff date the venue's
// approved logos are released as one batch; the fabricator downloads it (which confirms it), installs the logos
// and takes down ended ones on the install day, then takes one wall photo per wall.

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
  // Logos on the wall from before this prototype. `ends`: the term ends on the venue's next install day.
  up: { code: string; business: string; on: string; ends?: true }[]
}

export type Job = {
  id: string
  wallId: string
  code: string
  business: string
  due: string // the install day it goes up on, yyyy-mm-dd
  installed?: string
  photo?: string // its install photo: this bloc's crop of the wall photo
  problem?: string
}

// A logo whose term ends on an install day: the fabricator takes it down then.
export type Removal = { id: string; wallId: string; code: string; business: string; due: string; removed?: string }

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
    up: [
      { code: "a1", business: "Queen West Records", on: "2026-01-02", ends: true },
      { code: "c1", business: "Parkdale Pizza", on: "2026-01-02", ends: true },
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
    up: [
      { code: "b1", business: "Dundas Dry Cleaning", on: "2025-12-20", ends: true },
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
    up: [
      { code: "c4", business: "Gerrard Noodles", on: "2026-07-08", ends: true },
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
    up: [
      { code: "f4", business: "Bay St Optics", on: "2026-06-18", ends: true },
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
    up: [
      { code: "e1", business: "Front St Fitness", on: "2026-07-18" },
      { code: "c4", business: "Leaside Hardware", on: "2026-11-19" },
    ],
  },
]

export const wallOf = (id: string) => WALLS.find((w) => w.id === id)!

const at = (iso: string) => new Date(`${iso}T00:00`)
const isoOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
export const short = (iso: string) => at(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" })
export const todayIso = () => isoOf(new Date())
export const addDays = (iso: string, n: number) => {
  const d = at(iso)
  d.setDate(d.getDate() + n)
  return isoOf(d)
}

// Each venue has one install day a month. The seed sits relative to today so the prototype always shows the same
// picture: Ford's batch released and confirmed, Rogers' released and waiting to be downloaded, Scotiabank's not yet released.
const NEXT_INSTALL_IN: Record<string, number> = { "Ford Performance Centre": 3, "Rogers Centre": 5, "Scotiabank Arena": 12 }
// The venue's install day `k` months from its next one (0 = next, -1 = the last one).
export const installDay = (venue: string, k: number) => {
  const next = at(addDays(todayIso(), NEXT_INSTALL_IN[venue]))
  return k === 0 ? isoOf(next) : isoOf(new Date(next.getFullYear(), next.getMonth() + k, Math.min(next.getDate(), 28)))
}

// Days before each install day a logo must be approved to make its batch; set by the fabricator.
export const [cutoff, setCutoff] = createSignal(7)
export const cutoffOn = (due: string) => addDays(due, -cutoff())
// Before its cutoff date the fabricator sees nothing for an install day.
export const released = (due: string) => cutoffOn(due) <= todayIso()

// Compact rows: id, wall, code, business, which install day (0 = next), then installed or a problem.
type Row = [string, string, string, string, number, { installed?: true; problem?: string }?]
const ROWS: Row[] = [
  // Ford Performance Centre
  ["7", "entrance-a", "c3", "Northside Coffee", -1, { installed: true }],
  ["8", "upper-c", "h1", "Danforth Bakery", -1, { installed: true }],
  ["5", "entrance-a", "a4", "Bloor Street Books", 0],
  ["6", "upper-c", "f3", "Leslieville Pets", 0],
  ["12", "entrance-a", "b1", "Corso Gelato", 0],
  ["13", "upper-c", "b1", "Riverdale Vet", 0],
  ["14", "entrance-a", "b6", "Bathurst Bikes", 1],
  // Rogers Centre
  ["9", "north-concourse", "f1", "Ossington Tacos", -1, { installed: true }],
  ["15", "south-gate", "d1", "Roncesvalles Deli", 0, { problem: "Logo file won't print" }],
  ["16", "north-concourse", "c1", "Parkdale Print", 0],
  ["17", "south-gate", "b3", "Trinity Bellwoods Tea", 0],
  ["2", "north-concourse", "b2", "Roncy Flowers", 0],
  ["3", "north-concourse", "d3", "Junction Climbing", 0],
  ["18", "south-gate", "a1", "St. Lawrence Cheese", 1],
  ["20", "north-concourse", "a3", "Corktown Cycles", 1],
  // Scotiabank Arena
  ["22", "galleria", "d3", "Chinatown Tea", 0],
  ["23", "galleria", "a2", "Yorkville Florist", 0],
  ["24", "galleria", "c1", "Spadina Dumplings", 0],
  ["26", "upper-bowl", "b2", "Leslie St Brewing", 0],
  ["27", "galleria", "h5", "Harbourfront Kayak", 1],
  ["29", "upper-bowl", "a3", "Danforth Music", 1],
  ["30", "galleria", "g1", "Queen St Barbers", 1],
]

const SEED: Job[] = ROWS.map(([id, wallId, code, business, k, extra]) => {
  const due = installDay(wallOf(wallId).venue, k)
  return {
    id,
    wallId,
    code,
    business,
    due,
    ...(extra?.installed ? { installed: due } : {}),
    ...(extra?.problem ? { problem: extra.problem } : {}),
  }
})

export const [jobs, setJobs] = createSignal<Job[]>(SEED)
export const findJob = (id: string) => jobs().find((j) => j.id === id)
export const updateJob = (id: string, patch: Partial<Job>) =>
  setJobs((list) => list.map((j) => (j.id === id ? { ...j, ...patch } : j)))

export const [removals, setRemovals] = createSignal<Removal[]>(
  WALLS.flatMap((w) =>
    w.up.filter((u) => u.ends).map((u) => ({ id: `${w.id}/${u.code}`, wallId: w.id, code: u.code, business: u.business, due: installDay(w.venue, 0) })),
  ),
)

// A batch: one venue's install day, the logos to install and the logos to take down.
const batchKey = (venue: string, due: string) => `${venue}|${due}`
// Batches the fabricator has downloaded, so confirmed. Ford's next one already is.
export const [confirmed, setConfirmed] = createSignal<string[]>([batchKey("Ford Performance Centre", installDay("Ford Performance Centre", 0))])
export const confirmBatch = (key: string) => setConfirmed((list) => (list.includes(key) ? list : [...list, key]))

export type Batch = {
  key: string
  venue: string
  due: string
  released: boolean
  confirmed: boolean
  installs: Job[]
  removals: Removal[]
  done: boolean
}

export const batches = (): Batch[] => {
  const venueOf = (x: { wallId: string }) => wallOf(x.wallId).venue
  const items = [...jobs(), ...removals()]
  const keys = [...new Set(items.map((x) => batchKey(venueOf(x), x.due)))].sort((a, b) => a.split("|")[1].localeCompare(b.split("|")[1]))
  return keys.map((key) => {
    const [venue, due] = key.split("|")
    const installs = jobs().filter((j) => batchKey(venueOf(j), j.due) === key)
    const out = removals().filter((r) => batchKey(venueOf(r), r.due) === key)
    return {
      key,
      venue,
      due,
      released: released(due),
      confirmed: confirmed().includes(key),
      installs,
      removals: out,
      done: installs.every((j) => j.installed) && out.every((r) => r.removed),
    }
  })
}

// A venue's next install day still to do: its batch, released or not.
export const nextBatch = (venue: string) => batches().find((b) => b.venue === venue && !b.done)
// The released batch on a wall, with only that wall's logos.
export const wallBatch = (wallId: string) => {
  const b = nextBatch(wallOf(wallId).venue)
  if (!b?.released) return undefined
  const installs = b.installs.filter((j) => j.wallId === wallId && !j.installed)
  const out = b.removals.filter((r) => r.wallId === wallId && !r.removed)
  return installs.length || out.length ? { ...b, installs, removals: out } : undefined
}

const visible = (j: Job) => released(j.due)
const isConfirmed = (j: Job) => confirmed().includes(batchKey(wallOf(j.wallId).venue, j.due))

// Every bloc on a wall is one of these to the fabricator, with the names every side uses.
export type BlocStatus = "open" | "approved" | "scheduled" | "on-wall"
export const STATUS_LABEL: Record<BlocStatus, string> = {
  open: "Open",
  approved: "Approved",
  scheduled: "Scheduled",
  "on-wall": "On the wall",
}
export const jobStatus = (j: Job): BlocStatus => (j.installed ? "on-wall" : isConfirmed(j) ? "scheduled" : "approved")

export type Bloc = {
  status: BlocStatus
  business?: string
  job?: Job
  on?: string
  // The logo on the wall now, coming down on an install day (with a released batch).
  comesDown?: Removal
}

// The logo going up next wins; otherwise whatever is on the wall.
export const blocAt = (wall: FabWall, code: string): Bloc => {
  const here = jobs().filter((j) => j.wallId === wall.id && j.code === code && visible(j))
  const down = removals().find((r) => r.wallId === wall.id && r.code === code && released(r.due))
  const comesDown = down && !down.removed ? down : undefined
  const next = here.filter((j) => !j.installed).sort((a, b) => a.due.localeCompare(b.due))[0]
  if (next) return { status: jobStatus(next), business: next.business, job: next, comesDown }
  const last = here.filter((j) => j.installed).sort((a, b) => b.installed!.localeCompare(a.installed!))[0]
  if (last) return { status: "on-wall", business: last.business, job: last, on: last.installed }
  const up = wall.up.find((u) => u.code === code)
  if (up && !down?.removed) return { status: "on-wall", business: up.business, on: up.on, comesDown }
  return { status: "open" }
}

export const codeAt = (wall: FabWall, r: number, i: number) => `${"abcdefghijklmnopqrstuvwxyz"[i]}${wall.rows - r}`
// Where a bloc sits on its wall, as fractions of the whole wall (the wall photo is matched against this).
export const brickBox = (wall: FabWall, code: string) => {
  const gap = wall.brickWidth * 0.08
  const unitW = wall.brickWidth + gap
  const unitH = wall.brickHeight + gap
  const W = wall.perRow * unitW + unitW / 2 - gap
  const H = wall.rows * unitH - gap
  const i = code.charCodeAt(0) - 97
  const r = wall.rows - Number(code.slice(1))
  return { x: (i * unitW + (r % 2 === 1 ? unitW / 2 : 0)) / W, y: (r * unitH) / H, w: wall.brickWidth / W, h: wall.brickHeight / H }
}

// Venues with their walls: the soonest install day first.
export const venuesWithWalls = () => {
  const names = [...new Set(WALLS.map((w) => w.venue))]
  const when = (v: string) => nextBatch(v)?.due ?? "9999"
  return names.sort((a, b) => when(a).localeCompare(when(b))).map((name) => ({ name, walls: WALLS.filter((w) => w.venue === name) }))
}
