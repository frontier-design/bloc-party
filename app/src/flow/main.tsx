import { render } from '@solidjs/web'
import { Button } from '@ui-sdk/solid/button'
import { createAgent } from '@ui-sdk/solid/agent'
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogTitle } from '@ui-sdk/solid/dialog'
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from '@ui-sdk/solid/popover'
import { createSignal, For, onCleanup, Show } from 'solid-js'
import { nodes, getNode, notifications, pageFor, phases, lanes, laneEdges, type FlowNode } from './model'
import { roundedRoute } from './edges'
import { Walkthrough } from '../walkthrough/walkthrough'
import { supporterToVenue } from './walkthroughs'
import './style.css'

// Ends at the bottom of the last lane.
const WIDTH = 4700, HEIGHT = laneEdges.at(-1)! + 1
// Every step is the same box; lines attach to its edges.
const HALF_W = 85, HALF_H = 22
// Start and end markers are shorter boxes.
const halfW = (node: FlowNode) => (node.shape === 'end' ? 72 : node.shape === 'decision' ? 62 : HALF_W)
// Decisions are square diamonds.
const halfH = (node: FlowNode) => (node.shape === 'decision' ? 62 : HALF_H)
// Where a line `offset` from the middle of a side meets the shape.
function edgePoint(node: FlowNode, direction: string, offset: number) {
  const w = halfW(node), h = halfH(node), horizontal = direction === 'left' || direction === 'right'
  const reach = node.shape === 'decision' ? 1 - Math.abs(offset) / (horizontal ? h : w) : 1
  return horizontal
    ? { x: node.x + (direction === 'left' ? -1 : 1) * w * reach, y: node.y + offset }
    : { x: node.x + offset, y: node.y + (direction === 'top' ? -1 : 1) * h * reach }
}
const edges = [
  ...nodes.flatMap((node) => node.next.map(([label, id]) => ({ from: node, to: getNode(id), label }))),
  { from: getNode('confirmation'), to: getNode('account'), label: 'Await venue approval' },
  { from: getNode('account'), to: getNode('live-business'), label: 'Wait for install' },
]
// The arrow keys follow one path to the end of the main flow. At a choice, → takes the branch that
// still reaches it, off the alternate (decline, problem) branches when it can, by the longest way so
// the whole flow gets seen. Dead ends fall back to their first way out.
// The prototype's three surfaces, from the flow's View Wireframes.
const WIREFRAMES = [
  { name: 'Supporter', path: 'app/' },
  { name: 'Venue', path: 'dashboard/' },
  { name: 'Fabricator', path: 'fabricator/' },
]

// What's still undecided, from the footer's Open questions.
const QUESTIONS = [
  'How do we onboard venues and fabricators?',
  'Do we make a map? How do we make a map?',
  'What are the locksteps for adding a wall (review stages)? Bloc Party, venue, fabricator, or something else?',
  "Who adds walls: the venue, or Bloc Party staff? It won't be a regular thing, and we could test an automated way internally to scale later.",
  'Who does Report a problem go to?',
  'Do venues need to be able to contact supporters? And fabricators?',
  'How do the category rules work? What controls do we need (locked, capped, reserved)?',
  'Who does the install at the venue?',
  'How do we coordinate delivery, and do we need another panel for installers?',
  "Fabricators probably don't need to see the wall and positions, since they just print the files?",
  'Do we need a decline and resubmit, or a flag issue, for venue reviewers?',
]

