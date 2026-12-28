import {
  BufferAttribute, BufferGeometry, CircleGeometry, Color, ConeGeometry, CylinderGeometry,
  DodecahedronGeometry, Group, IcosahedronGeometry, InstancedMesh, LineBasicMaterial,
  LineSegments, MeshBasicMaterial, MeshStandardMaterial, Object3D, Vector3, type CanvasTexture,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import decoration from '../../models/generated/schematic.json'
import { mobility } from '../navigation/campus.ts'

// Merge multiple organic foliage clusters into a single realistic canopy geometry with baked vertical AO.
function buildBroadleafCanopy(): BufferGeometry {
  const lobes: Array<[number, number, number, number, number, number]> = [
    [0, 1.38, 0, 0.92, 0.86, 0.92],
    [0.56, 1.16, 0.34, 0.62, 0.56, 0.62],
    [-0.54, 1.20, 0.28, 0.60, 0.58, 0.60],
    [0.14, 1.12, -0.58, 0.64, 0.56, 0.64],
    [-0.24, 1.56, -0.18, 0.58, 0.52, 0.58],
  ]
  const parts: BufferGeometry[] = []
  for (let idx = 0; idx < lobes.length; idx++) {
    const [ox, oy, oz, sx, sy, sz] = lobes[idx]
    const g = new IcosahedronGeometry(1, 1)
    const pos = g.getAttribute('position')
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i)
      // Deterministic organic leaf-cluster irregularity
      const bump = 1 + 0.14 * Math.sin(vx * 4.7 + idx * 1.9) * Math.cos(vz * 4.3 + vy * 3.1)
      pos.setXYZ(i, vx * sx * bump + ox, vy * sy * bump + oy, vz * sz * bump + oz)
    }
    g.computeVertexNormals()
    parts.push(g)
  }
  const merged = mergeGeometries(parts, false)!
  parts.forEach(p => p.dispose())
  bakeFoliageAO(merged, 0.65, 2.25)
  return merged
}

// Multi-tiered conifer (Metasequoia / waterfront cypress — iconic around Suzhou Shihu lakes)
function buildConiferCanopy(): BufferGeometry {
  const tiers: Array<[number, number, number]> = [
    [0.78, 1.05, 0.96],
    [0.62, 1.00, 1.55],
    [0.44, 0.92, 2.12],
  ]
  const parts: BufferGeometry[] = []
  for (let idx = 0; idx < tiers.length; idx++) {
    const [rad, h, y] = tiers[idx]
    const g = new ConeGeometry(rad, h, 7, 1).toNonIndexed()
    g.rotateY(idx * 0.45)
    g.translate(0, y, 0)
    g.computeVertexNormals()
    parts.push(g)
  }
  const merged = mergeGeometries(parts, false)!
  parts.forEach(p => p.dispose())
  bakeFoliageAO(merged, 0.45, 2.65)
  return merged
}

// Soft drooping lakeside willow / ornamental broadleaf crown
function buildWillowCanopy(): BufferGeometry {
  const lobes: Array<[number, number, number, number, number, number]> = [
    [0, 1.32, 0, 1.05, 0.72, 1.05],
    [0.68, 0.94, 0.24, 0.56, 0.66, 0.56],
    [-0.64, 0.92, -0.22, 0.58, 0.68, 0.58],
    [0.12, 0.90, 0.66, 0.54, 0.64, 0.54],
    [-0.18, 0.92, -0.64, 0.54, 0.64, 0.54],
  ]
  const parts: BufferGeometry[] = []
  for (const [ox, oy, oz, sx, sy, sz] of lobes) {
    const g = new DodecahedronGeometry(1, 0)
    g.scale(sx, sy, sz)
    g.translate(ox, oy, oz)
    g.computeVertexNormals()
    parts.push(g)
  }
  const merged = mergeGeometries(parts, false)!
  parts.forEach(p => p.dispose())
  bakeFoliageAO(merged, 0.35, 2.05)
  return merged
}

function bakeFoliageAO(geom: BufferGeometry, minY: number, maxY: number) {
  const pos = geom.getAttribute('position')
  const norm = geom.getAttribute('normal')
  const colors = new Float32Array(pos.count * 3)
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i)
    const ny = norm ? norm.getY(i) : 0
    const hFrac = Math.max(0, Math.min(1, (y - minY) / Math.max(0.01, maxY - minY)))
    // Rich sunlit top, cool shaded inner/bottom canopy
    const lum = 0.54 + 0.46 * hFrac + Math.max(0, ny) * 0.14
    colors[i * 3] = Math.min(1.12, lum * (0.94 + 0.12 * hFrac))
    colors[i * 3 + 1] = Math.min(1.12, lum * (0.98 + 0.06 * hFrac))
    colors[i * 3 + 2] = Math.min(1.04, lum * (0.86 + 0.04 * hFrac))
  }
  geom.setAttribute('color', new BufferAttribute(colors, 3))
}

