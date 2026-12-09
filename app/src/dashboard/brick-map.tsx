import { For, Show } from "solid-js"
import { blocAt, codeOf, type Wall } from "./data"

const PX_PER_CM = 2.2
const GAP = 10

// The wall as brickwork: rows of same-size bricks, every other row shifted half a brick when the
// pattern is offset. The frame scrolls both ways, so a big wall pans and bricks crop at the edges.
export function BrickMap(props: {
  wall: Wall
  selected?: string | null
  onSelect?: (code: string) => void
  bare?: boolean
  scale?: number
}) {
  const s = () => props.scale ?? 1
  const bw = () => props.wall.brickWidth * PX_PER_CM * s()
  const bh = () => props.wall.brickHeight * PX_PER_CM * s()
  const gap = () => GAP * s()
  const offset = () => props.wall.pattern === "Half-brick offset"
  const rows = () => Array.from({ length: props.wall.rows }, (_, r) => r)
  const cols = () => Array.from({ length: props.wall.perRow }, (_, i) => i)
  const width = () => props.wall.perRow * (bw() + gap()) + (offset() ? (bw() + gap()) / 2 : 0) + gap()
  const height = () => props.wall.rows * (bh() + gap()) + gap()

  return (
    <div class="brick-viewport" data-bare={props.bare ? "" : undefined}>
      <div class="brick-wall" style={{ width: `${width()}px`, height: `${height()}px` }}>
        <For each={rows()}>
          {(r) => (
            <For each={cols()}>
              {(i) => {
                const rank = () => props.wall.rows - r
                const code = () => codeOf(rank(), i)
                const bloc = () => blocAt(props.wall, code())
                const style = () => ({
                  left: `${gap() + i * (bw() + gap()) + (offset() && r % 2 === 1 ? (bw() + gap()) / 2 : 0)}px`,
                  top: `${gap() + r * (bh() + gap())}px`,
                  width: `${bw()}px`,
                  height: `${bh()}px`,
                })
                return (
                  <Show when={!props.bare} fallback={<span class="brick" style={style()} />}>
                    <button
                      type="button"
                      class="brick"
                      data-status={bloc().status}
                      aria-pressed={props.selected === code() ? "true" : "false"}
                      aria-label={`${code()}, ${bloc().business ?? "open"}`}
                      style={style()}
                      onClick={() => props.onSelect?.(code())}
                    >
                      <Show when={bloc().status === "review"}>
                        <strong class="brick-flag">Review</strong>
                      </Show>
                      <Show when={bloc().business}>
                        <span class="brick-name">{bloc().business}</span>
                      </Show>
                      <Show when={["installed", "approved", "removal"].includes(bloc().status)}>
                        <span class="brick-mark x-box" aria-hidden="true" />
                      </Show>
                      <Show when={bloc().status === "approved"}>
                        <span class="brick-note">Installs {bloc().dates?.install}</span>
                      </Show>
                      <Show when={bloc().status === "removal"}>
                        <span class="brick-note">Remove by {bloc().dates?.remove}</span>
                      </Show>
                      <span class="brick-code">{code()}</span>
                    </button>
                  </Show>
                )
              }}
            </For>
          )}
        </For>
      </div>
    </div>
  )
}