const END = 'renewed'
const outOf = (id: string) => edges.filter((e) => e.from.id === id).map((e) => e.to)
function stepsToEnd(id: string, seen: Set<string> = new Set()): number {
  if (id === END) return 0
  if (seen.has(id)) return -1
  const next = outOf(id).map((n) => stepsToEnd(n.id, new Set([...seen, id]))).filter((n) => n >= 0)
  return next.length ? 1 + Math.max(...next) : -1
}
const towardEnd = (node: FlowNode) => {
  const reach = outOf(node.id).filter((n) => stepsToEnd(n.id, new Set([node.id])) >= 0)
  const main = reach.filter((n) => !n.alternate)
  const pick = (main.length ? main : reach).sort((a, b) => stepsToEnd(b.id, new Set([node.id])) - stepsToEnd(a.id, new Set([node.id])))[0]
  return pick ?? outOf(node.id)[0]
}
// ← mirrors →: back along the steps that lead here, toward the start.
const START = 'scan'
const into = (id: string) => edges.filter((e) => e.to.id === id).map((e) => e.from)
function stepsToStart(id: string, seen: Set<string> = new Set()): number {
  if (id === START) return 0
  if (seen.has(id)) return -1
  const prev = into(id).map((n) => stepsToStart(n.id, new Set([...seen, id]))).filter((n) => n >= 0)
  return prev.length ? 1 + Math.max(...prev) : -1
}
const towardStart = (node: FlowNode) => {
  const reach = into(node.id).filter((n) => stepsToStart(n.id, new Set([node.id])) >= 0)
  const main = reach.filter((n) => !n.alternate)
  const pick = (main.length ? main : reach).sort((a, b) => stepsToStart(b.id, new Set([node.id])) - stepsToStart(a.id, new Set([node.id])))[0]
  return pick ?? into(node.id)[0]
}
// ↑ and ↓ take the step drawn above or below, the nearest first: a way on if there is one,
// else the way here (so the keys run back up a column as well as down it).
const vertically = (node: FlowNode, dir: 1 | -1) => {
  const nearest = (list: FlowNode[]) =>
    list
      .filter((n) => (n.y - node.y) * dir > 0)
      .sort((a, b) => Math.abs(a.y - node.y) - Math.abs(b.y - node.y) || Math.abs(a.x - node.x) - Math.abs(b.x - node.x))[0]
  return nearest(outOf(node.id)) ?? nearest(into(node.id))
}
const side = (a: FlowNode, b: FlowNode) => {
  const dx = Math.abs(b.x - a.x), dy = Math.abs(b.y - a.y)
  return dx > 0 && (dy === 0 || dx >= 206 && (dx > dy || dy < 110)) ? b.x > a.x ? 'right' : 'left' : b.y > a.y ? 'bottom' : 'top'
}
// Routed by hand in route(); takes no slot on the usual sides.
// Notifications to the supporter that would cut through the venue's box below it: the venue box they go around.
const around: Record<string, string> = { 'installed>live-business': 'live-venue', 'print>print-supporter': 'print-venue' }
const detoured = (edge: typeof edges[number]) => ['decline>refund-email', 'report>resubmit'].includes(`${edge.from.id}>${edge.to.id}`) || `${edge.from.id}>${edge.to.id}` in around
// Long returns travel the bottom gutter, so they come up into their target from below.
const longReturn = (edge: typeof edges[number]) => edge.to.x < edge.from.x - 500 && !detoured(edge)
// Lines that would otherwise run up behind the decision above them.
const sideways = new Set<string>()
// Lines that drop out of the bottom and turn into the side of a box on the row below.
const elbows = new Set(['install>report'])
// Lines that drop out of the bottom, leaving the right side to a line running straight across.
const downward = new Set(['approved>calendar'])
const exit = (edge: typeof edges[number]) => (sideways.has(`${edge.from.id}>${edge.to.id}`) ? 'right' : elbows.has(`${edge.from.id}>${edge.to.id}`) ? 'bottom' : downward.has(`${edge.from.id}>${edge.to.id}`) ? 'bottom' : longReturn(edge) ? 'bottom' : side(edge.from, edge.to))
const entry = (edge: typeof edges[number]) => (elbows.has(`${edge.from.id}>${edge.to.id}`) ? (edge.to.x < edge.from.x ? 'right' : 'left') : downward.has(`${edge.from.id}>${edge.to.id}`) ? 'top' : longReturn(edge) ? 'bottom' : side(edge.to, edge.from))
function port(node: FlowNode, direction: string, edge: typeof edges[number]) {
  const attached = edges.filter((e) => !detoured(e)).filter((e) => e.from === node && exit(e) === direction || e.to === node && entry(e) === direction)
  const offset = (attached.indexOf(edge) - (attached.length - 1) / 2) * 32
  return edgePoint(node, direction, offset)
}
function route(edge: typeof edges[number], rank: number) {
  let a = port(edge.from, exit(edge), edge), b = port(edge.to, entry(edge), edge)
  const direction = exit(edge)
  const horizontal = direction === 'left' || direction === 'right'
  // Ports only a slot apart: run straight on whichever slot is further out, so paired lines stay apart.
  if (!longReturn(edge) && horizontal && Math.abs(a.y - b.y) < 40) { const y = Math.abs(a.y - edge.from.y) >= Math.abs(b.y - edge.to.y) ? a.y : b.y; if (Math.abs(y - edge.to.y) < halfH(edge.to) / 2 && Math.abs(y - edge.from.y) < halfH(edge.from) / 2) { a = edgePoint(edge.from, exit(edge), y - edge.from.y); b = edgePoint(edge.to, entry(edge), y - edge.to.y) } }
  if (!longReturn(edge) && !horizontal && Math.abs(a.x - b.x) < 40) { const x = Math.abs(a.x - edge.from.x) >= Math.abs(b.x - edge.to.x) ? a.x : b.x; if (Math.abs(x - edge.to.x) < halfW(edge.to) / 2 && Math.abs(x - edge.from.x) < halfW(edge.from) / 2) { a = edgePoint(edge.from, exit(edge), x - edge.from.x); b = edgePoint(edge.to, entry(edge), x - edge.to.x) } }
  const sign = direction === 'left' || direction === 'top' ? -1 : 1
  const stub = 16
  const p = { x: a.x + (horizontal ? sign * stub : 0), y: a.y + (horizontal ? 0 : sign * stub) }
  const q = { x: b.x - (horizontal ? sign * stub : 0), y: b.y - (horizontal ? 0 : sign * stub) }
  if (`${edge.from.id}>${edge.to.id}` in around) {
    // Past the venue's box above it: up beside it, round its left, into the bottom of the supporter's.
    const x = edge.from.x - 40, below = getNode(around[`${edge.from.id}>${edge.to.id}`]).y + HALF_H + 44, channel = edge.from.x - HALF_W - 40, turn = edge.to.y + HALF_H + 44
    return `M ${x} ${edge.from.y - HALF_H} L ${x} ${below} L ${channel} ${below} L ${channel} ${turn} L ${edge.to.x} ${turn} L ${edge.to.x} ${edge.to.y + HALF_H}`
  }
  if (edge.from.id === 'report') {
    // Back along the fabricator's lower row, up between the calendar and the artwork, into the supporter's side.
    const channel = (getNode('calendar').x + getNode('artwork').x) / 2
    return `M ${edge.from.x - HALF_W} ${edge.from.y} L ${channel} ${edge.from.y} L ${channel} ${edge.to.y} L ${edge.to.x + HALF_W} ${edge.to.y}`
  }
  if (detoured(edge)) {
    // Approve? sits right above Decline: go out the left and up beside the problem refund, into the email's bottom.
    const x = edge.to.x - 48
    return `M ${edge.from.x - HALF_W} ${edge.from.y} L ${x} ${edge.from.y} L ${x} ${edge.to.y + HALF_H}`
  }
  if (sideways.has(`${edge.from.id}>${edge.to.id}`)) return `M ${a.x} ${a.y} L ${b.x} ${a.y} L ${b.x} ${b.y}`
  if (elbows.has(`${edge.from.id}>${edge.to.id}`)) return `M ${a.x} ${a.y} L ${a.x} ${b.y} L ${b.x} ${b.y}`
  if (longReturn(edge)) {
    // Below the lowest fabricator node, above the lane's bottom edge.
    const gutter = laneEdges.at(-1)! - 60 + (rank % 7) * 8
    return `M ${a.x} ${a.y} L ${a.x} ${gutter} L ${b.x} ${gutter} L ${b.x} ${b.y}`
  }
  const middle = horizontal ? (p.x + q.x) / 2 : (p.y + q.y) / 2
  return horizontal ? `M ${a.x} ${a.y} L ${p.x} ${p.y} L ${middle} ${p.y} L ${middle} ${q.y} L ${q.x} ${q.y} L ${b.x} ${b.y}` : `M ${a.x} ${a.y} L ${p.x} ${p.y} L ${p.x} ${middle} L ${q.x} ${middle} L ${q.x} ${q.y} L ${b.x} ${b.y}`
}
// A decision's branches carry their answer as a pill just past the box.
function pill(edge: typeof edges[number]) {
  if (edge.from.shape !== 'decision') return undefined
  const direction = side(edge.from, edge.to), a = port(edge.from, direction, edge)
  const text = edge.label.split(' · ')[0], width = text.length * 7 + 18
  const along = direction === 'left' || direction === 'right' ? (direction === 'left' ? -1 : 1) * (width / 2 + 8) : 0
  const down = direction === 'top' ? -22 : direction === 'bottom' ? 22 : 0
  return { text, width, x: a.x + along, y: a.y + down }
}
const laneOf = (node: FlowNode) => laneEdges.filter((top: number) => node.y >= top).length - 1

