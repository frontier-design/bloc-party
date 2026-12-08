type Wall = {
  id: string
  name: string
  location: string
  area: string
  spotsOpen: number
}

type Venue = {
  id: string
  name: string
  city: string
  distanceKm: number
  walls: Wall[]
}

const venues: Venue[] = [
  {
    id: "rogers-centre",
    name: "Rogers Centre",
    city: "Toronto",
    distanceKm: 1.2,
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
    walls: [
      { id: "1", name: "Wall 1", location: "Galleria", area: "Galleria", spotsOpen: 11 },
      { id: "2", name: "Wall 2", location: "Upper bowl", area: "Upper bowl", spotsOpen: 4 },
    ],
  },
  {
    id: "bmo-field",
    name: "BMO Field",
    city: "Toronto",
    distanceKm: 4.1,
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
    walls: [{ id: "1", name: "Wall 1", location: "Lawn entrance", area: "Lawn", spotsOpen: 7 }],
  },
  {
    id: "bell-centre",
    name: "Bell Centre",
    city: "Montréal",
    distanceKm: 505,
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
    walls: [{ id: "1", name: "Wall 1", location: "Gate A", area: "Gate A", spotsOpen: 5 }],
  },
]

// A taken spot knows who holds it and since when.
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
// A large ad already on every wall covers these cells (rows 1-3, columns 3-4).
const BIG_AD = { row: 1, col: 3, rows: 3, cols: 2 }

const underBigAd = (row: number, col: number) =>
  row >= BIG_AD.row &&
  row < BIG_AD.row + BIG_AD.rows &&
  col >= BIG_AD.col &&
  col < BIG_AD.col + BIG_AD.cols

// Mock layout: the same seed always takes the same spots, leaving `spotsOpen` free.
function spotsOf(wall: Wall, seed: string): Spot[] {
  const spots: Spot[] = []
  for (let row = 1; row <= WALL_ROWS; row++) {
    for (let col = 1; col <= WALL_COLS; col++) {
      if (!underBigAd(row, col)) spots.push({ id: `${row}-${col}`, row, col, taken: false })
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
    // Held for 1 to 18 months, starting on the 1st like every install.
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

export { BIG_AD, fileOf, findVenue, rankOf, spotName, spotsOf, spotsOpen, venues, WALL_COLS, WALL_ROWS }
export type { Holder, Spot, Venue, Wall }
