import { eastNorth, type Pair, type Path } from '../src/data/geo.ts'
import { inside } from './clip.ts'
import type { Feature } from './convert.ts'

// Decorative markers for the viewer only. These never enter OSM, GeoJSON or GLB.
function near([x, y]: Pair, ring: Path, gap: number) {
  for (let i = 1; i < ring.length; i++) {
    const [a,b] = ring[i-1], dx = ring[i][0]-a, dy = ring[i][1]-b
    const t = Math.max(0, Math.min(1, ((x-a)*dx+(y-b)*dy) / (dx*dx+dy*dy)))
    if ((a+t*dx-x)**2 + (b+t*dy-y)**2 < gap*gap) return true
  }
  return false
}

export function landscape(features: Feature[]) {
  const local = (f: Feature) => f.geometry.coordinates.map(path => path.map(eastNorth))
  const edge = local(features.find(f => f.properties.layer === 'campus')!)[0]
  const obstacles = features.filter(f => !['campus','grass'].includes(f.properties.layer))
    .map(f => ({ paths: local(f), area: f.geometry.type === 'Polygon' }))
  const pitch = features.find(f => f.properties.tags.sport === 'soccer')
  let seed = 1719
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const trees: [number,number,number][] = []
  for (let i = 0; i < 480; i++) {
    const x = random()*1700-850, y = random()*1000-500
    if (!inside([x,y], edge)) continue
    for (let j = 0; j < 4; j++) {
      const a = Math.round(x + random()*60-30), b = Math.round(y + random()*60-30)
      const point: Pair = [a,b]
      if (!inside(point, edge) || near(point, edge, 14)) continue
      if (trees.some(([u,v]) => (u-a)**2 + (v-b)**2 < 16**2)) continue
      if (obstacles.some(o => o.paths.some(path => (o.area && inside(point,path)) || near(point,path, o.area ? 10 : 15)))) continue
      trees.push([a,b,5 + Math.floor(random()*5)])
    }
  }
  return { schematic: true, trees, field: pitch ? local(pitch)[0] : [] }
}
