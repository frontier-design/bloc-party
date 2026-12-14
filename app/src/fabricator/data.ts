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
