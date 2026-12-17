import { Button } from "@ui-sdk/solid/button"
import { Popover, PopoverContent, PopoverDescription, PopoverTrigger } from "@ui-sdk/solid/popover"
import { Textarea } from "@ui-sdk/solid/textarea"
import { createSignal, For, Show } from "solid-js"
import { downloadBatch } from "./logos"
import { cutoff, cutoffOn, jobStatus, nextBatch, short, STATUS_LABEL, todayIso, venuesWithWalls, wallBatch, wallOf, type Batch, type BlocStatus } from "./data"
import { BlocDetail } from "./job"
import { PhotoPanel, PhotoStage, reviewing, startReview } from "./photo"
import { ReportPage } from "./report"
import { columns, toaster } from "./routes"
import { WallMap } from "./wall-map"

const daysUntil = (iso: string) =>
  Math.round((new Date(`${iso}T00:00`).getTime() - new Date(`${todayIso()}T00:00`).getTime()) / 86400000)
const FAR_DAYS = 15 // further off than this, an install day isn't pressing yet
// "28 DEC": the install day, big.
const bigDate = (iso: string) => `${Number(iso.slice(8))} ${new Date(`${iso}T00:00`).toLocaleDateString("en-US", { month: "short" }).toUpperCase()}`
const inDays = (n: number) => (n === 0 ? "Today" : n < 0 ? `${-n} day${n === -1 ? "" : "s"} ago` : `In ${n} day${n === 1 ? "" : "s"}`)

// Blocparty sets the cutoff at onboarding; the fabricator can ask to change it.
function CutoffInfo() {
  const [open, setOpen] = createSignal(false)
  const [asking, setAsking] = createSignal(false)
  const [text, setText] = createSignal("")
  const close = () => {
    setOpen(false)
    setAsking(false)
    setText("")
  }
  return (
    <Popover open={open()} onOpenChange={(next) => (next ? setOpen(true) : close())}>
      <PopoverTrigger class="info-button" aria-label="About the cutoff">
        i
      </PopoverTrigger>
      <PopoverContent class="cutoff-card" side="bottom" align="end" sideOffset={6}>
        <PopoverDescription class="hint">Cutoff is {cutoff()} days before the install day.</PopoverDescription>
        <Show
          when={asking()}
          fallback={
            <button type="button" class="link-button" onClick={() => setAsking(true)}>
              Request a change
            </button>
          }
        >
          <form
            class="cutoff-form"
            onSubmit={(e) => {
              e.preventDefault()
              if (!text().trim()) return
              close()
              toaster("Sent to Blocparty")
            }}
          >
            <Textarea
              class="text-input"
              rows={3}
              aria-label="Cutoff you'd like, and why"
              placeholder="Cutoff you'd like, and why"
              ref={(el: HTMLTextAreaElement) => queueMicrotask(() => el.focus())}
              value={text()}
              onValueChange={setText}
            />
            <Button type="submit" class="primary" disabled={!text().trim()} focusableWhenDisabled>
              Send
            </Button>
          </form>
        </Show>
      </PopoverContent>
    </Popover>
  )
}

// Downloading a batch's logos confirms it: its blocs go from Approved to Scheduled.
const download = (b: Batch) => {
  const first = !b.confirmed
  downloadBatch(b)
  if (first) toaster("Batch confirmed")
}

const DownloadIcon = () => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
    <path d="M8 2v8M4.5 6.5 8 10l3.5-3.5M2.5 13.5h11" />
  </svg>
)

