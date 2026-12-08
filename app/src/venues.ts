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

const spotsOpen = (venue: Venue) => venue.walls.reduce((sum, wall) => sum + wall.spotsOpen, 0)

const findVenue = (id: string | null | undefined) => venues.find((venue) => venue.id === id)

export { findVenue, spotsOpen, venues }
export type { Venue, Wall }
