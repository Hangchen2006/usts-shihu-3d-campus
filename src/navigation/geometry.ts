import type { Pair, Path, Polygon } from '../data/geo.ts'

export interface Terrain {
  boundary: Path
  buildings: Polygon[]
  lakes: Polygon[]
  canals: Path[]
  canalRadius: number
}
export const distance = (a: Pair, b: Pair) => Math.hypot(b[0]-a[0], b[1]-a[1])

export function contains([x,y]: Pair, ring: Path) {
  let inside = false
  for (let i=1; i<ring.length; i++) {
    const [a,b]=ring[i-1], [c,d]=ring[i]
    if ((b>y)!==(d>y) && x < (c-a)*(y-b)/(d-b)+a) inside=!inside
  }
  return inside
}

function segmentDistance(p: Pair, a: Pair, b: Pair) {
  const dx=b[0]-a[0], dy=b[1]-a[1]
  const u=((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy || 1)
  const t=Math.max(0,Math.min(1,u))
  return Math.hypot(p[0]-a[0]-t*dx, p[1]-a[1]-t*dy)
}

function side(a: Pair,b: Pair,p: Pair) {
  return (b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])
}

// Check the entire swept segment, including corners, short walls and collinear contact.
function touches(a: Pair,b: Pair,path: Path,gap: number) {
  const xmin=Math.min(a[0],b[0])-gap, xmax=Math.max(a[0],b[0])+gap
  const ymin=Math.min(a[1],b[1])-gap, ymax=Math.max(a[1],b[1])+gap
  for (let i=1; i<path.length; i++) {
    const c=path[i-1], d=path[i]
    if (Math.min(c[0],d[0])>xmax || Math.max(c[0],d[0])<xmin ||
        Math.min(c[1],d[1])>ymax || Math.max(c[1],d[1])<ymin) continue
    if ((side(a,b,c)*side(a,b,d)<0 && side(c,d,a)*side(c,d,b)<0) ||
        Math.min(segmentDistance(a,c,d),segmentDistance(b,c,d),segmentDistance(c,a,b),segmentDistance(d,a,b)) <= gap) return true
  }
  return false
}

// All pairs in this module are ground coordinates [X,Z] in metres.
export function clearSegment(terrain: Terrain, a: Pair, b: Pair, radius=0.45) {
  if (!contains(a,terrain.boundary) || !contains(b,terrain.boundary) || touches(a,b,terrain.boundary,radius)) return false
  for (const polygons of [terrain.buildings, terrain.lakes]) {
    for (const rings of polygons) {
      if (contains(a,rings[0]) && !rings.some((r,i)=>i>0 && contains(a,r))) return false
      if (rings.some(r=>touches(a,b,r,radius))) return false
    }
  }
  return !terrain.canals.some(line=>touches(a,b,line,radius+terrain.canalRadius))
}