// Every venue this fabricator serves, its next install day first.
export function WallsList() {
  return (
    <main class="page walls-page">
      <h1 class="visually-hidden">Venues</h1>
      <div class="venue-cards">
        <For each={venuesWithWalls()}>
          {(venue) => {
            // Its next install day, and that day's batch once it's released.
            const next = () => nextBatch(venue.name)
            const batch = () => (next()?.released ? next() : undefined)
            // Open, the card grows to show every logo in the batch, wall by wall.
            const [open, setOpen] = createSignal(false)
            // The wall of the brick under the pointer, lit in the list top right.
            const [lit, setLit] = createSignal<string>()
            const toggle = (e: MouseEvent) => {
              if (!batch() || (e.target as Element).closest("a, button:not(.venue-chevron)")) return
              setOpen(!open())
            }
            const installsOn = (wallId: string) => batch()?.installs.filter((j) => j.wallId === wallId && !j.installed) ?? []
            const removalsOn = (wallId: string) => batch()?.removals.filter((r) => r.wallId === wallId && !r.removed) ?? []
            return (
              <section
                class="venue-group"
                aria-label={venue.name}
                data-open={open() && batch() ? "" : undefined}
                data-waiting={batch() ? undefined : ""}
                onClick={toggle}
              >
                {/* Left: when and where. The date leads; the pill says how long: orange when close, grey further off. */}
                <div class="venue-when">
                  <Show when={next()} fallback={<p class="venue-date venue-date-none">No install day</p>}>
                    {(d) => (
                      <>
                        <p class="venue-date">{bigDate(d().due)}</p>
                        <span class="venue-days" data-state={daysUntil(d().due) > FAR_DAYS ? "far" : "soon"}>
                          {inDays(daysUntil(d().due))}
                        </span>
                      </>
                    )}
                  </Show>
                  <h2 class="venue-heading">{venue.name}</h2>
                </div>
                {/* Right: its walls, then the batch: download it, or when it arrives. */}
                <div class="venue-side">
                  <ul class="venue-walls">
                    <For each={venue.walls}>
                      {(w) => (
                        <li data-lit={lit() === w.id ? "" : undefined}>
                          <a href={`#/wall/${w.id}`}>
                            <span class="job-name">{w.name}</span>
                            <Show when={installsOn(w.id).length + removalsOn(w.id).length}>
                              <span class="due">
                                <span
                                  class="dots"
                                  role="img"
                                  aria-label={`${installsOn(w.id).length} to install, ${removalsOn(w.id).length} to remove`}
                                >
                                  <For each={installsOn(w.id)}>{() => <i />}</For>
                                  <For each={removalsOn(w.id)}>{() => <i class="out" />}</For>
                                </span>
                              </span>
                            </Show>
                          </a>
                        </li>
                      )}
                    </For>
                  </ul>
                  <Show when={next()}>
                    {(d) => (
                      <Show when={batch()} fallback={
                          <p class="batch-arrives">
                            Batch arrives {short(cutoffOn(d().due))} <CutoffInfo />
                          </p>
                        }>
                        {(b) => (
                          <Button class="venue-print" aria-label={`Download logos for ${venue.name}`} onClick={() => download(b())}>
                            <DownloadIcon />
                            Download logos
                          </Button>
                        )}
                      </Show>
                    )}
                  </Show>
                </div>
                <Show when={batch()}>
                  <div class="venue-bricks">
                    <div>
                      <For each={venue.walls.filter((w) => installsOn(w.id).length + removalsOn(w.id).length)}>
                        {(w) => (
                          <ul class="brick-grid" aria-label={w.name}>
                            <For each={[...installsOn(w.id).map((j) => ({ ...j, out: false })), ...removalsOn(w.id).map((r) => ({ ...r, out: true }))]}>
                              {(x) => (
                                <li>
                                  <a
                                    class="brick-tile"
                                    href={`#/wall/${w.id}/${x.code}`}
                                    style={{ "aspect-ratio": `${w.brickWidth} / ${w.brickHeight}` }}
                                    onPointerEnter={() => setLit(w.id)}
                                    onPointerLeave={() => setLit(undefined)}
                                    onFocus={() => setLit(w.id)}
                                    onBlur={() => setLit(undefined)}
                                  >
                                    <span class="brick-logo">{x.out ? <s>{x.business}</s> : x.business}</span>
                                    <span class="brick-code">{x.code}</span>
                                  </a>
                                </li>
                              )}
                            </For>
                          </ul>
                        )}
                      </For>
                    </div>
                  </div>
                  <button
                    class="venue-chevron"
                    type="button"
                    aria-expanded={open() ? "true" : "false"}
                    aria-label={open() ? `Hide logos for ${venue.name}` : `Show logos for ${venue.name}`}
                  >
                    <svg viewBox="0 0 16 16" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M4 6l4 4 4-4" />
                    </svg>
                  </button>
                </Show>
              </section>
            )
          }}
        </For>
      </div>
    </main>
  )
}

