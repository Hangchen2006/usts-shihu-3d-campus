import {
  BufferAttribute, BufferGeometry, Color, Group, IcosahedronGeometry, InstancedMesh,
  Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Object3D, PlaneGeometry, Shape,
  ShapeGeometry, Vector2, type Texture,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { contains } from '../navigation/geometry.ts'
import { mobility } from '../navigation/campus.ts'
import type { Pair, Path } from '../data/geo.ts'
import { SHIHU_DEM, SHIHU_LAKE_ENU } from './shihuDem.ts'
import { applyWorldUVs } from './pbrTextures.ts'

// Minimum Euclidean distance from a point [x, z] to a closed polygon ring.
function distToPolygon(p: Pair, ring: Path): number {
  let best = Infinity
  for (let i = 1; i < ring.length; i++) {
    const a = ring[i - 1], b = ring[i]
    const dx = b[0] - a[0], dz = b[1] - a[1]
    const len2 = dx * dx + dz * dz || 1
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / len2))
    const d = Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dz))
    if (d < best) best = d
  }
  return best
}

// Convert [east, north] Shihu Lake vertices to Three.js ground ring [x, z] = [east, -north] (closed).
const shihuLakeRingXZ: Path = (() => {
  const pts: Pair[] = SHIHU_LAKE_ENU.map(([e, n]) => [e, -n])
  if (pts.length && (pts[0][0] !== pts[pts.length - 1][0] || pts[0][1] !== pts[pts.length - 1][1])) {
    pts.push(pts[0])
  }
  return pts
})()

// Gently smooth urban-plain DSM noise (< 14 m) while preserving true Shangfang / Qizi mountain slopes.
function buildSmoothedElevations(): Float32Array {
  const { nx, nz, decimeters } = SHIHU_DEM
  const raw = new Float32Array(nx * nz)
  for (let i = 0; i < raw.length; i++) raw[i] = decimeters[i] * 0.1
  const out = new Float32Array(nx * nz)
  for (let iz = 0; iz < nz; iz++) {
    for (let ix = 0; ix < nx; ix++) {
      const idx = iz * nx + ix
      const h = raw[idx]
      let sum = 0
      let wSum = 0
      for (let dz = -1; dz <= 1; dz++) {
        const jz = Math.max(0, Math.min(nz - 1, iz + dz))
        for (let dx = -1; dx <= 1; dx++) {
          const jx = Math.max(0, Math.min(nx - 1, ix + dx))
          const w = (dx === 0 && dz === 0) ? 4 : (dx === 0 || dz === 0 ? 2 : 1)
          sum += raw[jz * nx + jx] * w
          wSum += w
        }
      }
      const avg = sum / wSum
      const hillWeight = Math.max(0, Math.min(1, (h - 10) / 14))
      const blended = avg * (1 - hillWeight * 0.65) + h * (hillWeight * 0.65)
      out[idx] = blended < 12 ? Math.max(0, blended * 0.35) : blended
    }
  }
  return out
}

// A triangle crossing the boundary may have all three vertices outside it.
// Keep one cell diagonal below the campus and water planes, then blend out.
const stepE = (SHIHU_DEM.eMax - SHIHU_DEM.eMin) / (SHIHU_DEM.nx - 1)
const stepN = (SHIHU_DEM.nMax - SHIHU_DEM.nMin) / (SHIHU_DEM.nz - 1)
const margin = Math.hypot(stepE, stepN)
function buildDisplayGrid() {
  const { nx, eMin, nMax } = SHIHU_DEM
  const boundary = mobility.terrain.boundary
  return buildSmoothedElevations().map((h, i) => {
    const point: Pair = [eMin + (i % nx) * stepE, Math.floor(i / nx) * stepN - nMax]
    if (contains(point, boundary)) return -0.35
    if (contains(point, shihuLakeRingXZ)) return -2.2
    const fade = (ring: Path, width: number) =>
      Math.max(0, Math.min(1, (distToPolygon(point, ring) - margin) / width))
    const t = fade(boundary, 115)
    return -0.35 + (h + 0.35) * t * t * (3 - 2 * t) * fade(shihuLakeRingXZ, 55)
  })
}
const displayGrid = buildDisplayGrid()

