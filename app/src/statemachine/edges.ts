import { states, type State } from './model'

type Point = { x: number; y: number }
type Side = 'left' | 'right' | 'top' | 'bottom'
const step = 10, width = 269, height = 187
const index = (x: number, y: number) => y * width + x
const point = (i: number) => ({ x: i % width * step, y: Math.floor(i / width) * step })
const segment = (a: number, b: number) => a < b ? `${a}:${b}` : `${b}:${a}`
const used = new Set<string>()
const occupied = new Set<number>()
const blocked = new Set<number>()
for (const s of states) {
  for (let y = s.y - 10; y <= s.y + 150; y += step)
    for (let x = s.x - 10; x <= s.x + 290; x += step) blocked.add(index(x / step, y / step))
}
const connections = states.flatMap((from) => from.next.map(([, id]) => {
  const to = states.find((s) => s.id === id)!
  const horizontal = Math.abs(to.x - from.x) > Math.abs(to.y - from.y)
  const out: Side = horizontal ? to.x > from.x ? 'right' : 'left' : to.y > from.y ? 'bottom' : 'top'
  const into: Side = out === 'right' ? 'left' : out === 'left' ? 'right' : out === 'top' ? 'bottom' : 'top'
  return { id: `${from.id}/${id}`, from, to, out, into }
}))
const ports = new Map<string, string[]>()
for (const e of connections) for (const [s, side] of [[e.from, e.out], [e.to, e.into]] as [State, Side][]) {
  const key = `${s.id}/${side}`
  ports.set(key, [...(ports.get(key) ?? []), e.id])
}
function port(s: State, side: Side, id: string): [Point, Point] {
  const list = ports.get(`${s.id}/${side}`)!
  const offset = (list.indexOf(id) - (list.length - 1) / 2) * 20
  const horizontal = side === 'left' || side === 'right'
  const p = { x: s.x + (horizontal ? side === 'left' ? 0 : 280 : 140 + offset), y: s.y + (horizontal ? 70 + offset : side === 'top' ? 0 : 140) }
  const outer = { x: p.x + (side === 'left' ? -30 : side === 'right' ? 30 : 0), y: p.y + (side === 'top' ? -30 : side === 'bottom' ? 30 : 0) }
  return [p, outer]
}
function route(start: Point, end: Point): Point[] {
  const a = index(start.x / step, start.y / step), b = index(end.x / step, end.y / step)
  const cost = new Map<number, number>([[a, 0]])
  const parent = new Map<number, number>()
  const heap: [number, number][] = []
  const push = (item: [number, number]) => {
    heap.push(item)
    let i = heap.length - 1
    while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= item[0]) break; heap[i] = heap[p]; i = p }
    heap[i] = item
  }
  const pop = () => {
    const first = heap[0], last = heap.pop()!
    if (heap.length) {
      let i = 0
      while (i * 2 + 1 < heap.length) {
        let c = i * 2 + 1
        if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++
        if (heap[c][0] >= last[0]) break
        heap[i] = heap[c]; i = c
      }
      heap[i] = last
    }
    return first[1]
  }
  const estimate = (i: number) => Math.abs(i % width - b % width) + Math.abs(Math.floor(i / width) - Math.floor(b / width))
  const closed = new Set<number>()
  push([estimate(a), a])
  while (heap.length) {
    const current = pop()
    if (closed.has(current)) continue
    if (current === b) {
      const ids = [b]
      while (ids.at(-1) !== a) ids.push(parent.get(ids.at(-1)!)!)
      ids.reverse()
      for (let i = 1; i < ids.length; i++) used.add(segment(ids[i - 1], ids[i]))
      ids.forEach((id) => occupied.add(id))
      return ids.map(point)
    }
    closed.add(current)
    const x = current % width, y = Math.floor(current / width)
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (x + dx < 1 || x + dx >= width - 1 || y + dy < 1 || y + dy >= height - 1) continue
      const next = index(x + dx, y + dy)
      if (closed.has(next) || (blocked.has(next) && next !== b) || used.has(segment(current, next))) continue
      const previous = parent.get(current)
      const turn = previous !== undefined && current - previous !== next - current
      // Cross an existing wire straight through, never join or turn along it.
      if (turn && occupied.has(current)) continue
      const value = cost.get(current)! + 1 + (turn ? 2 : 0) + (occupied.has(next) ? 8 : 0)
      if (value >= (cost.get(next) ?? Infinity)) continue
      cost.set(next, value); parent.set(next, current); push([value + estimate(next), next])
    }
  }
  throw new Error(`No separate wire route from ${a} to ${b}`)
}
function path(points: Point[]): string {
  const corners = points.filter((p, i) => !i || i === points.length - 1 || (p.x - points[i - 1].x) * (points[i + 1].y - p.y) !== (p.y - points[i - 1].y) * (points[i + 1].x - p.x))
  let d = `M ${corners[0].x} ${corners[0].y}`
  for (let i = 1; i < corners.length - 1; i++) {
    const [a, b, c] = [corners[i - 1], corners[i], corners[i + 1]]
    const before = Math.hypot(b.x - a.x, b.y - a.y), after = Math.hypot(c.x - b.x, c.y - b.y)
    const cut = Math.min(12, before / 2, after / 2)
    d += ` L ${b.x + (a.x - b.x) * cut / before} ${b.y + (a.y - b.y) * cut / before} L ${b.x + (c.x - b.x) * cut / after} ${b.y + (c.y - b.y) * cut / after}`
  }
  return `${d} L ${corners.at(-1)!.x} ${corners.at(-1)!.y}`
}
export const wires = connections.map((e) => {
  const [from, start] = port(e.from, e.out, e.id), [to, end] = port(e.to, e.into, e.id)
  return { id: e.id, from: e.from.id, to: e.to.id, d: path([from, ...route(start, end), to]) }
})
