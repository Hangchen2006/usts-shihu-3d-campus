import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { Document, NodeIO } from '@gltf-transform/core'
import { Color, ExtrudeGeometry, Shape, Path as Hole, ShapeGeometry, Vector2, type BufferGeometry } from 'three'
import clipping from 'polygon-clipping'
import { eastNorth, frame, world, type Pair, type Path, type Polygon } from '../src/data/geo.ts'
import { readBuilding } from '../src/data/schema.ts'
import { loadCatalog } from './catalog.ts'
import { colors, schematic } from './schematic.ts'
import { landscape } from './landscape.ts'
import type { Feature } from './convert.ts'

const { features, attribution, license, licenseUrl, timestamp }: {
  features: Feature[], attribution: string, license: string, licenseUrl: string, timestamp: string
} = JSON.parse(readFileSync('data/derived/shihu.geojson', 'utf8'))
const { buildings } = loadCatalog()
const doc = new Document()
const buffer = doc.createBuffer()
const scene = doc.createScene('Shihu')
doc.getRoot().getAsset().copyright = attribution + ' • ' + license + ' • ' + licenseUrl
const root = doc.createNode('SH_Campus').setExtras({
  frame, timestamp, attribution, license, licenseUrl, buildingCount: buildings.length,
  roadCount: features.filter(f => f.properties.layer === 'road').length,
  schematic, source_ids: ['SRC-001', 'SRC-002'],
})
scene.addChild(root)
const materials = new Map<string, ReturnType<Document['createMaterial']>>()
let triangles = 0

function mesh(name: string, geometries: BufferGeometry[], color: string, extras: Record<string, unknown>,
              translation: [number,number,number] = [0,0,0]) {
  if (!geometries.length) throw Error('空几何 ' + name)
  const positions: number[] = [], normals: number[] = []
  for (const geom of geometries) {
    // Three shapes use XY = east,north. Rotating -90° makes extrusion +Y.
    const flat = (geom.index ? geom.toNonIndexed() : geom).rotateX(-Math.PI / 2)
    positions.push(...flat.getAttribute('position').array)
    normals.push(...flat.getAttribute('normal').array)
    flat.dispose()
  }
  triangles += positions.length / 9
  if (!materials.has(color)) {
    const [r,g,b] = new Color(color).toArray()
    materials.set(color, doc.createMaterial(color).setBaseColorFactor([r,g,b,1]).setMetallicFactor(0).setRoughnessFactor(1))
  }
  const vec3 = (values: number[]) => doc.createAccessor().setType('VEC3').setBuffer(buffer).setArray(new Float32Array(values))
  const primitive = doc.createPrimitive().setAttribute('POSITION', vec3(positions)).setAttribute('NORMAL', vec3(normals))
    .setMaterial(materials.get(color)!)
  const node = doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(primitive))
    .setTranslation(translation).setExtras(extras)
  root.addChild(node)
}

function shape(polygon: Polygon, center: Pair = [0,0]) {
  const [outside, ...holes] = polygon.map(ring => ring.slice(0,-1).map(([x,y]) => new Vector2(x-center[0],y-center[1])))
  const result = new Shape(outside)
  result.holes.push(...holes.map(h => new Hole(h)))
  return result
}
const slab = (s: Shape, depth: number) => new ExtrudeGeometry(s, { depth, bevelEnabled: false })
const local = (f: Feature) => f.geometry.coordinates.map(r => r.map(eastNorth))
const campus = features.find(f => f.properties.layer === 'campus')!
const boundary = local(campus)
const ground = shape(boundary)
mesh('SH_Base', [slab(ground, schematic.baseDepth)], colors.base,
  { layer: 'base', ref: campus.id, depthSource: 'placeholder' }, [0, -schematic.baseDepth - 0.1, 0])
mesh('SH_Ground', [new ShapeGeometry(ground)], colors.campus,
  { layer: 'campus', ref: campus.id, elevationSource: 'placeholder' })

