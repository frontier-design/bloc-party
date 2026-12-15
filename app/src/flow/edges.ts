// Orthogonal route with each corner rounded off.
export function roundedRoute(route: string): string {
  const values = route.match(/-?\d+(?:\.\d+)?/g)!.map(Number)
  const points: { x: number; y: number }[] = []
  for (let i = 0; i < values.length; i += 2) {
    const p = { x: values[i], y: values[i + 1] }
    if (p.x !== points.at(-1)?.x || p.y !== points.at(-1)?.y) points.push(p)
  }
  const corners = points.filter((p, i) => {
    if (!i || i === points.length - 1) return true
    const a = points[i - 1], b = points[i + 1]
    return (p.x - a.x) * (b.y - p.y) !== (p.y - a.y) * (b.x - p.x)
  })
  let path = `M ${corners[0].x} ${corners[0].y}`
  for (let i = 1; i < corners.length - 1; i++) {
    const [a, b, c] = [corners[i - 1], corners[i], corners[i + 1]]
    const before = Math.hypot(b.x - a.x, b.y - a.y)
    const after = Math.hypot(c.x - b.x, c.y - b.y)
    const cut = Math.min(18, before / 2, after / 2)
    path += ` L ${b.x + (a.x - b.x) * cut / before} ${b.y + (a.y - b.y) * cut / before} Q ${b.x} ${b.y} ${b.x + (c.x - b.x) * cut / after} ${b.y + (c.y - b.y) * cut / after}`
  }
  return `${path} L ${corners.at(-1)!.x} ${corners.at(-1)!.y}`
}
