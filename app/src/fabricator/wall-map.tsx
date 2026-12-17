import { createSignal, For, onCleanup, Show } from "solid-js"
import { blocAt, codeAt, short, type FabWall } from "./data"

// Big enough to read every brick, but never taller than the frame: a wide wall scrolls sideways only.
const PX_PER_CM = 4

// The wall as offset brickwork, every brick showing where it stands like the venue's wall.
// Bricks with something to see open beside the wall; open bricks are just brick.
export function WallMap(props: { wall: FabWall; selected?: string }) {
  const w = () => props.wall
  const gap = () => w().brickWidth * 0.08
  const unitW = () => w().brickWidth + gap()
  const unitH = () => w().brickHeight + gap()
  const total = () => ({
    w: w().perRow * unitW() + unitW() / 2 - gap(),
    h: w().rows * unitH() - gap(),
  })
  const [room, setRoom] = createSignal(0)
  const scale = () => (room() ? Math.min(PX_PER_CM, room() / total().h) : PX_PER_CM)
  // The frame is measured once the wall is on the page.
  const watch = new ResizeObserver(([entry]) => setRoom(entry.target.clientHeight))
  onCleanup(() => watch.disconnect())
  const fit = (el: HTMLElement) => requestAnimationFrame(() => el.parentElement && watch.observe(el.parentElement))
  const pct = (n: number, of: number) => `${(n / of) * 100}%`
  const bricks = () =>
    Array.from({ length: w().rows * w().perRow }, (_, n) => {
      const r = Math.floor(n / w().perRow)
      const i = n % w().perRow
      return { r, i, code: codeAt(w(), r, i) }
    })

  return (
    <div class="wall-map" ref={fit} style={{ "aspect-ratio": `${total().w} / ${total().h}`, width: `${total().w * scale()}px` }}>
      <For each={bricks()}>
        {(b) => {
          const bloc = () => blocAt(w(), b.code)
          const style = () => ({
            left: pct(b.i * unitW() + (b.r % 2 === 1 ? unitW() / 2 : 0), total().w),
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
                <Show when={bloc().job?.problem && bloc().status !== "on-wall"}>
                  <strong class="brick-status">Problem</strong>
                </Show>
                <span class="brick-name">{bloc().business}</span>
                <Show when={bloc().status === "on-wall"}>
                  <span class="brick-logo-box x-box" aria-hidden="true" />
                </Show>
                <Show when={bloc().status === "approved" || bloc().status === "scheduled"}>
                  <span class="brick-note">Installs {short(bloc().job!.due)}</span>
                </Show>
                <Show when={bloc().status === "on-wall" && bloc().comesDown}>
                  {(r) => <span class="brick-note">Remove {short(r().due)}</span>}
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
