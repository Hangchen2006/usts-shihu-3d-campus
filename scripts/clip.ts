import { signedArea, type Pair, type Path } from '../src/data/geo.ts'

export function orient(points: Path, outer = true): Path {
  const [x, y] = points[0]
  if (points.length < 4 || points.at(-1)![0] !== x || points.at(-1)![1] !== y || !signedArea(points)) {
    throw Error('多边形未闭合或无面积')
  }
  return (signedArea(points) > 0) === outer ? points : points.toReversed()
}

export function inside([x, y]: Pair, ring: Path) {
  let result = false
  for (let i = 1; i < ring.length; i++) {
    const [a,b] = ring[i-1], [c,d] = ring[i]
    if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) result = !result
  }
  return result
}

// Split at every intersection, then classify interval midpoints. A segment
// may exit and re-enter the concave boundary even if both ends are inside.
export function clipLine(line: Path, boundary: Path) {
  const parts: Path[] = []
  let active: Path | undefined
  for (let i = 1; i < line.length; i++) {
    const [x, y] = line[i-1]
    const dx = line[i][0] - x, dy = line[i][1] - y
    if (!dx && !dy) continue
    const point = (t: number): Pair => t === 1 ? line[i] : [x + t * dx, y + t * dy]
    const cuts = [0, 1]
    for (let j = 1; j < boundary.length; j++) {
      const [a,b] = boundary[j-1]
      const ux = boundary[j][0] - a, uy = boundary[j][1] - b
      const det = dx * uy - dy * ux
      if (!det) continue
      const t = ((a-x) * uy - (b-y) * ux) / det
      const u = ((a-x) * dy - (b-y) * dx) / det
      if (t > 0 && t < 1 && u >= 0 && u <= 1) cuts.push(t)
    }
    cuts.sort((a,b) => a-b)
    for (let k = 1; k < cuts.length; k++) {
      const lo = cuts[k-1], hi = cuts[k]
      if (hi - lo < 1e-10) continue
      if (inside(point((lo + hi) / 2), boundary)) {
        if (!active) parts.push(active = [point(lo)])
        active.push(point(hi))
      } else active = undefined
    }
  }
  return parts
}
