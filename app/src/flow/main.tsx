import { render } from '@solidjs/web'
import { Button } from '@ui-sdk/solid/button'
import { createAgent } from '@ui-sdk/solid/agent'
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogTitle } from '@ui-sdk/solid/dialog'
import { createSignal, For, Show } from 'solid-js'
import { nodes, getNode, notifications, pageFor, phases, lanes, notes, type FlowNode } from './model'
import { angledRoute } from './edges'
import './style.css'

const WIDTH = 5500, HEIGHT = 1650
const edges = [
  ...nodes.flatMap((node) => node.next.map(([label, id]) => ({ from: node, to: getNode(id), label }))),
  { from: getNode('confirmation'), to: getNode('account'), label: 'Await venue approval' },
  { from: getNode('account'), to: getNode('live-business'), label: 'Wait for the venue’s next delivery' },
  { from: getNode('batch'), to: getNode('installs'), label: 'Update venue progress' },
]
const side = (a: FlowNode, b: FlowNode) => {
  const dx = Math.abs(b.x - a.x), dy = Math.abs(b.y - a.y)
  return dx > 0 && (dy === 0 || dx >= 206 && (dx > dy || dy < 110)) ? b.x > a.x ? 'right' : 'left' : b.y > a.y ? 'bottom' : 'top'
}
function port(node: FlowNode, direction: string, edge: typeof edges[number]) {
  const attached = edges.filter((e) => e.from === node && side(node, e.to) === direction || e.to === node && side(node, e.from) === direction)
  const offset = (attached.indexOf(edge) - (attached.length - 1) / 2) * 14
  const halfWidth = node.shape === 'decision' ? 65 : node.shape === 'end' ? 48 : 95
  const halfHeight = node.shape === 'decision' ? 65 : node.shape === 'end' ? 48 : 35
  const horizontal = direction === 'left' || direction === 'right'
  const inset = node.shape === 'decision' ? Math.abs(offset) : 0
  const radius = node.shape === 'end' ? Math.sqrt(48 ** 2 - offset ** 2) : undefined
  return { x: node.x + (horizontal ? (direction === 'left' ? -1 : 1) * (radius ?? halfWidth - inset) : offset), y: node.y + (horizontal ? offset : (direction === 'top' ? -1 : 1) * (radius ?? halfHeight - inset)) }
}
function route(edge: typeof edges[number], rank: number) {
  const a = port(edge.from, side(edge.from, edge.to), edge), b = port(edge.to, side(edge.to, edge.from), edge)
  const direction = side(edge.from, edge.to)
  const horizontal = direction === 'left' || direction === 'right'
  const sign = direction === 'left' || direction === 'top' ? -1 : 1
  const stub = 16
  const p = { x: a.x + (horizontal ? sign * stub : 0), y: a.y + (horizontal ? 0 : sign * stub) }
  const q = { x: b.x - (horizontal ? sign * stub : 0), y: b.y - (horizontal ? 0 : sign * stub) }
  const longReturn = edge.to.x < edge.from.x - 500
  if (longReturn) {
    const gutter = 1560 + (rank % 7) * 10
    return `M ${a.x} ${a.y} L ${p.x} ${p.y} L ${p.x} ${gutter} L ${q.x} ${gutter} L ${q.x} ${q.y} L ${b.x} ${b.y}`
  }
  const middle = horizontal ? (p.x + q.x) / 2 : (p.y + q.y) / 2
  return horizontal ? `M ${a.x} ${a.y} L ${p.x} ${p.y} L ${middle} ${p.y} L ${middle} ${q.y} L ${q.x} ${q.y} L ${b.x} ${b.y}` : `M ${a.x} ${a.y} L ${p.x} ${p.y} L ${p.x} ${middle} L ${q.x} ${middle} L ${q.x} ${q.y} L ${b.x} ${b.y}`
}
const laneOf = (node: FlowNode) => Math.floor((node.y - 120) / 360)