// Match PlaneGeometry's two triangles per cell so trees sit on the drawn mesh.
export function sampleTerrainHeight(x: number, z: number): number {
  const { nx, nz, eMin, eMax, nMin, nMax } = SHIHU_DEM
  const north = -z
  const fx = ((x - eMin) / (eMax - eMin)) * (nx - 1)
  const fz = ((nMax - north) / (nMax - nMin)) * (nz - 1)
  const ix = Math.max(0, Math.min(nx - 2, Math.floor(fx)))
  const iz = Math.max(0, Math.min(nz - 2, Math.floor(fz)))
  const tx = Math.max(0, Math.min(1, fx - ix))
  const tz = Math.max(0, Math.min(1, fz - iz))
  const i = iz * nx + ix
  const a = displayGrid[i], b = displayGrid[i + nx], c = displayGrid[i + nx + 1], d = displayGrid[i + 1]
  return tx + tz <= 1
    ? a * (1 - tx - tz) + b * tz + d * tx
    : c * (tx + tz - 1) + b * (1 - tx) + d * (1 - tz)
}

// The simplified OSM ring continues past the east and south edges of the DSM.
// Clip only the display copy, in EN coordinates before the rotation to XZ.
function lakeShapeInGrid() {
  const { eMin, eMax, nMin, nMax } = SHIHU_DEM
  let vertices = SHIHU_LAKE_ENU.slice(0, -1).map(([e,n]) => new Vector2(e,n))
  for (const [axis, bound, sign] of [['x',eMin,1],['x',eMax,-1],['y',nMin,1],['y',nMax,-1]] as const) {
    const clipped: Vector2[] = []
    let from = vertices[vertices.length - 1]
    for (const to of vertices) {
      const inside = (to[axis] - bound) * sign >= 0
      if (inside !== ((from[axis] - bound) * sign >= 0)) {
        clipped.push(from.clone().lerp(to, (bound - from[axis]) / (to[axis] - from[axis])))
      }
      if (inside) clipped.push(to)
      from = to
    }
    vertices = clipped
  }
  return new Shape(vertices)
}

// Smooth organic multi-crown woodland grove cluster (realistic tree scale, NOT faceted giant gems).
function buildDistantForestCluster(): BufferGeometry {
  const specs: Array<[number, number, number, number, number]> = [
    [0, 0.78, 0, 0.92, 0.78],
    [0.72, 0.62, 0.34, 0.68, 0.60],
    [-0.68, 0.65, -0.28, 0.70, 0.62],
    [0.12, 0.58, -0.70, 0.62, 0.56],
    [-0.24, 0.60, 0.68, 0.64, 0.58],
  ]
  const parts: BufferGeometry[] = []
  for (let idx = 0; idx < specs.length; idx++) {
    const [ox, oy, oz, sx, sy] = specs[idx]
    const g = new IcosahedronGeometry(1, 1)
    const pos = g.getAttribute('position')
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i)
      const wobble = 1 + 0.12 * Math.sin(vx * 4.5 + idx * 1.7) * Math.cos(vz * 4.1 + vy * 2.9)
      pos.setXYZ(i, vx * sx * wobble + ox, vy * sy * wobble + oy, vz * sx * wobble + oz)
    }
    g.computeVertexNormals()
    parts.push(g)
  }
  const merged = mergeGeometries(parts, false)!
  parts.forEach(p => p.dispose())

  // Rich vertical crown AO (dark mossy shadow base -> warm sunlit leafy crown top)
  const pos = merged.getAttribute('position')
  const norm = merged.getAttribute('normal')
  const cols = new Float32Array(pos.count * 3)
  for (let i = 0; i < pos.count; i++) {
    const t = Math.max(0, Math.min(1, pos.getY(i) / 1.52))
    const ny = Math.max(0, norm.getY(i))
    const shade = 0.48 + 0.50 * t + ny * 0.14
    cols[i * 3] = Math.min(1.12, shade * (0.93 + 0.14 * t))
    cols[i * 3 + 1] = Math.min(1.12, shade * (0.98 + 0.06 * t))
    cols[i * 3 + 2] = Math.min(1.04, shade * 0.85)
  }
  merged.setAttribute('color', new BufferAttribute(cols, 3))
  return merged
}

