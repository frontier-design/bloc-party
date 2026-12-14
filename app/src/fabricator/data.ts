import { createSignal } from "solid-js"

// The fabricator's side: marks to put on bricks and marks to take off, across every venue they serve.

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
  // Marks already up that the fabricator isn't working on.
  up: { code: string; business: string; on: string }[]
}

export type Job = {
  id: string
  kind: "install" | "remove"
  wallId: string
  code: string
  business: string
  due: string // yyyy-mm-dd
  done?: { on: string; photo: string | null }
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
]


export const wallOf = (id: string) => WALLS.find((w) => w.id === id)!

const SEED: Job[] = [
  { id: "1", kind: "remove", wallId: "north-concourse", code: "f1", business: "Ossington Tacos", due: "2026-12-10" },
  { id: "2", kind: "install", wallId: "north-concourse", code: "b2", business: "Roncy Flowers", due: "2027-01-01" },
  { id: "3", kind: "install", wallId: "north-concourse", code: "d3", business: "Junction Climbing", due: "2027-01-01" },
  { id: "4", kind: "remove", wallId: "entrance-a", code: "e5", business: "Harbour Yoga", due: "2026-12-31" },
  { id: "5", kind: "install", wallId: "entrance-a", code: "a4", business: "Bloor Street Books", due: "2027-01-01" },
  { id: "6", kind: "install", wallId: "upper-c", code: "f3", business: "Leslieville Pets", due: "2027-01-08" },
  {
    id: "7",
    kind: "install",
    wallId: "entrance-a",
    code: "c3",
    business: "Northside Coffee",
    due: "2026-12-05",
    done: { on: "2026-12-03", photo: null },
  },
  {
    id: "8",
    kind: "install",
    wallId: "upper-c",
    code: "h1",
    business: "Danforth Bakery",
    due: "2026-12-05",
    done: { on: "2026-12-02", photo: null },
  },
  {
    id: "9",
    kind: "remove",
    wallId: "north-concourse",
    code: "b2",
    business: "Kensington Bikes",
    due: "2026-11-30",
    done: { on: "2026-11-30", photo: null },
  },
]

export const [jobs, setJobs] = createSignal<Job[]>(SEED)

export const findJob = (id: string) => jobs().find((j) => j.id === id)

export const updateJob = (id: string, patch: Partial<Job>) =>
  setJobs((list) => list.map((j) => (j.id === id ? { ...j, ...patch } : j)))

export const VERB = { install: "Install", remove: "Remove" } as const
export const DONE = { install: "Installed", remove: "Removed" } as const

const at = (iso: string) => new Date(`${iso}T00:00`)
export const short = (iso: string) => at(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" })
export const todayIso = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}
export const overdue = (job: Job) => !job.done && job.due < todayIso()

// Jobs still to do, one group per wall: the most urgent wall first, the most urgent job first within it.
export const visits = () => {
  const todo = jobs()
    .filter((j) => !j.done)
    .sort((a, b) => a.due.localeCompare(b.due))
  const order: string[] = []
  for (const j of todo) if (!order.includes(j.wallId)) order.push(j.wallId)
  return order.map((id) => ({ wall: wallOf(id), jobs: todo.filter((j) => j.wallId === id) }))
}

export const finished = () =>
  jobs()
    .filter((j) => j.done)
    .sort((a, b) => b.done!.on.localeCompare(a.done!.on))

// Every brick on a wall is one of these to the fabricator.
export type BlocStatus = "install" | "remove" | "installed" | "open"
export type Bloc = { status: BlocStatus; business?: string; job?: Job; on?: string }

export const STATUS_LABEL: Record<BlocStatus, string> = {
  install: "To install",
  remove: "To remove",
  installed: "Installed",
  open: "Open",
}

// A job still to do wins; otherwise whatever was put up last, unless it's since come down.
export const blocAt = (wall: FabWall, code: string): Bloc => {
  const here = jobs().filter((j) => j.wallId === wall.id && j.code === code)
  const todo = here.find((j) => !j.done)
  if (todo) return { status: todo.kind, business: todo.business, job: todo }
  const last = here.filter((j) => j.done).sort((a, b) => b.done!.on.localeCompare(a.done!.on))[0]
  if (last) return last.kind === "install" ? { status: "installed", business: last.business, job: last, on: last.done!.on } : { status: "open" }
  const up = wall.up.find((u) => u.code === code)
  return up ? { status: "installed", business: up.business, on: up.on } : { status: "open" }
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

// A batch is the pending work for one venue on one deadline, across its walls.
export const deadlineBatches = () => {
  const pending = jobs().filter((j) => !j.done).sort((a, b) => a.due.localeCompare(b.due))
  const keys = [...new Set(pending.map((j) => `${j.due}|${wallOf(j.wallId).venue}`))]
  return keys.map((key) => {
    const [due, venue] = key.split("|")
    return { key, due, venue, jobs: pending.filter((j) => j.due === due && wallOf(j.wallId).venue === venue) }
  })
}
