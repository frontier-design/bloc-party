import { VenuePicker } from "./venue-picker"
import { findVenue } from "./venues"

function qrSelection() {
  const params = new URLSearchParams(location.search)
  const venue = findVenue(params.get("venue"))
  const wall = venue?.walls.find((w) => w.id === params.get("wall"))
  return venue && wall ? { venueId: venue.id, wallId: wall.id } : null
}

function App() {
  const qr = qrSelection()

  return (
    <main class="landing">
      <h1 class="wordmark">BLOC PARTY</h1>
      <VenuePicker defaultVenueId={qr?.venueId} defaultWallId={qr?.wallId} fromQr={qr !== null} />
    </main>
  )
}

export { App }
