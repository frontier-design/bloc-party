import { For } from "solid-js"

type Shape = "rect" | "pill" | "circle" | "slab"
type Logo = { name: string; shape: Shape }

const ROWS: Logo[][] = [
  [
    { name: "Corner Deli", shape: "rect" },
    { name: "Ace Hardware", shape: "slab" },
    { name: "Mo's Pizza", shape: "circle" },
    { name: "Northside Dental", shape: "pill" },
    { name: "Bloom Florist", shape: "rect" },
    { name: "Iron Gym", shape: "slab" },
  ],
  [
    { name: "Lucky Barber", shape: "pill" },
    { name: "Kim Auto", shape: "circle" },
    { name: "Fern Café", shape: "rect" },
    { name: "Grit Brewing", shape: "slab" },
    { name: "Park Pharmacy", shape: "pill" },
    { name: "Lane Realty", shape: "rect" },
  ],
  [
    { name: "Taco Loco", shape: "circle" },
    { name: "Main St Books", shape: "rect" },
    { name: "Swift Movers", shape: "slab" },
    { name: "Daily Grind", shape: "pill" },
    { name: "Oak Law", shape: "circle" },
    { name: "Fresh Mart", shape: "rect" },
  ],
]

// A placeholder logo: a glyph and the business name, drawn as SVG.
function LogoSvg(props: { logo: Logo }) {
  const w = 156
  const h = 56
  const glyph = () => {
    switch (props.logo.shape) {
      case "circle":
        return <circle cx="22" cy="28" r="12" />
      case "pill":
        return <rect x="10" y="20" width="26" height="16" rx="8" />
      case "slab":
        return <rect x="10" y="16" width="10" height="24" />
      default:
        return <rect x="10" y="16" width="24" height="24" />
    }
  }
  return (
    <svg class="logo" viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img" aria-label={props.logo.name}>
      <rect x="0.5" y="0.5" width={w - 1} height={h - 1} fill="#fff" stroke="currentColor" />
      <g fill="currentColor">{glyph()}</g>
      <text x="44" y="32" font-size="12" font-weight="700" fill="currentColor">
        {props.logo.name}
      </text>
    </svg>
  )
}

// Three rows of local businesses, scrolling forever: right, left, right.
function LogoWall() {
  return (
    <section class="logo-wall landing-section" aria-label="Businesses on the wall">
      <For each={ROWS}>
        {(row, i) => (
          <div class="logo-row" data-dir={i() % 2 ? "left" : "right"}>
            {/* Two copies back to back so the loop is seamless; the second is hidden from screen readers. */}
            <div class="logo-track">
              <div class="logo-set">
                <For each={row}>{(logo) => <LogoSvg logo={logo} />}</For>
              </div>
              <div class="logo-set" aria-hidden="true">
                <For each={row}>{(logo) => <LogoSvg logo={logo} />}</For>
              </div>
            </div>
          </div>
        )}
      </For>
    </section>
  )
}

export { LogoWall }