function distToLakeEdge(x: number, z: number): number {
  const lake = mobility.terrain.lakes[0]?.[0]
  if (!lake?.length) return 999
  let best = 9999
  for (let i = 0; i < lake.length; i++) {
    const d = Math.hypot(x - lake[i][0], z - lake[i][1])
    if (d < best) best = d
  }
  return best
}

// Schematic multi-species trees, lakeside reeds/stones, and field paint — strictly isolated from measured GLB.
export function makeLandscape(shadowDiscTex?: CanvasTexture) {
  const group = new Group()
  group.name = 'Schematic'
  group.userData.schematic = true

  type TreeSpec = { x: number, z: number, r: number, idx: number }
  const broads: TreeSpec[] = []
  const conifers: TreeSpec[] = []
  const willows: TreeSpec[] = []

  decoration.trees.forEach(([x, n, r], i) => {
    const z = -n
    const dLake = distToLakeEdge(x, z)
    if (dLake < 52 && i % 3 !== 0) {
      if (i % 2 === 0) willows.push({ x, z, r, idx: i })
      else conifers.push({ x, z, r, idx: i })
    } else if (i % 6 === 0) {
      conifers.push({ x, z, r, idx: i })
    } else if (i % 11 === 0) {
      willows.push({ x, z, r, idx: i })
    } else {
      broads.push({ x, z, r, idx: i })
    }
  })

  const total = decoration.trees.length
  const trunkMat = new MeshStandardMaterial({ color: '#5c4b3d', roughness: 0.95, metalness: 0 })
  const trunks = new InstancedMesh(new CylinderGeometry(0.14, 0.25, 1, 6), trunkMat, total)
  trunks.userData.treeTrunks = true

  const shadeMat = shadowDiscTex
    ? new MeshBasicMaterial({ map: shadowDiscTex, transparent: true, opacity: 0.78, depthWrite: false })
    : new MeshBasicMaterial({ color: '#1f4435', transparent: true, opacity: 0.18, depthWrite: false })
  const shade = new InstancedMesh(new CircleGeometry(1, 14), shadeMat, total)

  const foliageMat = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.88,
    metalness: 0,
    flatShading: true,
  })

  const broadMesh = new InstancedMesh(buildBroadleafCanopy(), foliageMat, Math.max(1, broads.length))
  broadMesh.userData.treeCrowns = true
  broadMesh.castShadow = true
  broadMesh.receiveShadow = true

  const coniferMesh = new InstancedMesh(buildConiferCanopy(), foliageMat.clone(), Math.max(1, conifers.length))
  coniferMesh.userData.treeCrowns = true
  coniferMesh.castShadow = true
  coniferMesh.receiveShadow = true

  const willowMesh = new InstancedMesh(buildWillowCanopy(), foliageMat.clone(), Math.max(1, willows.length))
  willowMesh.userData.treeCrowns = true
  willowMesh.castShadow = true
  willowMesh.receiveShadow = true

  const broadPalette = ['#56884c', '#4b7b47', '#65934c', '#4c8256', '#729c52', '#5b8444']
  const coniferPalette = ['#3e6e46', '#356241', '#48764b', '#41693d']
  const willowPalette = ['#739a4f', '#80a357', '#679350', '#968f4c']

  const dummy = new Object3D()
  let allIdx = 0

  const placeBase = (x: number, z: number, r: number, seed: number, trunkH: number) => {
    // Soft ground contact shadow disc
    dummy.position.set(x + 0.6, 0.15, z - 0.6)
    dummy.rotation.set(-Math.PI / 2, 0, 0)
    dummy.scale.setScalar(r * 1.38)
    dummy.updateMatrix()
    shade.setMatrixAt(allIdx, dummy.matrix)

    // Tapered trunk
    dummy.position.set(x, trunkH * 0.5, z)
    dummy.rotation.set(0, seed * 0.9, 0)
    dummy.scale.set(r * 0.42, trunkH, r * 0.42)
    dummy.updateMatrix()
    trunks.setMatrixAt(allIdx, dummy.matrix)
    allIdx++
  }

  broads.forEach(({ x, z, r, idx }, i) => {
    placeBase(x, z, r, idx, r * 0.92)
    dummy.position.set(x, 0, z)
    dummy.rotation.set(0, idx * 1.17, 0)
    dummy.scale.set(r * 1.02, r * (0.94 + (idx % 3) * 0.1), r * 1.02)
    dummy.updateMatrix()
    broadMesh.setMatrixAt(i, dummy.matrix)
    broadMesh.setColorAt(i, new Color(broadPalette[idx % broadPalette.length]))
  })

  conifers.forEach(({ x, z, r, idx }, i) => {
    placeBase(x, z, r * 0.85, idx, r * 1.05)
    dummy.position.set(x, 0, z)
    dummy.rotation.set(0, idx * 0.83, 0)
    dummy.scale.set(r * 0.84, r * (1.12 + (idx % 3) * 0.12), r * 0.84)
    dummy.updateMatrix()
    coniferMesh.setMatrixAt(i, dummy.matrix)
    coniferMesh.setColorAt(i, new Color(coniferPalette[idx % coniferPalette.length]))
  })

  willows.forEach(({ x, z, r, idx }, i) => {
    placeBase(x, z, r * 1.06, idx, r * 0.84)
    dummy.position.set(x, 0, z)
    dummy.rotation.set(0, idx * 1.41, 0)
    dummy.scale.set(r * 1.06, r * 0.92, r * 1.06)
    dummy.updateMatrix()
    willowMesh.setMatrixAt(i, dummy.matrix)
    willowMesh.setColorAt(i, new Color(willowPalette[idx % willowPalette.length]))
  })

  broadMesh.count = broads.length
  coniferMesh.count = conifers.length
  willowMesh.count = willows.length
  group.add(shade, trunks)
  if (broads.length) group.add(broadMesh)
  if (conifers.length) group.add(coniferMesh)
  if (willows.length) group.add(willowMesh)

  // Lakeside wetland rocks & reed tufts along the real central lake perimeter (strictly schematic decoration)
  const lakeRing = mobility.terrain.lakes[0]?.[0]
  if (lakeRing && lakeRing.length > 3) {
    const reedPts: Array<[number, number, number]> = []
    const rockPts: Array<[number, number, number]> = []
    for (let i = 1; i < lakeRing.length; i++) {
      const a = lakeRing[i - 1], b = lakeRing[i]
      const segLen = Math.hypot(b[0] - a[0], b[1] - a[1])
      const steps = Math.max(1, Math.floor(segLen / 11))
      for (let s = 0; s < steps; s++) {
        const t = (s + 0.5) / steps
        const x = a[0] + (b[0] - a[0]) * t
        const z = a[1] + (b[1] - a[1]) * t
        const h = (i * 19 + s * 7) % 10
        if (h < 6) reedPts.push([x, z, 0.85 + (h % 4) * 0.22])
        else rockPts.push([x, z, 0.75 + (h % 3) * 0.35])
      }
    }
    if (reedPts.length) {
      const reedGeo = new ConeGeometry(0.95, 1.7, 5)
      reedGeo.translate(0, 0.85, 0)
      const reedMat = new MeshStandardMaterial({ color: '#6b8e4e', roughness: 0.92, flatShading: true })
      const reeds = new InstancedMesh(reedGeo, reedMat, reedPts.length)
      const reedPalette = ['#5e8344', '#72944c', '#889652', '#527842']
      reedPts.forEach(([x, z, sc], idx) => {
        dummy.position.set(x, 0.32, z)
        dummy.rotation.set(0, idx * 1.1, 0)
        dummy.scale.set(sc * 1.35, sc * 0.95, sc * 1.35)
        dummy.updateMatrix()
        reeds.setMatrixAt(idx, dummy.matrix)
        reeds.setColorAt(idx, new Color(reedPalette[idx % reedPalette.length]))
      })
      group.add(reeds)
    }
    if (rockPts.length) {
      const rockGeo = new DodecahedronGeometry(1.15, 0)
      const rockMat = new MeshStandardMaterial({ color: '#8f938d', roughness: 0.94, flatShading: true })
      const rocks = new InstancedMesh(rockGeo, rockMat, rockPts.length)
      rockPts.forEach(([x, z, sc], idx) => {
        dummy.position.set(x, 0.38, z)
        dummy.rotation.set(idx * 0.4, idx * 1.3, 0)
        dummy.scale.set(sc * 1.3, sc * 0.45, sc * 1.05)
        dummy.updateMatrix()
        rocks.setMatrixAt(idx, dummy.matrix)
      })
      group.add(rocks)
    }
  }

  // Exact soccer field white paint lines (toggled with sport layer)
  if (decoration.field.length === 5) {
    const [a, b, c, d] = decoration.field.map(([x, n]) => new Vector3(x, 0.7, -n))
    const at = (u: number, v: number) => a.clone().lerp(b, u).lerp(d.clone().lerp(c, u), v)
    const lines: Vector3[] = []
    function box(left: number, top: number, right: number, bottom: number) {
      const corners = [at(left, top), at(left, bottom), at(right, bottom), at(right, top)]
      corners.forEach((p, i) => lines.push(p, corners[(i + 1) % 4]))
    }
    box(0.03, 0.04, 0.97, 0.96)
    box(0.03, 0.22, 0.18, 0.78)
    box(0.82, 0.22, 0.97, 0.78)
    lines.push(at(0.5, 0.04), at(0.5, 0.96))
    const center = at(0.5, 0.5)
    const circle = (i: number) =>
      center.clone().add(new Vector3(9 * Math.cos(i * Math.PI / 16), 0, 9 * Math.sin(i * Math.PI / 16)))
    for (let i = 0; i < 32; i++) lines.push(circle(i), circle(i + 1))
    group.add(
      new LineSegments(
        new BufferGeometry().setFromPoints(lines),
        new LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92, toneMapped: false }),
      ),
    )
  }
  return group
}