const LEGEND: BlocStatus[] = ["open", "approved", "scheduled", "on-wall"]

// The wall first, like the venue's: its bricks and where each stands. A clicked brick opens beside it.
// While a wall photo is being checked, the photo takes the wall's place.
export function WallView(props: { id: string; code?: string; report?: boolean }) {
  const wall = () => wallOf(props.id)
  return (
    <Show when={wall()} fallback={<p class="page">That wall doesn't exist. <a href="#/">Back to Venues</a></p>}>
      {(w) => (
        <div class="wall-layout">
          <main class="wall-main">
            <a class="back-link" href="#/">
              ← Venues
            </a>
            <div class="wall-frame">
              <div class="wall-title">
                <p class="hint">{w().venue}</p>
                <h1 class="wall-frame-title">{w().name}</h1>
              </div>
              <div class="wall-scroll">
                <Show when={reviewing(w().id)} fallback={<WallMap wall={w()} selected={props.code} />}>
                  <PhotoStage />
                </Show>
              </div>
            </div>
            <ul class="legend">
              <For each={LEGEND}>
                {(status) => (
                  <li>
                    <span class="swatch-brick" data-status={status} aria-hidden="true" />
                    {STATUS_LABEL[status]}
                  </li>
                )}
              </For>
              <li>
                <span class="swatch-brick swatch-problem" aria-hidden="true">!</span>
                Problem reported
              </li>
            </ul>
          </main>
          <aside class="wall-side" ref={(el) => (columns.detail = el)}>
            <Show when={!reviewing(w().id)} fallback={<PhotoPanel />}>
              <Show when={props.code} keyed fallback={<WallBatch wallId={w().id} />}>
                {(code) => (
                  <Show when={props.report} fallback={<BlocDetail wall={w()} code={code} />}>
                    <ReportPage wall={w()} code={code} />
                  </Show>
                )}
              </Show>
            </Show>
          </aside>
        </div>
      )}
    </Show>
  )
}

// With no brick open: this wall's part of the batch, then download it or, once confirmed, take the wall photo.
function WallBatch(props: { wallId: string }) {
  const batch = () => wallBatch(props.wallId)
  const next = () => nextBatch(wallOf(props.wallId).venue)
  let camera: HTMLInputElement | undefined
  const take = (event: Event) => {
    const input = event.currentTarget as HTMLInputElement
    const file = input.files?.[0]
    if (file) startReview(props.wallId, file)
    input.value = ""
  }
  return (
    <Show
      when={batch()}
      fallback={
        <p class="hint">{next() && !next()!.released ? `Batch arrives ${short(cutoffOn(next()!.due))}` : "Nothing to install"}</p>
      }
    >
      {(b) => (
        <section class="job">
          <ul class="job-list">
            <For each={b().installs}>
              {(j) => (
                <li>
                  <a href={`#/wall/${j.wallId}/${j.code}`}>
                    <span class="job-text">
                      <span class="job-name">
                        {j.business} · {j.code}
                      </span>
                      <Show when={j.problem}>
                        <span class="hint">Problem reported</span>
                      </Show>
                    </span>
                    <span class="due">{STATUS_LABEL[jobStatus(j)]}</span>
                  </a>
                </li>
              )}
            </For>
            <For each={b().removals}>
              {(r) => (
                <li>
                  <a href={`#/wall/${r.wallId}/${r.code}`}>
                    <span class="job-text">
                      <span class="job-name">
                        <s>{r.business}</s> · {r.code}
                      </span>
                    </span>
                    <span class="due">Remove</span>
                  </a>
                </li>
              )}
            </For>
          </ul>
          {/* The camera opens straight away on a phone; on a computer it's a file picker. */}
          <input ref={camera} class="visually-hidden" type="file" accept="image/*" capture="environment" tabindex="-1" onChange={take} />
          <div class="job-bar">
            <Show
              when={b().confirmed}
              fallback={
                <Button class="primary" onClick={() => download(next()!)}>
                  Download logos
                </Button>
              }
            >
              <Button class="primary" onClick={() => camera?.click()}>
                Take wall photo
              </Button>
            </Show>
          </div>
        </section>
      )}
    </Show>
  )
}
