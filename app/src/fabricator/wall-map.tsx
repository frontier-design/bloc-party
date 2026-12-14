import { For } from "solid-js"
import type { FabWall } from "./data"

// The wall as brickwork, scaled to fit the screen, with the job's brick picked out so it's easy to find.
export function WallMap(props: { wall: FabWall; code: string }) {
  const w = () => props.wall
  const gap = () => w().brickWidth * 0.08
  const unitW = () => w().brickWidth + gap()
  const unitH = () => w().brickHeight + gap()
  const total = () => ({
    w: w().perRow * unitW() + (w().offset ? unitW() / 2 : 0) - gap(),
    h: w().rows * unitH() - gap(),
  })
  const pct = (n: number, of: number) => `${(n / of) * 100}%`
  const bricks = () =>
    Array.from({ length: w().rows * w().perRow }, (_, n) => {
      const r = Math.floor(n / w().perRow)
      const i = n % w().perRow
      return { r, i, code: `${"abcdefghijklmnopqrstuvwxyz"[i]}${w().rows - r}` }
    })

  return (
    <div
      class="wall-map"
      role="img"
      aria-label={`${props.code} on ${w().name}`}
      style={{ "aspect-ratio": `${total().w} / ${total().h}` }}
    >
      <For each={bricks()}>
        {(b) => (
          <span
            class="map-brick"
            data-target={b.code === props.code ? "" : undefined}
            style={{
              left: pct(b.i * unitW() + (w().offset && b.r % 2 === 1 ? unitW() / 2 : 0), total().w),
              top: pct(b.r * unitH(), total().h),
              width: pct(w().brickWidth, total().w),
              height: pct(w().brickHeight, total().h),
            }}
          >
            {b.code === props.code ? b.code : ""}
          </span>
        )}
      </For>
    </div>
  )
}
