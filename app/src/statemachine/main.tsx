import { render } from "@solidjs/web"
import { Button } from "@ui-sdk/solid/button"
import { createAgent } from "@ui-sdk/solid/agent"
import { createSignal, For, Show } from "solid-js"
import { states, stateOf, type State } from "./model"
import "./style.css"

function Machine() {
  const initial = location.hash.slice(1)
  const [history, setHistory] = createSignal([states.some((s) => s.id === initial) ? initial : 'browse'])
  const current = () => stateOf(history().at(-1)!)
  const [preview, setPreview] = createSignal<State | null>(null)
  const [zoom, setZoom] = createSignal(1)
  let board!: HTMLDivElement
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
  const center = (s: State, scale = zoom()) => {
    board.scrollTo({ left: (s.x + 140) * scale - board.clientWidth / 2, top: (s.y + 70) * scale - board.clientHeight / 2, behavior: reduced() ? 'instant' : 'smooth' })
  }
  const visit = (id: string) => {
    setHistory((h) => [...h, id]); setPreview(null)
    window.history.replaceState(null, '', `#${id}`)
    center(stateOf(id))
  }
  const back = () => {
    const previous = stateOf(history().at(-2)!)
    setHistory((h) => h.slice(0, -1)); setPreview(null)
    window.history.replaceState(null, '', `#${previous.id}`); center(previous)
  }
  const scale = (n: number) => { setZoom(n); requestAnimationFrame(() => center(current(), n)) }
  let drag: { x: number; y: number; left: number; top: number } | undefined
  requestAnimationFrame(() => center(current()))
  return <div class="machine">
    <div class="tools" aria-label="Canvas controls"><Button onClick={() => scale(Math.max(.35, zoom() - .15))} aria-label="Zoom out">−</Button><span>{Math.round(zoom() * 100)}%</span><Button onClick={() => scale(Math.min(1.6, zoom() + .15))} aria-label="Zoom in">+</Button><Button onClick={() => center(current())}>Locate current</Button><Button onClick={() => scale(Math.min(board.clientWidth / 2680, board.clientHeight / 1860))}>Fit all</Button></div>
    <div class="workspace">
      <div class="board" ref={board} tabindex="0" aria-label="Pannable state flowchart. Use arrow keys to pan."
        onPointerDown={(e) => { if ((e.target as HTMLElement).closest('button')) return; drag = { x: e.clientX, y: e.clientY, left: board.scrollLeft, top: board.scrollTop }; board.setPointerCapture(e.pointerId) }}
        onPointerMove={(e) => { if (drag) { board.scrollLeft = drag.left + drag.x - e.clientX; board.scrollTop = drag.top + drag.y - e.clientY } }}
        onPointerUp={() => { drag = undefined }} onPointerCancel={() => { drag = undefined }}>
        <div style={{ width: `${2680 * zoom()}px`, height: `${1860 * zoom()}px` }}>
          <div class="world" style={{ transform: `scale(${zoom()})` }}>
            <svg class="edges" width="2680" height="1860" aria-hidden="true"><defs><marker id="arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8" fill="#000" /></marker></defs>
              <For each={states}>{(s) => <For each={s.next}>{([label, id]) => {
                const t = stateOf(id)
                const horizontal = Math.abs(t.x - s.x) > Math.abs(t.y - s.y)
                const x1 = s.x + (horizontal ? t.x > s.x ? 280 : 0 : 140), y1 = s.y + (horizontal ? 70 : t.y > s.y ? 140 : 0)
                const x2 = t.x + (horizontal ? t.x > s.x ? 0 : 280 : 140), y2 = t.y + (horizontal ? 70 : t.y > s.y ? 0 : 140)
                return <g data-active={current().id === s.id ? '' : undefined}><path d={`M${x1},${y1} C${horizontal ? (x1+x2)/2 : x1},${horizontal ? y1 : (y1+y2)/2} ${horizontal ? (x1+x2)/2 : x2},${horizontal ? y2 : (y1+y2)/2} ${x2},${y2}`} marker-end="url(#arrow)" /><title>{s.title}: {label} → {t.title}</title></g>
              }}</For>}</For>
            </svg>
            <For each={states}>{(s) => <Button class="node" style={{ left: `${s.x}px`, top: `${s.y}px` }} data-current={current().id === s.id ? '' : undefined} data-visited={history().includes(s.id) ? '' : undefined} data-planned={s.planned ? '' : undefined} aria-label={`Preview ${s.title}`} aria-current={current().id === s.id ? 'step' : undefined} onMouseEnter={() => setPreview(s)} onFocus={() => setPreview(s)} onClick={() => setPreview(s)}>
              <strong>{s.title}</strong>
            </Button>}</For>
          </div>
        </div>
      </div>
      <aside class="inspector" aria-label="State preview">
        {(() => { const shown = () => preview() ?? current(); return <>
          <div class="inspector-top"><Show when={preview()}><Button aria-label="Close preview" onClick={() => setPreview(null)}>×</Button></Show></div>
          <h2>{shown().title}</h2>
          <Show when={shown().screen} fallback={<div class="no-screen">No screen</div>}>
            <a class="screenshot" href={`/statemachine/${shown().screen}.jpg`} target="_blank" rel="noreferrer" aria-label={`View full screenshot of ${shown().title}`}><img src={`/statemachine/${shown().screen}.jpg`} alt={`Current app capture: ${shown().title}`} /></a>
          </Show>
          <Show when={shown().href}><a href={shown().href} target="_blank" rel="noreferrer">Open page ↗</a></Show>
          <Show when={preview() && shown().id !== current().id}><Button onClick={() => visit(shown().id)}>Start from this state</Button></Show>
        </> })()}
      </aside>
    </div>
    <footer class="stepper"><div class="current-copy" aria-live="polite"><strong>{current().title}</strong></div><div class="actions"><Button disabled={history().length < 2} onClick={back}>Back</Button><For each={current().next}>{([label, id]) => <Button class="next" onClick={() => visit(id)}>{label} →</Button>}</For><Button onClick={() => { setHistory(['browse']); setPreview(null); window.history.replaceState(null, '', '#browse'); center(stateOf('browse')) }}>Restart</Button></div></footer>
  </div>
}
Object.assign(window, { __agent: createAgent() })
render(() => <Machine />, document.getElementById('root')!)
