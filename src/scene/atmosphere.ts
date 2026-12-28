import {
  ACESFilmicToneMapping, BackSide, CanvasTexture, Color, EquirectangularReflectionMapping,
  Fog, Mesh, MeshBasicMaterial, PMREMGenerator, SphereGeometry, SRGBColorSpace, Vector3,
  type DirectionalLight, type HemisphereLight, type Scene, type WebGLRenderer, type WebGLCubeRenderTarget,
} from 'three'

export type LightingMood = 'day' | 'golden' | 'morning'

export interface MoodPreset {
  id: LightingMood
  label: string
  sunPos: [number, number, number]
  sunColor: string
  sunIntensity: number
  fillPos: [number, number, number]
  fillColor: string
  fillIntensity: number
  hemiSky: string
  hemiGround: string
  hemiIntensity: number
  fogColor: string
  orbitFogNear: number
  orbitFogFar: number
  roamFogNear: number
  roamFogFar: number
  exposure: number
  waterColor: string
  waterSheen: number
  skyStops: Array<[number, string]>
  cloudLit: [number, number, number]
  cloudShade: [number, number, number]
  cloudCoverage: number
  sunGlow: string
  bgCss: string
}

export const moodPresets: Record<LightingMood, MoodPreset> = {
  day: {
    id: 'day',
    label: '晴朗日间',
    sunPos: [-780, 790, 520],
    sunColor: '#fff2d8',
    sunIntensity: 2.95,
    fillPos: [680, 540, -480],
    fillColor: '#beddff',
    fillIntensity: 0.44,
    hemiSky: '#b8dcff',
    hemiGround: '#597458',
    hemiIntensity: 0.80,
    fogColor: '#d4e7f2',
    orbitFogNear: 1850,
    orbitFogFar: 4600,
    roamFogNear: 140,
    roamFogFar: 740,
    exposure: 1.04,
    waterColor: '#2d7aa2',
    waterSheen: 2.1,
    skyStops: [
      [0.00, '#1f599e'],
      [0.20, '#4687c7'],
      [0.38, '#87bbe3'],
      [0.48, '#d4e8f4'],
      [0.52, '#d5e5e2'],
      [1.00, '#7c9b8d'],
    ],
    cloudLit: [255, 253, 248],
    cloudShade: [176, 198, 220],
    cloudCoverage: 0.54,
    sunGlow: 'rgba(255, 248, 224, 0.96)',
    bgCss: 'linear-gradient(180deg, #4b89c4 0%, #a5cde5 46%, #d9ebf5 100%)',
  },
  golden: {
    id: 'golden',
    label: '黄金黄昏',
    sunPos: [-1220, 310, 620],
    sunColor: '#ff9b48',
    sunIntensity: 3.45,
    fillPos: [720, 580, -560],
    fillColor: '#76a2e6',
    fillIntensity: 0.58,
    hemiSky: '#9db1da',
    hemiGround: '#635042',
    hemiIntensity: 0.78,
    fogColor: '#e6be94',
    orbitFogNear: 1450,
    orbitFogFar: 3900,
    roamFogNear: 105,
    roamFogFar: 620,
    exposure: 1.09,
    waterColor: '#3a6c8e',
    waterSheen: 2.35,
    skyStops: [
      [0.00, '#223e72'],
      [0.18, '#4a669a'],
      [0.32, '#b97e79'],
      [0.43, '#f3a462'],
      [0.50, '#ffd88e'],
      [0.55, '#bd9f83'],
      [1.00, '#55605a'],
    ],
    cloudLit: [255, 222, 168],
    cloudShade: [148, 114, 134],
    cloudCoverage: 0.52,
    sunGlow: 'rgba(255, 212, 128, 1.0)',
    bgCss: 'linear-gradient(180deg, #324c7e 0%, #c48066 48%, #f3c894 100%)',
  },
  morning: {
    id: 'morning',
    label: '清晨薄雾',
    sunPos: [980, 460, 440],
    sunColor: '#ffe0b3',
    sunIntensity: 2.68,
    fillPos: [-640, 560, -460],
    fillColor: '#c2ddf2',
    fillIntensity: 0.46,
    hemiSky: '#cce4f5',
    hemiGround: '#688274',
    hemiIntensity: 0.90,
    fogColor: '#d9eae6',
    orbitFogNear: 1400,
    orbitFogFar: 3800,
    roamFogNear: 95,
    roamFogFar: 560,
    exposure: 1.03,
    waterColor: '#3a86a2',
    waterSheen: 1.9,
    skyStops: [
      [0.00, '#3b72a2'],
      [0.22, '#78aac9'],
      [0.42, '#c0dae3'],
      [0.49, '#edf4ef'],
      [0.54, '#cadcd6'],
      [1.00, '#819a90'],
    ],
    cloudLit: [255, 250, 240],
    cloudShade: [188, 206, 214],
    cloudCoverage: 0.58,
    sunGlow: 'rgba(255, 238, 198, 0.95)',
    bgCss: 'linear-gradient(180deg, #6da0c2 0%, #bed8e0 48%, #e9f2ed 100%)',
  },
}

