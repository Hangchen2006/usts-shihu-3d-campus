import {
  BufferAttribute, type BufferGeometry, CanvasTexture, RepeatWrapping, SRGBColorSpace, Vector2,
} from 'three'

// Deterministic tileable periodic hash noise (seamless on [0, 1) x [0, 1))
function hash2(ix: number, iy: number, seed: number): number {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041)
  n = (n ^ (n >>> 13)) * 1274126177
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

function periodicNoise(u: number, v: number, period: number, seed: number): number {
  const x = u * period
  const y = v * period
  const x0 = Math.floor(x)
  const y0 = Math.floor(y)
  const fx = x - x0
  const fy = y - y0
  const sx = fx * fx * (3 - 2 * fx)
  const sy = fy * fy * (3 - 2 * fy)
  const ix0 = ((x0 % period) + period) % period
  const iy0 = ((y0 % period) + period) % period
  const ix1 = (ix0 + 1) % period
  const iy1 = (iy0 + 1) % period
  const a = hash2(ix0, iy0, seed)
  const b = hash2(ix1, iy0, seed)
  const c = hash2(ix0, iy1, seed)
  const d = hash2(ix1, iy1, seed)
  return (a * (1 - sx) + b * sx) * (1 - sy) + (c * (1 - sx) + d * sx) * sy
}

function tileableFbm(u: number, v: number, basePeriod: number, octaves: number, seed: number): number {
  let sum = 0
  let amp = 0.5
  let norm = 0
  let p = basePeriod
  for (let i = 0; i < octaves; i++) {
    sum += amp * periodicNoise(u, v, p, seed + i * 31)
    norm += amp
    amp *= 0.5
    p *= 2
  }
  return sum / norm
}

function makeCanvas(size: number) {
  const c = document.createElement('canvas')
  c.width = size
  c.height = size
  return { c, ctx: c.getContext('2d')! }
}

