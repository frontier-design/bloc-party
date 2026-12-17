import { Button } from "@ui-sdk/solid/button"
import { createSignal, For, Show } from "solid-js"
import { brickBox, setJobs, setRemovals, todayIso, wallBatch, wallOf, type Job, type Removal } from "./data"
import { toaster } from "./routes"

// One wall photo after the install day. Recognition is simulated: the photo is taken to frame the whole wall,
// every logo but the last is found where its bloc is, and the fabricator taps where that one is.
type Spot = { x: number; y: number; w: number; h: number } // fractions of the photo
type Review = {
  wallId: string
  src: string
  img: HTMLImageElement
  installs: Job[]
  removals: Removal[]
  spots: Record<string, Spot | undefined> // by job id; missing until found or tapped
  finding: boolean
}

export const [review, setReview] = createSignal<Review>()
export const reviewing = (wallId: string) => review()?.wallId === wallId

// The first logo still to be tapped.
const missing = () => {
  const r = review()
  return r && !r.finding ? r.installs.find((j) => !r.spots[j.id]) : undefined
}

export function startReview(wallId: string, file: File) {
  const batch = wallBatch(wallId)
  if (!batch) return
  const src = URL.createObjectURL(file)
  const img = new Image()
  img.onload = () => {
    const wall = wallOf(wallId)
    const spots: Review["spots"] = {}
    batch.installs.forEach((j, n) => {
      if (n < batch.installs.length - 1) spots[j.id] = brickBox(wall, j.code)
    })
    setReview({ wallId, src, img, installs: batch.installs, removals: batch.removals, spots: {}, finding: true })
    // A moment to find the logos on it.
    setTimeout(() => setReview((r) => (r && r.src === src ? { ...r, spots, finding: false } : r)), 900)
  }
  img.src = src
}

const cancel = () => setReview(undefined)

// The photo where the wall map was, each logo boxed where it was found.
export function PhotoStage() {
  let frame: HTMLDivElement | undefined
  const tap = (e: MouseEvent) => {
    const r = review()
    const job = missing()
    if (!r || !job || !frame) return
    const rect = frame.getBoundingClientRect()
    const size = brickBox(wallOf(r.wallId), job.code)
    const x = (e.clientX - rect.left) / rect.width - size.w / 2
    const y = (e.clientY - rect.top) / rect.height - size.h / 2
    setReview({ ...r, spots: { ...r.spots, [job.id]: { ...size, x, y } } })
  }
  return (
    <Show when={review()}>
      {(r) => (
        <div class="photo-stage" ref={frame} data-tapping={missing() ? "" : undefined} onClick={tap}>
          <img src={r().src} alt="Wall photo" />
          <For each={r().installs}>
            {(j) => (
              <Show when={r().spots[j.id]}>
                {(s) => (
                  <span
                    class="photo-spot"
                    style={{ left: `${s().x * 100}%`, top: `${s().y * 100}%`, width: `${s().w * 100}%`, height: `${s().h * 100}%` }}
                  >
                    {j.code}
                  </span>
                )}
              </Show>
            )}
          </For>
        </div>
      )}
    </Show>
  )
}

// Each bloc's crop of the wall photo: its install photo.
const crop = (img: HTMLImageElement, s: Spot) => {
  const canvas = document.createElement("canvas")
  const sw = Math.max(1, s.w * img.naturalWidth)
  const sh = Math.max(1, s.h * img.naturalHeight)
  canvas.width = Math.min(600, Math.round(sw))
  canvas.height = Math.round((canvas.width / sw) * sh)
  canvas.getContext("2d")!.drawImage(img, s.x * img.naturalWidth, s.y * img.naturalHeight, sw, sh, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL("image/jpeg", 0.85)
}

// Beside the photo: what was found, the one to tap, then confirm.
export function PhotoPanel() {
  const confirm = () => {
    const r = review()
    if (!r || missing()) return
    const today = todayIso()
    const photos = Object.fromEntries(r.installs.map((j) => [j.id, crop(r.img, r.spots[j.id]!)]))
    const ids = r.installs.map((j) => j.id)
    const gone = r.removals.map((x) => x.id)
    setJobs((list) => list.map((j) => (ids.includes(j.id) ? { ...j, installed: today, photo: photos[j.id], problem: undefined } : j)))
    setRemovals((list) => list.map((x) => (gone.includes(x.id) ? { ...x, removed: today } : x)))
    setReview(undefined)
    toaster(`${ids.length} logo${ids.length === 1 ? "" : "s"} on the wall`, {
      action: {
        label: "Undo",
        onAction: () => {
          setJobs((list) => list.map((j) => r.installs.find((o) => o.id === j.id) ?? j))
          setRemovals((list) => list.map((x) => r.removals.find((o) => o.id === x.id) ?? x))
        },
      },
    })
  }

  return (
    <Show when={review()}>
      {(r) => (
        <section class="job">
          <div class="job-head">
            <h2 class="page-title">Wall photo</h2>
            <button type="button" class="close" aria-label="Close" onClick={cancel}>
              ×
            </button>
          </div>
          <Show when={!r().finding} fallback={<p class="due-line">Finding logos…</p>}>
            <Show when={missing()}>{(j) => <p class="tap-prompt">Tap {j().business} · {j().code} on your photo</p>}</Show>
            <ul class="check-list">
              <For each={r().installs}>
                {(j) => (
                  <li data-done={r().spots[j.id] ? "" : undefined}>
                    <span class="job-name">
                      {j.business} · {j.code}
                    </span>
                    <span class="hint">{r().spots[j.id] ? "Found" : "Not found"}</span>
                  </li>
                )}
              </For>
              <For each={r().removals}>
                {(x) => (
                  <li data-done="">
                    <span class="job-name">
                      <s>{x.business}</s> · {x.code}
                    </span>
                    <span class="hint">Gone</span>
                  </li>
                )}
              </For>
            </ul>
          </Show>
          <div class="job-bar">
            <Button class="primary" disabled={r().finding || !!missing()} focusableWhenDisabled onClick={confirm}>
              Confirm
            </Button>
          </div>
        </section>
      )}
    </Show>
  )
}
