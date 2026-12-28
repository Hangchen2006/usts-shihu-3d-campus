export type Pair = [number, number]
export type Path = Pair[]
export type Polygon = Path[]

export const origin: Pair = [120.5726, 31.2518]
export const frame = {
  crs: 'WGS84 (EPSG:4326)', origin, axis: '+X east, +Y up, -Z north', unit: 'm',
  elevation: 'unknown', ground: 'schematic Y=0',
} as const

const rad = Math.PI / 180
const a = 6378137
const f = 1 / 298.257223563
const e2 = f * (2 - f)
const [lon0, lat0] = origin.map(v => v * rad)

// Zero ellipsoid height. Project ECEF deltas onto the east and north
// tangent vectors at the origin. Vertical rendering is a separate layer.
function ecef([longitude, latitude]: Pair) {
  if (!(Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180)) throw Error('无效经纬度')
  const lon = longitude * rad, lat = latitude * rad
  const n = a / Math.sqrt(1 - e2 * Math.sin(lat) ** 2)
  return [n * Math.cos(lat) * Math.cos(lon), n * Math.cos(lat) * Math.sin(lon), n * (1 - e2) * Math.sin(lat)]
}
const base = ecef(origin)
export function eastNorth(point: Pair): Pair {
  const [x, y, z] = ecef(point).map((v, i) => v - base[i])
  return [
    -Math.sin(lon0) * x + Math.cos(lon0) * y,
    -Math.sin(lat0) * (Math.cos(lon0) * x + Math.sin(lon0) * y) + Math.cos(lat0) * z,
  ]
}
export function world(point: Pair, height = 0): [number, number, number] {
  const [east, north] = eastNorth(point)
  return [east, height, -north]
}

export function signedArea(path: Path) {
  const [x, y] = path[0]
  let twice = 0
  for (let i = 1; i < path.length; i++) {
    const [u, v] = path[i - 1], [p, q] = path[i]
    twice += (u - x) * (q - y) - (v - y) * (p - x)
  }
  return twice / 2
}
export function area(polygon: Polygon) {
  return polygon.reduce((sum, ring, i) => sum + (i ? -1 : 1) * Math.abs(signedArea(ring)), 0)
}
// Oriented rings (holes clockwise). A centroid need not lie inside the roof.
export function centroid(polygon: Polygon): Pair {
  let x = 0, y = 0, weight = 0
  for (const ring of polygon) {
    for (let i = 1; i < ring.length; i++) {
      const [a,b] = ring[i-1], [c,d] = ring[i]
      const cross = a*d - b*c
      weight += cross
      x += (a+c) * cross
      y += (b+d) * cross
    }
  }
  return [x / (3 * weight), y / (3 * weight)]
}
export function length(path: Path) {
  return path.slice(1).reduce((s, [x, y], i) => s + Math.hypot(x - path[i][0], y - path[i][1]), 0)
}