// Fast periodic hash noise in [0, 1] for seamless 360° equirectangular fBm clouds
function skyHash(ix: number, iy: number, seed: number): number {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041)
  n = (n ^ (n >>> 13)) * 1274126177
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

function skyNoise(u: number, v: number, px: number, py: number, seed: number): number {
  const x = u * px
  const y = v * py
  const x0 = Math.floor(x)
  const y0 = Math.floor(y)
  const fx = x - x0
  const fy = y - y0
  const sx = fx * fx * (3 - 2 * fx)
  const sy = fy * fy * (3 - 2 * fy)
  const ix0 = ((x0 % px) + px) % px
  const ix1 = (ix0 + 1) % px
  const iy0 = y0
  const iy1 = y0 + 1
  const a = skyHash(ix0, iy0, seed)
  const b = skyHash(ix1, iy0, seed)
  const c = skyHash(ix0, iy1, seed)
  const d = skyHash(ix1, iy1, seed)
  return (a * (1 - sx) + b * sx) * (1 - sy) + (c * (1 - sx) + d * sx) * sy
}

function cloudFbm(u: number, v: number, seed: number): number {
  let sum = 0
  let amp = 0.52
  let norm = 0
  let px = 5
  let py = 3
  for (let i = 0; i < 5; i++) {
    sum += amp * skyNoise(u, v, px, py, seed + i * 29)
    norm += amp
    amp *= 0.5
    px *= 2
    py *= 2
  }
  return sum / norm
}

// Three's equirectUv, expressed in canvas coordinates (top = zenith).
export function skySunPosition([x,y,z]: MoodPreset['sunPos']) {
  return {
    u: 0.5 + Math.atan2(z,x) / (2*Math.PI),
    v: 0.5 - Math.atan2(y,Math.hypot(x,z)) / Math.PI,
  }
}

// Procedural 1024×512 equirectangular sky with wispy domain-warped fBm clouds (zero circular blobs).
function drawSkyEquirectangular(preset: MoodPreset, previous: CanvasTexture | null): CanvasTexture {
  const w = 1024
  const h = 512
  const canvas: HTMLCanvasElement = previous?.image ?? document.createElement('canvas')
  if (!previous) {
    canvas.width = w
    canvas.height = h
  }
  const ctx = canvas.getContext('2d')!

  const grad = ctx.createLinearGradient(0, 0, 0, h)
  for (const [stop, color] of preset.skyStops) grad.addColorStop(stop, color)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, w, h)

  // Solar scattering halo + bright atmospheric glow
  const sun = skySunPosition(preset.sunPos)
  const sy = sun.v * h
  const haloR = preset.id === 'golden' ? 250 : 180
  for (const sx of [sun.u*w, (sun.u-1)*w, (sun.u+1)*w]) {
    if (sx < -haloR || sx > w + haloR) continue
    const sunGrad = ctx.createRadialGradient(sx, sy, 4, sx, sy, haloR)
    sunGrad.addColorStop(0, preset.sunGlow)
    sunGrad.addColorStop(0.14, preset.id === 'golden' ? 'rgba(255, 212, 132, 0.78)' : 'rgba(255, 250, 232, 0.55)')
    sunGrad.addColorStop(0.46, preset.id === 'golden' ? 'rgba(255, 170, 96, 0.28)' : 'rgba(255, 244, 212, 0.14)')
    sunGrad.addColorStop(1, 'rgba(255, 230, 180, 0)')
    ctx.fillStyle = sunGrad
    ctx.fillRect(0, 0, w, h)
  }

  // Composite feathery domain-warped fBm clouds across the upper hemisphere (rows 0..h*0.49)
  const img = ctx.getImageData(0, 0, w, h)
  const data = img.data
  const seed = preset.id === 'golden' ? 73 : preset.id === 'morning' ? 41 : 19
  const [lr, lg, lb] = preset.cloudLit
  const [sr, sg, sb] = preset.cloudShade
  const maxRow = Math.floor(h * 0.495)

  for (let y = 0; y < maxRow; y++) {
    const v = y / h
    // Fade clouds naturally near zenith and dissolve softly into horizon haze
    const zenithFade = Math.min(1, v / 0.10)
    const horizonFade = Math.min(1, (0.495 - v) / 0.11)
    const bandMask = zenithFade * horizonFade
    if (bandMask <= 0.005) continue
    // Perspective foreshortening near horizon makes distant clouds flatter & denser horizontally
    const vMapped = Math.pow(v * 2, 0.78) * 1.45

    for (let x = 0; x < w; x++) {
      const u = x / w
      const wu = (u + 0.06 * (skyNoise(u, vMapped, 4, 3, seed + 201) - 0.5) + 1) % 1
      const wv = vMapped + 0.05 * (skyNoise(u, vMapped, 4, 3, seed + 257) - 0.5)
      const n = cloudFbm(wu, wv, seed)
      const density = Math.max(0, (n - preset.cloudCoverage) / (1 - preset.cloudCoverage))
      if (density <= 0.002) continue

      const alpha = Math.min(0.88, Math.pow(density, 0.85) * 1.35 * bandMask)
      // Directional cloud self-lighting: brighter sunlit rims & upper billows, soft tinted underbelly
      const nUp = cloudFbm(wu, Math.max(0, wv - 0.025), seed)
      const sunDist = Math.hypot(((u - sun.u + 1.5) % 1) - 0.5, (v - sun.v) * 1.5)
      const rim = Math.max(0, 1 - sunDist * 2.4) * 0.35
      const lit = Math.max(0.18, Math.min(1, 0.58 + (n - nUp) * 3.2 + (1 - density) * 0.25 + rim))

      const cr = sr + (lr - sr) * lit
      const cg = sg + (lg - sg) * lit
      const cb = sb + (lb - sb) * lit
      const o = (y * w + x) * 4
      data[o] = Math.round(data[o] * (1 - alpha) + cr * alpha)
      data[o + 1] = Math.round(data[o + 1] * (1 - alpha) + cg * alpha)
      data[o + 2] = Math.round(data[o + 2] * (1 - alpha) + cb * alpha)
    }
  }
  ctx.putImageData(img, 0, 0)

  const tex = previous ?? new CanvasTexture(canvas)
  tex.mapping = EquirectangularReflectionMapping
  tex.colorSpace = SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

