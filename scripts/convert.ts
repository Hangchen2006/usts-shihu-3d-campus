import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import clipping from 'polygon-clipping'
import { area, centroid, length, eastNorth, frame, type Path, type Polygon } from '../src/data/geo.ts'
import { clipLine, inside, orient } from './clip.ts'
import { loadCatalog } from './catalog.ts'

type Geometry = { lon: number, lat: number }[]
type Element = {
  id: number
  tags: Record<string, string>
} & ({ type: 'way', geometry: Geometry, nodes: number[] } |
     { type: 'relation', members: { ref: number, geometry: Geometry, role: string }[] })
type Snapshot = {
  query: string, endpoint: string, osm3s: {timestamp_osm_base: string}, elements: Element[]
}
type Layer = 'campus' | 'building' | 'lake' | 'grass' | 'sport' | 'road' | 'canal'
export interface Feature {
  type: 'Feature'
  id: string
  properties: {
    layer: Layer
    source: string
    tags: Record<string, string>
    building_id?: string
    area_m2?: number
    length_m?: number
    original_length_m?: number
  }
  geometry: {type: 'Polygon', coordinates: Polygon} | {type: 'MultiLineString', coordinates: Path[]}
}

const importing = process.argv.includes('--import')
const path = 'data/osm/shihu.json'
const raw: Snapshot = JSON.parse(readFileSync(importing ? '.cache/overpass.json' : path, 'utf8'))
const disclaimer = {
  attribution: '© OpenStreetMap contributors', license: 'ODbL 1.0',
  licenseUrl: 'https://opendatacommons.org/licenses/odbl/1-0/',
  crsName: frame.crs, coordinateOrder: 'longitude,latitude',
}
const { buildings } = loadCatalog()
const byRef = new Map(buildings.map(b => [b.footprint_ref, b]))
const coords = (g: Geometry): Path => g.map(({ lon, lat }) => [lon, lat])
const campus = raw.elements.find(e => e.id === 356387820 && e.type === 'way')
if (campus?.type !== 'way') throw Error('缺少石湖校区边界')
const boundary = orient(coords(campus.geometry))
if (!inside(frame.origin, boundary)) throw Error('校区原点越界')
const kept: Element[] = []
const features: Feature[] = []
const measure = (rings: Polygon) => area(rings.map(ring => ring.map(eastNorth)))
const metres = (line: Path) => length(line.map(eastNorth))
const round = (v: number) => +v.toFixed(3)

for (const element of raw.elements) {
  const {tags} = element
  const id = `osm:${element.type}/${element.id}`
  const layer: Layer = element === campus ? 'campus' : tags.building ? 'building' :
    tags.highway ? 'road' : tags.waterway ? 'canal' : tags.leisure ? 'sport' :
    tags.landuse === 'grass' ? 'grass' : 'lake'
  const properties: Feature['properties'] = { layer, tags, source: element === campus ? 'SRC-001' : 'SRC-002' }
  let geometry: Feature['geometry']
  if (layer === 'road' || layer === 'canal') {
    if (element.type !== 'way') throw Error('不支持的线类型 ' + id)
    const original = coords(element.geometry)
    const lines = clipLine(original, boundary)
    if (!lines.length) continue
    // T01 inventory excludes perimeter routes that only graze the boundary.
    if (!original.some(p => inside(p, boundary))) {
      console.log('校外线穿界，未纳入', id, lines.map(l => round(metres(l))))
      continue
    }
    properties.original_length_m = round(metres(original))
    properties.length_m = round(lines.reduce((s, line) => s + metres(line), 0))
    geometry = { type: 'MultiLineString', coordinates: lines }
  } else {
    let rings: Polygon
    if (element.type === 'way') rings = [orient(coords(element.geometry))]
    else {
      const outer = element.members.filter(m => m.role === 'outer')
      const inner = element.members.filter(m => m.role === 'inner')
      if (outer.length !== 1 || !inner.length || inner.length + 1 !== element.members.length)
        throw Error('请人工核对多面关系 ' + id)
      rings = [orient(coords(outer[0].geometry)), ...inner.map(m => orient(coords(m.geometry), false))]
    }
    if (layer !== 'campus') {
      const clipped = clipping.intersection([boundary], rings)
      if (!clipped.length) continue
      if (clipped.length !== 1) throw Error('需审核多面裁剪 ' + id)
      if (layer === 'building') {
        const b = byRef.get(id)
        if (!b || clipping.difference(rings, [boundary]).length || !inside(b.point, boundary))
          throw Error('楼栋几何或编号需审核 ' + id)
        const [x, y] = eastNorth(b.point)
        const [cx, cy] = centroid(rings.map(ring => ring.map(eastNorth)))
        if (Math.hypot(x - cx, y - cy) > 0.1) throw Error('CSV 质心与轮廓不符 ' + id)
        if ((tags.name ?? null) !== b.name || tags.height || tags['building:levels'])
          throw Error('OSM 属性有变化，请复核 ' + id)
        properties.building_id = b.building_id
        byRef.delete(id)
      } else rings = clipped[0]
    }
    properties.area_m2 = round(measure(rings))
    geometry = { type: 'Polygon', coordinates: rings }
  }
  kept.push(element)
  features.push({ type: 'Feature', id, properties, geometry })
}
if (byRef.size) throw Error('缺少轮廓 ' + [...byRef.keys()].join(', '))
const counts = { campus: 1, building: 64, road: 51, canal: 3, sport: 8, lake: 1, grass: 2 }
for (const [layer, count] of Object.entries(counts)) {
  const rows = features.filter(f => f.properties.layer === layer)
  const sum = (k: 'area_m2' | 'length_m' | 'original_length_m') => round(rows.reduce((s, f) => s + (f.properties[k] ?? 0), 0))
  console.log(layer, rows.length, 'm²', sum('area_m2'), 'm (inside/original)', sum('length_m'), sum('original_length_m'))
  if (rows.length !== count) throw Error('要素数量变化，请与 T01 对照核查 ' + layer)
}

mkdirSync('data/osm', { recursive: true })
mkdirSync('data/derived', { recursive: true })
if (importing) writeFileSync(path, JSON.stringify({ ...raw, ...disclaimer, elements: kept }) + '\n')
const result = {
  type: 'FeatureCollection', ...disclaimer, timestamp: raw.osm3s.timestamp_osm_base,
  boundary: 'osm:way/356387820', features,
}
writeFileSync('data/derived/shihu.geojson', JSON.stringify(result) + '\n')