function Flow() {
  const hash = location.hash.slice(1)
  const [history, setHistory] = createSignal([nodes.some((n) => n.id === hash) ? hash : 'scan'])
  const current = () => getNode(history().at(-1)!)
  const [preview, setPreview] = createSignal<FlowNode | null>(null)
  // The page behind a preview opens over the chart; the last one stays set while the overlay closes.
  const [framed, setFramed] = createSignal<{ title: string; href: string }>({ title: '', href: '' })
  const [frameOpen, setFrameOpen] = createSignal(false)
  const openPage = (title: string, href: string) => { setFramed({ title, href }); setFrameOpen(true) }
  const [zoom, setZoom] = createSignal(.85)
  let board!: HTMLDivElement
  const center = (node: FlowNode, scale = zoom()) => board.scrollTo({ left: node.x * scale - board.clientWidth / 2, top: node.y * scale - board.clientHeight / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  const visit = (id: string) => { setHistory((h) => [...h, id]); setPreview(getNode(id)); window.history.replaceState(null, '', `#${id}`); center(getNode(id)) }
  const scale = (n: number) => { setZoom(n); requestAnimationFrame(() => center(current(), n)) }
  const back = () => { const previous = getNode(history().at(-2)!); setHistory((h) => h.slice(0, -1)); setPreview(previous); window.history.replaceState(null, '', `#${previous.id}`); center(previous) }
  let drag: {x:number;y:number;left:number;top:number} | undefined
  requestAnimationFrame(() => center(current()))
  return <div class="flow-app">
    <div class="flow-tools"><Button aria-label="Zoom out" onClick={() => scale(Math.max(.15, zoom() - .15))}>−</Button><span>{Math.round(zoom()*100)}%</span><Button aria-label="Zoom in" onClick={() => scale(Math.min(1.6, zoom() + .15))}>+</Button><Button onClick={() => center(current())}>Locate current</Button><Button onClick={() => scale(Math.min(board.clientWidth / WIDTH, board.clientHeight / HEIGHT))}>Fit all</Button></div>
    <div class="flow-board" ref={board} tabindex="0" aria-label="End-to-end swimlane flowchart"
      onPointerDown={(e) => { if ((e.target as HTMLElement).closest('button')) return; drag = {x:e.clientX,y:e.clientY,left:board.scrollLeft,top:board.scrollTop};board.setPointerCapture(e.pointerId) }}
      onPointerMove={(e) => { if(drag) { board.scrollLeft=drag.left+drag.x-e.clientX;board.scrollTop=drag.top+drag.y-e.clientY } }} onPointerUp={() => {drag=undefined}} onPointerCancel={() => {drag=undefined}}>
      {/* Lane names stay pinned to the left edge however far you pan. */}
      <div class="lane-labels" aria-hidden="true"><div style={{transform:`scale(${zoom()})`}}><For each={lanes}>{(lane, i) => <span style={{top:`${120+i()*360}px`}}>{lane}</span>}</For></div></div>
      <div style={{width:`${WIDTH*zoom()}px`,height:`${HEIGHT*zoom()}px`}}><div class="flow-world" style={{transform:`scale(${zoom()})`}}>
        <For each={lanes}>{(lane, i) => <section class="lane" aria-label={`${lane} lane`} style={{top:`${120+i()*360}px`}}><span /></section>}</For>
        <For each={phases}>{(phase) => <div class="phase" style={{left:`${phase.x}px`}}><span>{phase.text}</span></div>}</For>
        <svg class="flow-edges" width={WIDTH} height={HEIGHT} aria-hidden="true"><defs><marker id="flow-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M1 1 L7 4 L1 7" fill="none" stroke="#000" /></marker><marker id="flow-arrow-notify" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M1 1 L7 4 L1 7" fill="none" stroke="#7c3aed" /></marker></defs>
          <For each={edges}>{(edge, i) => <g data-from={edge.from.id} data-to={edge.to.id} data-notify={notifications.has(`${edge.from.id}>${edge.to.id}`) ? '' : undefined} data-handoff={laneOf(edge.from)!==laneOf(edge.to) ? '' : undefined} data-active={current().id===edge.from.id ? '' : undefined}><path class="edge-gap" d={angledRoute(route(edge,i()))}/><path class="edge-line" d={angledRoute(route(edge,i()))} marker-end={notifications.has(`${edge.from.id}>${edge.to.id}`) ? "url(#flow-arrow-notify)" : "url(#flow-arrow)"}/><title>{edge.label}</title></g>}</For>
        </svg>
        <For each={notes}>{(note) => <div class="flow-note" style={{left:`${note.x-95}px`,top:`${note.y-30}px`}}>{note.text}</div>}</For>
        <For each={nodes}>{(node) => <Button class="flow-node" data-node={node.id} data-notify={notifications.has(node.id) ? '' : undefined} data-shape={node.shape} data-alternate={node.alternate ? '' : undefined} data-current={current().id===node.id ? '' : undefined} aria-current={current().id===node.id ? 'step' : undefined} aria-label={`Start at ${node.text}`} style={{left:`${node.x-100}px`,top:`${node.y-70}px`}} onClick={() => (current().id === node.id ? setPreview(node) : visit(node.id))}>
          <svg width="200" height="140" aria-hidden="true"><Show when={node.shape === 'decision'} fallback={<Show when={node.shape === 'end'} fallback={<rect x="5" y="35" width="190" height="70"/>}><circle cx="100" cy="70" r="48"/></Show>}><polygon points="100,5 165,70 100,135 35,70"/></Show></svg>
          <span>{node.text}</span>
        </Button>}</For>
      </div></div>
    </div>
    <Show when={preview()}>{(shown) => <aside class="flow-preview" aria-label="State preview"><div><strong>{shown().text}</strong><Button aria-label="Close preview" onClick={() => setPreview(null)}>×</Button></div><Show when={shown().screen} fallback={<span class="no-screen">No app screen for this step.</span>}><Show when={pageFor(shown())} fallback={<img src={`/statemachine/${shown().screen}.jpg`} alt={`App screenshot: ${shown().text}`}/>}>{(href) => <Button class="preview-shot" aria-label={`Open page: ${shown().text}`} onClick={() => openPage(shown().text, href())}><img src={`/statemachine/${shown().screen}.jpg`} alt={`App screenshot: ${shown().text}`}/><span class="shot-arrow" aria-hidden="true">↗</span></Button>}</Show></Show></aside>}</Show>
    <Dialog open={frameOpen()} onOpenChange={setFrameOpen}>
      <DialogBackdrop class="page-backdrop" />
      <DialogContent class="page-overlay">
        <div><DialogTitle>{framed().title}</DialogTitle><DialogClose aria-label="Close page">×</DialogClose></div>
        <iframe src={framed().href} title={framed().title} />
      </DialogContent>
    </Dialog>
    <footer><span aria-live="polite">{current().text}</span><div><Button disabled={history().length<2} onClick={back}>Back</Button><For each={current().next}>{([label,id]) => <Button class="flow-next" onClick={() => visit(id)}>{label} →</Button>}</For><Button onClick={() => {setHistory(['scan']);setPreview(null);window.history.replaceState(null,'','#scan');center(getNode('scan'))}}>Restart</Button></div></footer>
  </div>
}
Object.assign(window, {__agent:createAgent()})
render(() => <Flow/>, document.getElementById('root')!)
