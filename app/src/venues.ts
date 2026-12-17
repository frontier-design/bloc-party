// A term as a venue sets it on a wall. `months` is only for working out the end date:
// the term ends on the install day that many months after it starts.
type Term = { id: string; label: string; note: string; months: number; price: number; best?: boolean }

// Every wall starts with these until its venue changes them (exact season dates are still open).
const DEFAULT_TERMS: Term[] = [
  { id: "season", label: "Full season", note: "6–8 months on the wall.", months: 7, price: 1000 },
  { id: "annual", label: "Annual", note: "A full season, every event.", months: 12, price: 1800, best: true },
  { id: "three-years", label: "Three years", note: "Paid up front, one install for three years.", months: 36, price: 3200 },
]

type Wall = {
  id: string
  name: string
  location: string
  area: string
  spotsOpen: number
  /** The venue's own terms for this wall, 1 to 4 of them; the defaults otherwise. */
  terms?: Term[]
}

type Venue = {
  id: string
  name: string
  city: string
  distanceKm: number
  /** Day of the month the venue's fabricator installs new logos and removes ended ones. */
  installDay: number
  /** The fabricator's cutoff: days before an install day a logo must be approved to go up on it. */
  cutoffDays: number
  walls: Wall[]
}

const [, ANNUAL, THREE_YEARS] = DEFAULT_TERMS
const termsOf = (wall: Wall) => wall.terms ?? DEFAULT_TERMS

const venues: Venue[] = [
  {
    id: "rogers-centre",
    name: "Rogers Centre",
    city: "Toronto",
    distanceKm: 1.2,
    installDay: 1,
    cutoffDays: 10,
    walls: [
      { id: "1", name: "Wall 1", location: "North concourse", area: "North concourse", spotsOpen: 14 },
      { id: "2", name: "Wall 2", location: "East entrance", area: "North concourse", spotsOpen: 6 },
      { id: "3", name: "Wall 3", location: "South gate", area: "South gate", spotsOpen: 9 },
      { id: "4", name: "Wall 4", location: "Gate 9 ramp", area: "South gate", spotsOpen: 0 },
    ],
  },
  {
    id: "scotiabank-arena",
    name: "Scotiabank Arena",
    city: "Toronto",
    distanceKm: 1.6,
    installDay: 15,
    cutoffDays: 7,
    walls: [
      {
        id: "1",
        name: "Wall 1",
        location: "Galleria",
        area: "Galleria",
        spotsOpen: 11,
        // This venue offers only two terms, at its own prices.
        terms: [
          { ...ANNUAL, price: 2200 },
          { ...THREE_YEARS, price: 4000 },
        ],
      },
      {
        id: "2",
        name: "Wall 2",
        location: "Upper bowl",
        area: "Upper bowl",
        spotsOpen: 4,
        terms: [
          { ...ANNUAL, price: 1500 },
          { ...THREE_YEARS, price: 2700 },
        ],
      },
    ],
  },
  {
    id: "bmo-field",
    name: "BMO Field",
    city: "Toronto",
    distanceKm: 4.1,
    installDay: 5,
    cutoffDays: 10,
    walls: [
      { id: "1", name: "Wall 1", location: "West stand", area: "West stand", spotsOpen: 8 },
      { id: "2", name: "Wall 2", location: "Supporters end", area: "South end", spotsOpen: 12 },
      { id: "3", name: "Wall 3", location: "Food hall", area: "West stand", spotsOpen: 3 },
    ],
  },
  {
    id: "budweiser-stage",
    name: "Budweiser Stage",
    city: "Toronto",
    distanceKm: 4.8,
    installDay: 20,
    cutoffDays: 10,
    walls: [{ id: "1", name: "Wall 1", location: "Lawn entrance", area: "Lawn", spotsOpen: 7 }],
  },
  {
    id: "bell-centre",
    name: "Bell Centre",
    city: "Montréal",
    distanceKm: 505,
    installDay: 10,
    cutoffDays: 14,
    walls: [
      { id: "1", name: "Wall 1", location: "Main concourse", area: "Main concourse", spotsOpen: 10 },
      { id: "2", name: "Wall 2", location: "Club level", area: "Club level", spotsOpen: 2 },
    ],
  },
  {
    id: "rogers-arena",
    name: "Rogers Arena",
    city: "Vancouver",
    distanceKm: 3360,
    installDay: 1,
    cutoffDays: 10,
    walls: [{ id: "1", name: "Wall 1", location: "Gate A", area: "Gate A", spotsOpen: 5 }],
  },
]

// A taken bloc knows whose it is and since when.
type Holder = { name: string; since: Date }
type Spot = { id: string; row: number; col: number; taken: boolean; holder?: Holder }

const HOLDERS = [
  "Northside Coffee",
  "Queen St Barbers",
  "Maple Leaf Dental",
  "Kensington Bikes",
  "Danforth Bakery",
  "Harbour Yoga",
  "Bloor Street Books",
  "Ossington Tacos",
]

const WALL_ROWS = 4
const WALL_COLS = 6
// The venue's own centrepiece on every wall covers these cells (rows 1-3, columns 3-4).
const CENTREPIECE = { row: 1, col: 3, rows: 3, cols: 2 }

const underCentrepiece = (row: number, col: number) =>
  row >= CENTREPIECE.row &&
  row < CENTREPIECE.row + CENTREPIECE.rows &&
  col >= CENTREPIECE.col &&
  col < CENTREPIECE.col + CENTREPIECE.cols

// Mock layout: the same seed always takes the same blocs, leaving `spotsOpen` open.
function spotsOf(wall: Wall, seed: string): Spot[] {
  const spots: Spot[] = []
  for (let row = 1; row <= WALL_ROWS; row++) {
    for (let col = 1; col <= WALL_COLS; col++) {
      if (!underCentrepiece(row, col)) spots.push({ id: `${row}-${col}`, row, col, taken: false })
    }
  }
  let hash = [...seed].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)
  const order = spots.map((spot) => {
    hash = (hash * 1103515245 + 12345) >>> 0
    return { spot, key: hash }
  })
  order.sort((a, b) => a.key - b.key)
  const taken = Math.max(0, spots.length - wall.spotsOpen)
  const now = new Date()
  for (const { spot, key } of order.slice(0, taken)) {
    spot.taken = true
    // On the wall for 1 to 18 months so far.
    const months = 1 + (key % 18)
    spot.holder = {
      name: HOLDERS[(key >>> 8) % HOLDERS.length],
      since: new Date(now.getFullYear(), now.getMonth() - months, 1),
    }
  }
  return spots
}

const FILES = "abcdefgh"

// Chess-style names: files a, b, c… left to right, ranks 1, 2, 3… from the bottom row up.
const fileOf = (col: number) => FILES[col - 1]
const rankOf = (row: number) => WALL_ROWS - row + 1
const spotName = (spot: Spot) => `${fileOf(spot.col)}${rankOf(spot.row)}`

const spotsOpen = (venue: Venue) => venue.walls.reduce((sum, wall) => sum + wall.spotsOpen, 0)

const findVenue = (id: string | null | undefined) => venues.find((venue) => venue.id === id)

export { CENTREPIECE, DEFAULT_TERMS, fileOf, findVenue, rankOf, spotName, spotsOf, spotsOpen, termsOf, venues, WALL_COLS, WALL_ROWS }
export type { Holder, Spot, Term, Venue, Wall }
