import { For, Show } from "solid-js"
import { blocAt, codeAt, overdue, short, type FabWall } from "./data"

// Same scale as the venue's wall, shrunk to fit a narrow screen.
const PX_PER_CM = 2.2

// The wall as brickwork, scaled to fit, every brick showing where it stands like the venue's wall.
// Bricks with something to see open beside the wall; open bricks are just brick.
export function WallMap(props: { wall: FabWall; selected?: string }) {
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
      return { r, i, code: codeAt(w(), r, i) }
    })

  return (
    <div class="wall-map" style={{ "aspect-ratio": `${total().w} / ${total().h}`, width: `${total().w * PX_PER_CM}px` }}>
      <For each={bricks()}>
        {(b) => {
          const bloc = () => blocAt(w(), b.code)
          const style = () => ({
            left: pct(b.i * unitW() + (w().offset && b.r % 2 === 1 ? unitW() / 2 : 0), total().w),
            top: pct(b.r * unitH(), total().h),
            width: pct(w().brickWidth, total().w),
            height: pct(w().brickHeight, total().h),
          })
          return (
            <Show when={bloc().status !== "open"} fallback={<span class="brick" style={style()} aria-label={`${b.code}, open`} />}>
              <a
                class="brick"
                href={`#/wall/${w().id}/${b.code}`}
                data-status={bloc().status}
                aria-current={props.selected === b.code ? "true" : undefined}
                aria-label={`${b.code}, ${bloc().business}`}
                style={style()}
              >
                <Show when={bloc().job?.problem && !bloc().job?.delivered}>
                  <strong class="brick-flag">Problem</strong>
                </Show>
                <span class="brick-name">{bloc().business}</span>
                <Show when={bloc().status === "delivered"}>
                  <span class="brick-mark x-box" aria-hidden="true" />
                </Show>
                <Show when={bloc().status === "print" || bloc().status === "printed"}>
                  <span class="brick-note" data-late={overdue(bloc().job!) ? "" : undefined}>
                    {overdue(bloc().job!) ? "Overdue" : bloc().status === "printed" ? "Printed" : `Delivers ${short(bloc().job!.due)}`}
                  </span>
                </Show>
                <span class="brick-code">{b.code}</span>
              </a>
            </Show>
          )
        }}
      </For>
    </div>
  )
}