export function makeSurroundings(pbr: {
  campus: {map: Texture, normalMap: Texture}
  waterMap: Texture
  waterNormal: Texture
  normalScaleWater: Vector2
}) {
  const group = new Group()
  group.name = 'Surroundings'
  group.userData.surroundings = true

  // 1. Real Copernicus WorldDEM-30 terrain mesh (4800 m × 4000 m, centered at origin)
  const { nx, nz, eMin, eMax, nMin, nMax } = SHIHU_DEM
  const width = eMax - eMin
  const depth = nMax - nMin
  const terrainGeo = new PlaneGeometry(width, depth, nx - 1, nz - 1)
  terrainGeo.rotateX(-Math.PI / 2)

  const pos = terrainGeo.getAttribute('position')
  for (let i = 0; i < pos.count; i++) {
    pos.setY(i, displayGrid[i])
  }
  terrainGeo.computeVertexNormals()
  applyWorldUVs(terrainGeo, 72, false)

  // Harmonious campus-edge park plain transitioning naturally into wooded Shangfang / Qizi foothills
  const norm = terrainGeo.getAttribute('normal')
  const colors = new Float32Array(pos.count * 3)
  const boundary = mobility.terrain.boundary
  const cNearPlain = new Color('#b4c8a6')
  const cOuterPlain = new Color('#86a476')
  const cFoothill = new Color('#588150')
  const cForest = new Color('#3b643e')
  const cRidge = new Color('#527448')
  const cRock = new Color('#7e816e')
  const cShore = new Color('#6c8462')
  const tmp = new Color()

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const z = pos.getZ(i)
    const ny = norm.getY(i)
    const slope = Math.max(0, 1 - ny)
    const patch = 0.5 + 0.5 * Math.sin(x * 0.0045 + z * 0.0032) * Math.cos(x * 0.0028 - z * 0.0051)
    const dCampus = distToPolygon([x, z], boundary)
    const plainMix = Math.max(0, Math.min(1, dCampus / 340))

    if (y < -0.6) {
      tmp.copy(cShore)
    } else if (y < 7) {
      tmp.copy(cNearPlain).lerp(cOuterPlain, plainMix)
      tmp.lerp(cFoothill, Math.max(0, y / 7) * 0.58 + patch * 0.14)
    } else if (y < 36) {
      const t = (y - 7) / 29
      tmp.copy(cFoothill).lerp(cForest, t * 0.82)
      if (patch > 0.55) tmp.lerp(cRidge, (patch - 0.55) * 0.45)
    } else {
      const t = Math.min(1, (y - 36) / 65)
      tmp.copy(cForest).lerp(cRidge, 0.35 + t * 0.45)
    }
    if (slope > 0.08) {
      tmp.lerp(cRock, Math.min(0.40, (slope - 0.08) * 1.35))
    }
    const edgeDist = Math.max(Math.abs(x) / (width * 0.5), Math.abs(z) / (depth * 0.5))
    if (edgeDist > 0.78) {
      tmp.lerp(new Color('#8da58e'), Math.min(1, (edgeDist - 0.78) / 0.22) * 0.45)
    }
    colors[i * 3] = tmp.r
    colors[i * 3 + 1] = tmp.g
    colors[i * 3 + 2] = tmp.b
  }
  terrainGeo.setAttribute('color', new BufferAttribute(colors, 3))

  const terrainMat = new MeshStandardMaterial({
    vertexColors: true,
    map: pbr.campus.map,
    normalMap: pbr.campus.normalMap,
    normalScale: new Vector2(0.38, 0.38),
    roughness: 0.96,
    metalness: 0,
    envMapIntensity: 0.52,
  })
  const terrainMesh = new Mesh(terrainGeo, terrainMat)
  terrainMesh.name = 'SurroundingsTerrain'
  terrainMesh.receiveShadow = true
  group.add(terrainMesh)

  // 2. Real OSM relation/5320064 (石湖) distant reflective water surface
  const lakeGeo = new ShapeGeometry(lakeShapeInGrid())
  lakeGeo.rotateX(-Math.PI / 2)
  applyWorldUVs(lakeGeo, 46, false)
  const lakeMat = new MeshPhysicalMaterial({
    color: new Color('#266d93'),
    map: pbr.waterMap,
    roughness: 0.05,
    metalness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    ior: 1.333,
    normalMap: pbr.waterNormal,
    normalScale: pbr.normalScaleWater,
    envMapIntensity: 2.15,
  })
  const lakeMesh = new Mesh(lakeGeo, lakeMat)
  lakeMesh.name = 'ShihuLake'
  lakeMesh.position.y = -0.18
  lakeMesh.receiveShadow = false
  group.add(lakeMesh)

  // 3. Lush fine-scale instanced surrounding woodland canopy (1,650 groves in 1 single draw call!)
  let seed = 20260405
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }

  const forestSpecs: Array<{ x: number, y: number, z: number, sx: number, sy: number, rot: number, tint: string }> = []
  const forestPalette = ['#427242', '#4f8048', '#38653c', '#5a8a49', '#65924d', '#477645', '#527e42']

  for (let attempt = 0; attempt < 5800 && forestSpecs.length < 1650; attempt++) {
    // Three concentric natural woodland bands: immediate campus greenbelt, Shangfang slopes, outer landscape
    const band = attempt < 2200 ? 0 : attempt < 4200 ? 1 : 2
    const x = band === 0
      ? (rand() * 2 - 1) * 1180
      : band === 1
        ? (rand() * 2 - 1) * 1680 + 180
        : (rand() * 2 - 1) * 2180
    const z = band === 0
      ? (rand() * 2 - 1) * 860 + 80
      : band === 1
        ? (rand() * 2 - 1) * 1250 + 360
        : (rand() * 2 - 1) * 1780 + 100
    if (contains([x, z], boundary)) continue
    if (contains([x, z], shihuLakeRingXZ)) continue
    const dCampus = distToPolygon([x, z], boundary)
    if (dCampus < 18) continue
    const dLake = distToPolygon([x, z], shihuLakeRingXZ)
    if (dLake < 18) continue

    const y = sampleTerrainHeight(x, z)
    // Lush continuous canopy on Shangfang foothills (y > 4 m) and campus perimeter greenbelt (dCampus < 220 m)
    const prob = y > 4 ? 0.90 : dCampus < 220 ? 0.72 : 0.34
    if (rand() > prob) continue

    // Natural woodland grove radius: 6.5–12.5 m (proportionate to campus trees & 15 m buildings!)
    const size = (y > 8 ? 8.2 : 6.4) + rand() * (y > 8 ? 5.6 : 4.4)
    forestSpecs.push({
      x,
      y: y - 0.8,
      z,
      sx: size,
      sy: size * (0.68 + rand() * 0.28),
      rot: rand() * Math.PI * 2,
      tint: forestPalette[Math.floor(rand() * forestPalette.length)],
    })
  }

  const forestGeo = buildDistantForestCluster()
  const forestMat = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.90,
    metalness: 0,
    envMapIntensity: 0.55,
  })
  const forestMesh = new InstancedMesh(forestGeo, forestMat, Math.max(1, forestSpecs.length))
  forestMesh.name = 'SurroundingsForest'
  forestMesh.userData.surroundingsForest = true
  forestMesh.castShadow = false
  forestMesh.receiveShadow = false

  const dummy = new Object3D()
  forestSpecs.forEach((item, i) => {
    dummy.position.set(item.x, item.y, item.z)
    dummy.rotation.set(0, item.rot, 0)
    dummy.scale.set(item.sx, item.sy, item.sx)
    dummy.updateMatrix()
    forestMesh.setMatrixAt(i, dummy.matrix)
    forestMesh.setColorAt(i, new Color(item.tint))
  })
  forestMesh.count = forestSpecs.length
  group.add(forestMesh)

  return {
    group,
    lakeMat,
    forestMesh,
    updateMood(waterColor: string, waterSheen: number) {
      lakeMat.color.set(waterColor)
      lakeMat.envMapIntensity = waterSheen
    },
    setForestVisible(visible: boolean) {
      forestMesh.visible = visible
    },
  }
}

export type Surroundings = ReturnType<typeof makeSurroundings>