for (const feature of features) {
  const { properties: p, id } = feature
  if (p.layer === 'building') {
    const b = buildings.find(b => b.building_id === p.building_id)
    if (!b || b.footprint_ref !== id) throw Error('请重新执行 data:convert ' + id)
    const info = readBuilding({ ...b, layer: 'building', area_m2: p.area_m2, dimensions_quality: 'estimated',
      heightSource: b.height_m === null ? 'placeholder' : 'catalog',
      displayHeight_m: b.height_m ?? schematic.height })
    const footprint = shape(local(feature), eastNorth(b.point))
    mesh(b.building_id, [slab(footprint, info.displayHeight_m)], colors[b.position_quality],
      { ...info }, world(b.point))
  } else if (['grass', 'lake', 'sport'].includes(p.layer)) {
    const style = p.layer === 'grass' ? 'grass' : p.layer === 'lake' ? 'lake' :
      p.tags.sport === 'soccer' ? 'soccer' : p.tags.leisure as 'stadium' | 'track' | 'pitch'
    const y = { grass: 0.08, stadium: 0.16, pitch: 0.24, track: 0.32, soccer: 0.4, lake: 0.48 }[style]
    const polygon = local(feature)
    mesh('SH_' + style + '_' + id.split('/')[1], [new ShapeGeometry(shape(polygon))], colors[style],
      { ...p, ref: id, style, styleSource: 'schematic' }, [0,y,0])
  }
}

// Round line joins and caps in metres, then clip the buffered surface as well.
function stroke(line: Path, width: number): Polygon[] {
  const radius = width / 2
  const patches: Polygon[] = []
  for (let i = 0; i < line.length; i++) {
    const [x,y] = line[i]
    const disk = Array.from({length: 12}, (_, k): Pair => {
      const a = k * Math.PI / 6
      return [x + radius * Math.cos(a), y + radius * Math.sin(a)]
    })
    patches.push([[...disk, disk[0]]])
    if (!i) continue
    const [a,b] = line[i-1], ratio = radius / Math.hypot(x-a, y-b)
    const u = (b-y)*ratio, v = (x-a)*ratio
    patches.push([[[a+u,b+v],[a-u,b-v],[x-u,y-v],[x+u,y+v],[a+u,b+v]]])
  }
  return patches
}
// Snap generated junctions to a millimetre grid. Source vertices are unchanged.
function snap(polygon: Polygon) {
  return polygon.map(r => r.map(([x,y]): Pair => [Math.round(x*1000)/1000, Math.round(y*1000)/1000]))
}
for (const style of ['canal','curb','road'] as const) {
  const layer = style === 'canal' ? 'canal' : 'road'
  const lines = features.filter(f => f.properties.layer === layer)
  const patches = lines.flatMap(f => {
    const width = layer === 'canal' ? schematic.canalWidth : schematic.roadWidths[f.properties.tags.highway]
    if (!width || f.properties.tags.width) throw Error('请复核线宽 ' + f.id)
    return local(f).flatMap(line => stroke(line, width + (style === 'curb' ? 3 : 0)))
  })
  const surfaces = clipping.intersection(boundary, clipping.union(snap(patches[0]), ...patches.slice(1).map(snap)))
  const y = { canal: 0.45, curb: 0.58, road: 0.7 }[style]
  mesh('SH_' + style, surfaces.map(p => new ShapeGeometry(shape(p))), colors[style],
    { layer, style, widthSource: 'placeholder', refs: lines.map(f => f.id) }, [0, y, 0])
}

if (triangles > 50000) throw Error('超过 5 万三角面预算')
const binary = await new NodeIO().writeBinary(doc)
mkdirSync('models/generated', { recursive: true })
writeFileSync('models/generated/shihu.glb', binary)
writeFileSync('models/generated/schematic.json', JSON.stringify(landscape(features)) + '\n')
console.log('shihu.glb', triangles, 'triangles,', binary.byteLength, 'bytes')