export function createAtmosphere(
  renderer: WebGLRenderer,
  scene: Scene,
  sun: DirectionalLight,
  fill: DirectionalLight,
  hemi: HemisphereLight,
) {
  renderer.toneMapping = ACESFilmicToneMapping
  const pmrem = new PMREMGenerator(renderer)
  pmrem.compileEquirectangularShader()

  const skyGeo = new SphereGeometry(2200, 36, 24)
  // SphereGeometry increases U in the opposite direction to the PMREM lookup.
  const uv = skyGeo.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i))
  const skyMat = new MeshBasicMaterial({ side: BackSide, depthWrite: false, fog: false })
  const skyDome = new Mesh(skyGeo, skyMat)
  skyDome.name = 'SkyDome'
  skyDome.renderOrder = -10
  skyDome.visible = false
  scene.add(skyDome)

  let currentMood: LightingMood = 'day'
  let skyTex: CanvasTexture | null = null
  let envRT: WebGLCubeRenderTarget | null = null

  function setMood(mood: LightingMood, isRoaming: boolean, isPlan: boolean, hasSurroundings: boolean) {
    const p = moodPresets[mood]
    // All three presets use the same dimensions. Keep a single canvas and
    // PMREM output, including when React replays the initial day selection.
    if (!skyTex || currentMood !== mood) {
      skyTex = drawSkyEquirectangular(p, skyTex)
      envRT = pmrem.fromEquirectangular(skyTex, envRT)
      scene.environment = envRT.texture
      if (!skyMat.map) {
        skyMat.map = skyTex
        skyMat.needsUpdate = true
      }
      currentMood = mood
    }

    sun.color.set(p.sunColor)
    sun.intensity = p.sunIntensity
    sun.position.set(...p.sunPos)
    sun.shadow.camera.updateProjectionMatrix()

    fill.color.set(p.fillColor)
    fill.intensity = p.fillIntensity
    fill.position.set(...p.fillPos)

    hemi.color.set(p.hemiSky)
    hemi.groundColor.set(p.hemiGround)
    hemi.intensity = p.hemiIntensity

    renderer.toneMappingExposure = p.exposure
    syncView(isRoaming, isPlan, hasSurroundings)
    return p
  }

  function syncView(isRoaming: boolean, isPlan: boolean, hasSurroundings: boolean) {
    const p = moodPresets[currentMood]
    skyDome.visible = isRoaming
    if (isRoaming) {
      scene.fog = new Fog(p.fogColor, p.roamFogNear, p.roamFogFar)
    } else if (!isPlan && hasSurroundings) {
      scene.fog = new Fog(p.fogColor, p.orbitFogNear, p.orbitFogFar)
    } else {
      scene.fog = null
    }
  }

  function updateSkyCenter(x: number, z: number) {
    skyDome.position.set(x, 0, z)
  }

  function getPreset() {
    return moodPresets[currentMood]
  }

  function dispose() {
    scene.remove(skyDome)
    skyMat.map = null
    scene.environment = null
    if (skyTex) skyTex.dispose()
    if (envRT) envRT.dispose()
    skyTex = null
    envRT = null
    pmrem.dispose()
    skyGeo.dispose()
    skyMat.dispose()
  }

  return {
    setMood,
    syncView,
    updateSkyCenter,
    getPreset,
    getMood: () => currentMood,
    getWaterColor: () => new Color(moodPresets[currentMood].waterColor),
    getSunDirection: () => new Vector3(...moodPresets[currentMood].sunPos).normalize(),
    dispose,
  }
}

export type Atmosphere = ReturnType<typeof createAtmosphere>
