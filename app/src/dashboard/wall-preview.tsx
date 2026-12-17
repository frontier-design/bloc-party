import { For } from "solid-js"
import { blocAt, codeOf, type BlocStatus, type Wall } from "./data"
import { navigate } from "./motion"

const PX_PER_CM = 1.1
const GAP = 4

const FILL: Record<BlocStatus, string> = {
  open: "empty",
  closed: "closed",
  awaiting: "pending",
  changes: "pending",
  approved: "pending",
  scheduled: "pending",
  "on-wall": "filled",
}

// The whole wall in miniature, bricks only: grey is on the wall, light grey is booked, white is open, dashed is closed.
// Always laid as offset brickwork, half bricks closing every row, and scaled up if needed so it
// runs past the frame on every side. Starts half a brick in and a row and a half down; pans by
// drag, and a click without a drag opens the wall.
export function WallPreview(props: { wall: Wall }) {
  const bw = () => props.wall.brickWidth * PX_PER_CM
  const bh = () => props.wall.brickHeight * PX_PER_CM
  const step = () => bw() + GAP
  const half = () => (bw() - GAP) / 2
  const width = () => props.wall.perRow * step() - GAP + step() / 2
  const height = () => props.wall.rows * (bh() + GAP) - GAP
  const rows = () => Array.from({ length: props.wall.rows }, (_, r) => r)
  const cols = () => Array.from({ length: props.wall.perRow }, (_, i) => i)

  let drag: { x: number; y: number; left: number; top: number; moved: boolean } | null = null
  const down = (e: PointerEvent & { currentTarget: HTMLDivElement }) => {
    const el = e.currentTarget
    el.setPointerCapture(e.pointerId)
    drag = { x: e.clientX, y: e.clientY, left: el.scrollLeft, top: el.scrollTop, moved: false }
  }
  const move = (e: PointerEvent & { currentTarget: HTMLDivElement }) => {
    if (!drag) return
    const dx = e.clientX - drag.x
    const dy = e.clientY - drag.y
    if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true
    e.currentTarget.scrollLeft = drag.left - dx
    e.currentTarget.scrollTop = drag.top - dy
  }
  const up = () => {
    if (drag && !drag.moved) navigate(`#/walls/${props.wall.id}`)
    drag = null
  }

  // A wall smaller than the frame is zoomed until it overfills it by a little on both axes.
  const place = (el: HTMLDivElement) => {
    const wall = el.firstElementChild as HTMLElement
    const zoom = Math.max(1, (el.clientWidth + bw()) / width(), (el.clientHeight + bh()) / height())
    wall.style.zoom = String(zoom)
    el.scrollLeft = (bw() / 2) * zoom
    el.scrollTop = Math.min((bh() + GAP) * 1.5, height() - el.clientHeight / zoom - bh() / 2) * zoom
  }

  return (
    <div
      class="wall-preview"
      aria-hidden="true"
      ref={(el: HTMLDivElement) => requestAnimationFrame(() => place(el))}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={() => (drag = null)}
    >
      <div class="wall-preview-wall" style={{ width: `${width()}px`, height: `${height()}px` }}>
        <For each={rows()}>
          {(r) => {
            const top = `${r * (bh() + GAP)}px`
            const shifted = r % 2 === 1
            return (
              <>
                <For each={cols()}>
                  {(i) => (
                    <span
                      data-fill={FILL[blocAt(props.wall, codeOf(props.wall.rows - r, i)).status]}
                      style={{ left: `${i * step() + (shifted ? step() / 2 : 0)}px`, top, width: `${bw()}px`, height: `${bh()}px` }}
                    />
                  )}
                </For>
                <span
                  data-fill="empty"
                  style={{ left: shifted ? "0px" : `${props.wall.perRow * step()}px`, top, width: `${half()}px`, height: `${bh()}px` }}
                />
              </>
            )
          }}
        </For>
      </div>
    </div>
  )
}