function toTexture(c: HTMLCanvasElement, srgb: boolean, anisotropy = 8): CanvasTexture {
  const tex = new CanvasTexture(c)
  tex.wrapS = RepeatWrapping
  tex.wrapT = RepeatWrapping
  tex.anisotropy = anisotropy
  if (srgb) tex.colorSpace = SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

function heightToNormalCanvas(heights: Float32Array, size: number, strength: number): HTMLCanvasElement {
  const { c, ctx } = makeCanvas(size)
  const img = ctx.createImageData(size, size)
  const data = img.data
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size
    const yp = (y + 1) % size
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size
      const xp = (x + 1) % size
      const dx = (heights[y * size + xp] - heights[y * size + xm]) * strength
      const dy = (heights[yp * size + x] - heights[ym * size + x]) * strength
      const nx = -dx
      const ny = -dy
      const nz = 1
      const inv = 1 / Math.hypot(nx, ny, nz)
      const o = (y * size + x) * 4
      data[o] = Math.round((nx * inv * 0.5 + 0.5) * 255)
      data[o + 1] = Math.round((ny * inv * 0.5 + 0.5) * 255)
      data[o + 2] = Math.round((nz * inv * 0.5 + 0.5) * 255)
      data[o + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  return c
}

function makeGrassSet(size: number, rich: boolean) {
  const { c, ctx } = makeCanvas(size)
  const img = ctx.createImageData(size, size)
  const h = new Float32Array(size * size)
  const seed = rich ? 101 : 211
  for (let y = 0; y < size; y++) {
    const v = y / size
    for (let x = 0; x < size; x++) {
      const u = x / size
      const macro = tileableFbm(u, v, 4, 3, seed)
      const mid = tileableFbm(u, v, 14, 3, seed + 50)
      const fine = periodicNoise(u, v, 64, seed + 99)
      const blade = hash2(x, y, seed + 149)
      const t = macro * 0.44 + mid * 0.28 + fine * 0.16 + blade * 0.12
      h[y * size + x] = mid * 0.45 + fine * 0.35 + blade * 0.20
      const o = (y * size + x) * 4
      if (rich) {
        // Deep lush architectural park lawn with sunlit clover dapple
        img.data[o] = Math.round(76 + t * 56)
        img.data[o + 1] = Math.round(118 + t * 58)
        img.data[o + 2] = Math.round(54 + t * 32)
      } else {
        // Balanced landscaped campus meadow (harmonizes seamlessly with surrounding Suzhou foothills)
        img.data[o] = Math.round(92 + t * 50)
        img.data[o + 1] = Math.round(130 + t * 48)
        img.data[o + 2] = Math.round(72 + t * 32)
      }
      img.data[o + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  return {
    map: toTexture(c, true),
    normalMap: toTexture(heightToNormalCanvas(h, size, 2.8), false),
  }
}

function makeAsphaltSet(size: number) {
  const { c, ctx } = makeCanvas(size)
  const img = ctx.createImageData(size, size)
  const h = new Float32Array(size * size)
  for (let y = 0; y < size; y++) {
    const v = y / size
    for (let x = 0; x < size; x++) {
      const u = x / size
      const macro = tileableFbm(u, v, 4, 3, 307)
      const mid = periodicNoise(u, v, 32, 331)
      const fine = periodicNoise(u, v, 96, 353)
      const speck = hash2(x, y, 389)
      const val = macro * 0.38 + mid * 0.22 + fine * 0.22 + speck * 0.18
      h[y * size + x] = fine * 0.55 + speck * 0.45
      const o = (y * size + x) * 4
      // Warm architectural asphalt grey — realistic aggregate texture at both aerial and eye level
      const base = 102 + val * 42
      img.data[o] = Math.round(base + 3)
      img.data[o + 1] = Math.round(base + 2)
      img.data[o + 2] = Math.round(base)
      img.data[o + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  return {
    map: toTexture(c, true),
    normalMap: toTexture(heightToNormalCanvas(h, size, 2.4), false),
  }
}

function makeStonePlasterSet(size: number) {
  const { c, ctx } = makeCanvas(size)
  const img = ctx.createImageData(size, size)
  const h = new Float32Array(size * size)
  for (let y = 0; y < size; y++) {
    const v = y / size
    for (let x = 0; x < size; x++) {
      const u = x / size
      const cloud = tileableFbm(u, v, 4, 3, 409)
      const fine = periodicNoise(u, v, 40, 439)
      const micro = hash2(x, y, 467)
      // Subtle neutral architectural limestone/plaster micro-grain — ZERO fake windows or floors
      const luma = 234 + (cloud - 0.5) * 20 + (fine - 0.5) * 12 + (micro - 0.5) * 10
      h[y * size + x] = cloud * 0.40 + fine * 0.35 + micro * 0.25
      const o = (y * size + x) * 4
      const clamped = Math.max(198, Math.min(255, Math.round(luma)))
      img.data[o] = clamped
      img.data[o + 1] = clamped
      img.data[o + 2] = Math.max(196, clamped - 1)
      img.data[o + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  return {
    map: toTexture(c, true),
    normalMap: toTexture(heightToNormalCanvas(h, size, 1.45), false),
  }
}

function makeSoccerTurf(size: number) {
  const { c, ctx } = makeCanvas(size)
  const img = ctx.createImageData(size, size)
  for (let y = 0; y < size; y++) {
    const v = y / size
    const stripe = Math.sin(v * Math.PI * 8) > 0 ? 1 : -1
    for (let x = 0; x < size; x++) {
      const u = x / size
      const grain = tileableFbm(u, v, 16, 3, 521)
      const o = (y * size + x) * 4
      img.data[o] = Math.round(78 + stripe * 8 + grain * 24)
      img.data[o + 1] = Math.round(138 + stripe * 11 + grain * 26)
      img.data[o + 2] = Math.round(68 + stripe * 4 + grain * 16)
      img.data[o + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  return toTexture(c, true)
}

function makeTrackTexture(size: number) {
  const { c, ctx } = makeCanvas(size)
  const img = ctx.createImageData(size, size)
  for (let y = 0; y < size; y++) {
    const v = y / size
    for (let x = 0; x < size; x++) {
      const u = x / size
      const n = tileableFbm(u, v, 16, 3, 613)
      const g = hash2(x, y, 641)
      const t = n * 0.6 + g * 0.4
      const o = (y * size + x) * 4
      img.data[o] = Math.round(176 + t * 34)
      img.data[o + 1] = Math.round(90 + t * 24)
      img.data[o + 2] = Math.round(68 + t * 18)
      img.data[o + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  return toTexture(c, true)
}

function makeWaterSet(size: number) {
  const h = new Float32Array(size * size)
  const { c, ctx } = makeCanvas(size)
  const img = ctx.createImageData(size, size)
  for (let y = 0; y < size; y++) {
    const v = y / size
    for (let x = 0; x < size; x++) {
      const u = x / size
      // Organic anisotropic fBm wind-driven lake ripples (zero regular sine-grid/waffle pattern)
      const warpU = (u + 0.08 * (tileableFbm(u, v, 4, 2, 701) - 0.5) + 1) % 1
      const warpV = (v + 0.05 * (tileableFbm(u, v, 4, 2, 733) - 0.5) + 1) % 1
      const broad = tileableFbm(warpU, warpV, 4, 3, 709)
      const windA = tileableFbm(warpU, (warpV * 2) % 1, 8, 3, 757)
      const fine = tileableFbm((u * 2) % 1, (v * 3) % 1, 16, 2, 787)
      h[y * size + x] = broad * 0.45 + windA * 0.38 + fine * 0.17

      // Subtle aquatic depth variation (silky reflections without blotchy spots)
      const dapple = Math.max(0.86, Math.min(1.0, 0.92 + (broad - 0.5) * 0.16))
      const o = (y * size + x) * 4
      img.data[o] = Math.round(230 * dapple)
      img.data[o + 1] = Math.round(244 * dapple)
      img.data[o + 2] = Math.round(252 * dapple)
      img.data[o + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  return {
    map: toTexture(c, true),
    normalMap: toTexture(heightToNormalCanvas(h, size, 1.55), false),
  }
}

function makeSoftShadowDisc(size: number) {
  const { c, ctx } = makeCanvas(size)
  const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size * 0.5)
  g.addColorStop(0, 'rgba(16, 38, 28, 0.40)')
  g.addColorStop(0.55, 'rgba(18, 42, 30, 0.20)')
  g.addColorStop(1, 'rgba(18, 42, 30, 0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

export function createPbrTextures() {
  const campus = makeGrassSet(512, false)
  const grass = makeGrassSet(512, true)
  const asphalt = makeAsphaltSet(512)
  const stone = makeStonePlasterSet(512)
  const soccer = makeSoccerTurf(256)
  const track = makeTrackTexture(128)
  const water = makeWaterSet(256)
  const shadowDisc = makeSoftShadowDisc(128)

  const all: CanvasTexture[] = [
    campus.map, campus.normalMap,
    grass.map, grass.normalMap,
    asphalt.map, asphalt.normalMap,
    stone.map, stone.normalMap,
    soccer, track, water.map, water.normalMap, shadowDisc,
  ]

  return {
    campus,
    grass,
    asphalt,
    stone,
    soccer,
    track,
    waterMap: water.map,
    waterNormal: water.normalMap,
    shadowDisc,
    normalScaleGround: new Vector2(0.55, 0.55),
    normalScaleRoad: new Vector2(0.45, 0.45),
    normalScaleBuilding: new Vector2(0.32, 0.32),
    normalScaleWater: new Vector2(0.38, 0.38),
    normalScaleCanal: new Vector2(0.28, 0.28),
    dispose() {
      for (const tex of all) tex.dispose()
    },
  }
}

export type PbrTextureSet = ReturnType<typeof createPbrTextures>

// Assign exact world-meter UVs to UV-less GLB BufferGeometries without altering vertex positions.
export function applyWorldUVs(geom: BufferGeometry, tileMeters: number, triplanar = false, offset = {x:0,y:0,z:0}) {
  const pos = geom.getAttribute('position')
  const norm = geom.getAttribute('normal')
  if (!pos) return
  const uvs = new Float32Array(pos.count * 2)
  const inv = 1 / tileMeters
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + offset.x
    const y = pos.getY(i) + offset.y
    const z = pos.getZ(i) + offset.z
    if (triplanar && norm) {
      const ax = Math.abs(norm.getX(i))
      const ay = Math.abs(norm.getY(i))
      const az = Math.abs(norm.getZ(i))
      if (ay >= ax && ay >= az) {
        uvs[i * 2] = x * inv
        uvs[i * 2 + 1] = z * inv
      } else if (ax >= az) {
        uvs[i * 2] = z * inv
        uvs[i * 2 + 1] = y * inv
      } else {
        uvs[i * 2] = x * inv
        uvs[i * 2 + 1] = y * inv
      }
    } else {
      uvs[i * 2] = x * inv
      uvs[i * 2 + 1] = z * inv
    }
  }
  geom.setAttribute('uv', new BufferAttribute(uvs, 2))
}

// Bake smooth ground-contact ambient occlusion onto L1 building extrusions (0..4.2 m).
// Grounds each volume naturally without painting any fake windows, doors, or floor lines.
export function applyBuildingContactAO(geom: BufferGeometry, roofHeight: number) {
  const pos = geom.getAttribute('position')
  const norm = geom.getAttribute('normal')
  if (!pos) return
  const colors = new Float32Array(pos.count * 3)
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i)
    const ny = norm ? norm.getY(i) : 0
    let shade = 1.0
    if (ny > 0.7) {
      shade = 1.01
    } else {
      const hFrac = Math.max(0, Math.min(1, y / Math.max(1, roofHeight)))
      const t = Math.min(1, y / 4.2)
      const ao = 0.77 + 0.23 * (t * (2 - t))
      shade = ao * (0.96 + 0.05 * hFrac)
    }
    colors[i * 3] = shade
    colors[i * 3 + 1] = shade
    colors[i * 3 + 2] = shade
  }
  geom.setAttribute('color', new BufferAttribute(colors, 3))
}