// Each lane's name opens that person's app.
const laneRoutes: Record<string, string> = { Supporter: '/app/', Venue: '/dashboard/', Fabricator: '/fabricator/' }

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
  let board!: HTMLDivElement, world!: HTMLDivElement
  // The step the walkthrough opens on, or null while it's closed.
  const [walking, setWalking] = createSignal<string | null>(null)
  const [wireframes, setWireframes] = createSignal(false)
  const center = (node: FlowNode, scale = zoom()) => board.scrollTo({ left: node.x * scale - board.clientWidth / 2, top: node.y * scale - board.clientHeight / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  const visit = (id: string) => { setHistory((h) => [...h, id]); setPreview(getNode(id)); window.history.replaceState(null, '', `#${id}`); center(getNode(id)) }
  const scale = (n: number) => { setZoom(n); requestAnimationFrame(() => center(current(), n)) }
  const back = () => { const previous = getNode(history().at(-2)!); setHistory((h) => h.slice(0, -1)); setPreview(previous); window.history.replaceState(null, '', `#${previous.id}`); center(previous) }
  let drag: {x:number;y:number;left:number;top:number} | undefined
  // Start, and stay on resize, at a zoom where all lanes fit the board's height: no vertical scroll.
  const maxZoom = () => Math.min(.85, Math.floor(board.clientHeight / HEIGHT * 100) / 100)
  const fitHeight = () => setZoom(maxZoom())
  requestAnimationFrame(() => { fitHeight(); new ResizeObserver(fitHeight).observe(board); requestAnimationFrame(() => center(current())) })
  // → heads along the path to the end and ← back toward the start; ↑ and ↓ take a branch above or below.
  // The walkthrough and an open page keep their own keys.
  const keys = (e: KeyboardEvent) => {
    if (walking() || frameOpen() || wireframes() || e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement).closest('input, textarea, select')) return
    if (e.key === 'ArrowRight') { const to = towardEnd(current()); if (to) { e.preventDefault(); visit(to.id) } }
    if (e.key === 'ArrowLeft') { const to = towardStart(current()); if (to) { e.preventDefault(); visit(to.id) } }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { const to = vertically(current(), e.key === 'ArrowDown' ? 1 : -1); if (to) { e.preventDefault(); visit(to.id) } }
  }
  addEventListener('keydown', keys)
  onCleanup(() => removeEventListener('keydown', keys))
  return <div class="flow-app">
    <div class="flow-tools"><Button aria-label="Zoom out" onClick={() => scale(Math.max(.15, zoom() - .15))}>−</Button><span>{Math.round(zoom()*100)}%</span><Button aria-label="Zoom in" onClick={() => scale(Math.min(maxZoom(), zoom() + .15))}>+</Button><Button onClick={() => scale(Math.min(board.clientWidth / WIDTH, board.clientHeight / HEIGHT))}>Fit all</Button><Button class="wireframes-open" onClick={() => setWireframes(true)}>View Wireframes</Button><Button class="walkthrough-open" onClick={() => setWalking(current().id)}>Walkthrough</Button></div>
    <div class="flow-board" ref={board} tabindex="0" aria-label="End-to-end swimlane flowchart"
      onPointerDown={(e) => { if ((e.target as HTMLElement).closest('button, a')) return; drag = {x:e.clientX,y:e.clientY,left:board.scrollLeft,top:board.scrollTop};board.setPointerCapture(e.pointerId) }}
      onPointerMove={(e) => { if(drag) { board.scrollLeft=drag.left+drag.x-e.clientX;board.scrollTop=drag.top+drag.y-e.clientY } }} onPointerUp={() => {drag=undefined}} onPointerCancel={() => {drag=undefined}}>
      {/* Lane names stay pinned to the left edge however far you pan. */}
      <nav class="lane-labels" aria-label="Lane apps"><div style={{transform:`scale(${zoom()})`}}><For each={lanes}>{(lane, i) => <a href={laneRoutes[lane]} style={{top:`${laneEdges[i()]}px`,height:`${laneEdges[i()+1]-laneEdges[i()]}px`}}>{lane}</a>}</For></div></nav>
      <div style={{width:`${WIDTH*zoom()}px`,height:`${HEIGHT*zoom()}px`}}><div class="flow-world" ref={world} style={{transform:`scale(${zoom()})`,height:`${HEIGHT}px`}}>
        <For each={lanes}>{(lane, i) => <section class="lane" aria-label={`${lane} lane`} style={{top:`${laneEdges[i()]}px`,height:`${laneEdges[i()+1]-laneEdges[i()]}px`}}><span /></section>}</For>
        <For each={phases}>{(phase, i) => <div class="phase" data-shade={i() % 2 ? '' : undefined} data-phase={phase.text.toLowerCase()} style={{left:`${phase.x}px`,width:`${(phases[i()+1]?.x ?? WIDTH) - phase.x}px`}}><span style={{height:`${laneEdges[0]}px`}}>{phase.text}</span></div>}</For>
        <svg class="flow-edges" width={WIDTH} height={HEIGHT} aria-hidden="true"><defs><marker id="flow-arrow" markerUnits="userSpaceOnUse" markerWidth="16" markerHeight="16" refX="12" refY="8" orient="auto"><path d="M4 2 L12 8 L4 14" fill="none" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" /></marker><marker id="flow-arrow-notify" markerUnits="userSpaceOnUse" markerWidth="16" markerHeight="16" refX="12" refY="8" orient="auto"><path d="M4 2 L12 8 L4 14" fill="none" stroke="#7c3aed" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" /></marker></defs>
          <For each={edges}>{(edge, i) => <g data-from={edge.from.id} data-to={edge.to.id} data-notify={notifications.has(`${edge.from.id}>${edge.to.id}`) ? '' : undefined} data-handoff={laneOf(edge.from)!==laneOf(edge.to) ? '' : undefined} data-active={current().id===edge.from.id ? '' : undefined}><path class="edge-gap" d={roundedRoute(route(edge,i()))}/><path class="edge-line" d={roundedRoute(route(edge,i()))} marker-end={notifications.has(`${edge.from.id}>${edge.to.id}`) ? "url(#flow-arrow-notify)" : "url(#flow-arrow)"}/><title>{edge.label}</title></g>}</For>
        </svg>
        <svg class="flow-edges" width={WIDTH} height={HEIGHT} aria-hidden="true"><For each={edges}>{(edge) => <Show when={pill(edge)}>{(tag) => <g class="edge-pill"><rect x={tag().x - tag().width / 2} y={tag().y - 11} width={tag().width} height="22" rx="11" /><text x={tag().x} y={tag().y + 4}>{tag().text}</text></g>}</Show>}</For></svg>
        <For each={nodes}>{(node) => <Button class="flow-node" data-node={node.id} data-notify={notifications.has(node.id) ? '' : undefined} data-shape={node.shape} data-alternate={node.alternate ? '' : undefined} data-current={current().id===node.id ? '' : undefined} aria-current={current().id===node.id ? 'step' : undefined} aria-label={`Start at ${node.text}`} style={{left:`${node.x-halfW(node)}px`,top:`${node.y-halfH(node)}px`,width:`${halfW(node)*2}px`,height:`${halfH(node)*2}px`}} onClick={() => (current().id === node.id ? setPreview(node) : visit(node.id))}>
          <Show when={node.shape === 'decision'}><svg class="diamond" viewBox="0 0 124 124" aria-hidden="true"><polygon points="62,1 123,62 62,123 1,62" /></svg></Show>
          <span>{node.text}</span>
        </Button>}</For>
      </div></div>
    </div>
    <Show when={preview()}>{(shown) => <aside class="flow-preview" aria-label="State preview"><div><strong>{shown().text}</strong><Button aria-label="Close preview" onClick={() => setPreview(null)}>×</Button></div><Show when={shown().screen} fallback={<span class="no-screen">No app screen for this step.</span>}><Show when={pageFor(shown())} fallback={<img src={`/statemachine/${shown().screen}.jpg`} alt={`App screenshot: ${shown().text}`}/>}>{(href) => <Button class="preview-shot" aria-label={`Open page: ${shown().text}`} onClick={() => openPage(shown().text, href())}><img src={`/statemachine/${shown().screen}.jpg`} alt={`App screenshot: ${shown().text}`}/><span class="shot-arrow" aria-hidden="true">↗</span></Button>}</Show></Show><Show when={supporterToVenue.steps.some((step) => step.node === shown().id)}><Button class="preview-walkthrough" onClick={() => { setPreview(null); setWalking(shown().id) }}>Enter walkthrough</Button></Show></aside>}</Show>
    <Dialog open={frameOpen()} onOpenChange={setFrameOpen}>
      <DialogBackdrop class="page-backdrop" />
      <DialogContent class="page-overlay">
        {/* A plain browser window: dots and close. */}
        <DialogTitle class="visually-hidden">{framed().title}</DialogTitle><DialogClose class="page-close" aria-label="Close page">×</DialogClose>
        <iframe src={framed().href} title={framed().title} />
      </DialogContent>
    </Dialog>
    {/* The three surfaces, each opened at its own page. */}
    <Dialog open={wireframes()} onOpenChange={setWireframes}>
      <DialogBackdrop class="page-backdrop" />
      <DialogContent class="wireframes">
        <DialogTitle class="wireframes-title">Wireframes</DialogTitle>
        <DialogClose class="page-close" aria-label="Close">×</DialogClose>
        <nav class="wireframes-list">
          <For each={WIREFRAMES}>{(w) => <a href={import.meta.env.BASE_URL + w.path}>{w.name}</a>}</For>
        </nav>
      </DialogContent>
    </Dialog>
    <Show when={walking()}>{(start) => <Walkthrough script={supporterToVenue} world={world} node={getNode} start={start()} onExit={() => setWalking(null)} />}</Show>
    <footer><Popover><PopoverTrigger class="questions-open">Open questions</PopoverTrigger><PopoverContent class="questions" side="top" align="start" sideOffset={8}><PopoverTitle class="questions-title">Open questions</PopoverTitle><ol><For each={QUESTIONS}>{(q) => <li>{q}</li>}</For></ol></PopoverContent></Popover><div><Button disabled={history().length<2} onClick={back}>Back</Button><For each={current().next}>{([label,id]) => <Button class="flow-next" onClick={() => visit(id)}>{label} →</Button>}</For><Button onClick={() => {setHistory(['scan']);setPreview(null);window.history.replaceState(null,'','#scan');center(getNode('scan'))}}>Restart</Button></div></footer>
  </div>
}
Object.assign(window, {__agent:createAgent()})
render(() => <Flow/>, document.getElementById('root')!)
