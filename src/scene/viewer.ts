import {
  AxesHelper, Color, DirectionalLight, EdgesGeometry, GridHelper, HemisphereLight, InstancedMesh,
  LineBasicMaterial, LineSegments, MathUtils, Mesh, MeshPhysicalMaterial, MeshStandardMaterial,
  MOUSE, OrthographicCamera, PCFShadowMap, PlaneGeometry, Raycaster, Scene, ShadowMaterial, TOUCH,
  Vector2, WebGLRenderer, type Group,
} from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { loadCampus, disposeObject, type Campus } from '../data/load.ts'
import type { ModelBuilding } from '../data/schema.ts'
import modelUrl from '../../models/generated/shihu.glb?url'
import { makeLandscape } from './landscape.ts'
import { routeOverlay } from './route.ts'
import type { Route } from '../navigation/network.ts'
import { mobility } from '../navigation/campus.ts'
import { createRoam, type Pose } from './roam.ts'
import { applyBuildingContactAO, applyWorldUVs, createPbrTextures } from './pbrTextures.ts'
import { createAtmosphere, moodPresets, type LightingMood } from './atmosphere.ts'
import { makeSurroundings } from './surroundings.ts'

export { moodPresets, type LightingMood }

export const defaultLayers = {
  buildings: true,
  road: true,
  water: true,
  sport: true,
  landscape: true,
  surroundings: true,
  labels: true,
  axes: false,
}
export type Layers = typeof defaultLayers
export type View = 'orbit' | 'plan'
export type QualityTier = 'low' | 'medium' | 'high'
export type ColorMode = 'architecture' | 'quality'
export type Marker = { data: ModelBuilding, x: number, y: number }
export interface HoverInfo { data: ModelBuilding, x: number, y: number }
export interface Frame { north: number, scale: number, markers: Marker[], view: View }
export interface Overview { total: number, named: number, verified: number, heights: number, roads: number, timestamp: string }
export interface Callbacks {
  panelBounds?: () => DOMRect | undefined
  onSelect: (data: ModelBuilding | null) => void
  onFrame: (frame: Frame) => void
  onReady: (summary: Overview) => void
  onError: (message: string) => void
  onHover?: (hover: HoverInfo | null) => void
  onRoam?: (pose: Pose | null) => void
  onQuality?: (tier: QualityTier) => void
}

export function getDefaultQuality(width: number): QualityTier {
  return width < 720 ? 'low' : 'medium'
}

// Curated presentation priority only. All coordinates and names come strictly from GLB metadata.
const primaryLabelIds = [
  '001', '002', '003', '004', '014', '020', '024', '018', '008', '016', '019', '010', '005', '021',
].map(n => 'SH-BLD-' + n)

const qualitySettings: Record<QualityTier, { dpr: number, shadows: boolean, shadowSize: number, treeShadows: boolean, distantForest: boolean }> = {
  low: { dpr: 1.0, shadows: false, shadowSize: 512, treeShadows: false, distantForest: false },
  medium: { dpr: 1.5, shadows: true, shadowSize: 1024, treeShadows: true, distantForest: true },
  high: { dpr: 2.0, shadows: true, shadowSize: 2048, treeShadows: true, distantForest: true },
}

const colorSelected = new Color('#119f91')
const colorHoverBoost = new Color('#1d8f82')
const colorQualityVerified = new Color('#58b496')
const colorQualityEstimated = new Color('#e5b45c')
const colorEstimatedArch = new Color('#cfdbe3')

function architectureColor(data: ModelBuilding, fallback: Color): Color {
  if (data.position_quality !== 'verified') return colorEstimatedArch.clone()
  switch (data.category) {
    case 'library': return new Color('#f5eee0')
    case 'dining': return new Color('#eddbc4')
    case 'research': return new Color('#e9e3d5')
    case 'campus_service': return new Color('#ece3d2')
    case 'academic': return new Color('#f2ecdf')
    default: return fallback.clone()
  }
}

export function shortMarkerLabel(name: string): string {
  return name.startsWith('苏州科技大学') && name.length > 6 ? name.slice(6) : name
}

export function createViewer(canvas: HTMLCanvasElement, events: Callbacks, empty = false) {
  const abort = new AbortController()
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.shadowMap.type = PCFShadowMap
  renderer.shadowMap.autoUpdate = false

  const scene = new Scene()
  const camera = new OrthographicCamera(-1, 1, 1, -1, 1, 7200)
  const controls = new OrbitControls(camera, canvas)
  controls.maxPolarAngle = Math.PI * 0.42
  controls.screenSpacePanning = false
  controls.zoomToCursor = true
  controls.rotateSpeed = 0.55

  // Three-point physical architecture lighting driven by atmosphere mood presets
  const sun = new DirectionalLight(0xfff2d8, 2.95)
  sun.position.set(-780, 790, 520)
  Object.assign(sun.shadow.camera, { left: -940, right: 940, top: 940, bottom: -940, near: 1, far: 2800 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.bias = -0.00035
  sun.shadow.normalBias = 0.78
  sun.shadow.radius = 2.0
  sun.castShadow = true

  const fill = new DirectionalLight(0xcde6ff, 0.58)
  fill.position.set(680, 540, -480)
  fill.castShadow = false

  const hemi = new HemisphereLight(0xc7e2ff, 0x758e76, 1.05)
  scene.add(hemi, sun, fill)

  const pbr = createPbrTextures()
  const atmosphere = createAtmosphere(renderer, scene, sun, fill, hemi)

  // Diorama shadow catcher used only when surrounding terrain is toggled off
  const shadow = new Mesh(new PlaneGeometry(3600, 3600), new ShadowMaterial({ opacity: 0.11, color: 0x20474e }))
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = -32
  shadow.receiveShadow = true
  shadow.visible = false
  scene.add(shadow)

  // Matte fallback apron used only during first-person roaming if surroundings are toggled off
  const horizon = new Mesh(
    new PlaneGeometry(4400, 4400),
    new MeshStandardMaterial({ color: '#d7e6e1', roughness: 0.98, metalness: 0 }),
  )
  horizon.rotation.x = -Math.PI / 2
  horizon.position.y = -0.24
  horizon.receiveShadow = false
  horizon.visible = false
  scene.add(horizon)

  const grid = new GridHelper(2400, 24, 0x376660, 0x729996)
  grid.position.y = 1
  grid.material.transparent = true
  grid.material.opacity = 0.38
  const axes = new AxesHelper(175)
  axes.position.y = 2
  if (!Array.isArray(axes.material)) axes.material.depthTest = false
  axes.renderOrder = 10
  scene.add(grid, axes)

  const surroundings = empty ? null : makeSurroundings(pbr)
  if (surroundings) {
    surroundings.group.visible = false
    scene.add(surroundings.group)
  }

  const landscape = empty ? null : makeLandscape(pbr.shadowDisc)
  if (landscape) {
    landscape.visible = false
    scene.add(landscape)
  }

  let campus: Campus | undefined
  let baseMesh: Mesh | null = null
  const campusWaterMats: Array<{ mat: MeshPhysicalMaterial, isCanal: boolean }> = []
  let layers = { ...defaultLayers, axes: empty }
  let quality: QualityTier = getDefaultQuality(Math.max(1, canvas.clientWidth || window.innerWidth))
  let userPickedQuality = false
  let colorMode: ColorMode = 'architecture'
  let mood: LightingMood = 'day'
  let width = 1, height = 1, scale = 1, view: View = 'orbit'
  let portrait = false
  let selected: string | null = null
  let hovered: string | null = null
  let lastShadowSize = 1024

  const glbColors = new Map<string, Color>()
  const edgeMats = new Map<string, LineBasicMaterial>()
  const ray = new Raycaster()
  let renderId = 0
  let overlay: Group | undefined
  let activeRoute: Route | null = null
  const pickable: Mesh[] = []
  let walking = false
  const roam = createRoam(canvas, invalidate, pose => {
    atmosphere.updateSkyCenter(pose.point[0], pose.point[1])
    events.onRoam?.(pose)
  })
  const outlines: LineSegments[] = []
  let showingEdges = true

  // Initialize daylight PBR atmosphere & PMREM environment map once
  atmosphere.setMood(mood, false, false, false)

  function syncWaterMood() {
    const preset = atmosphere.getPreset()
    surroundings?.updateMood(preset.waterColor, preset.waterSheen)
    const lakeCol = new Color(preset.waterColor)
    const canalCol = lakeCol.clone().lerp(new Color('#7dc5d8'), 0.22)
    for (const entry of campusWaterMats) {
      entry.mat.color.copy(entry.isCanal ? canalCol : lakeCol)
      entry.mat.envMapIntensity = entry.isCanal ? preset.waterSheen * 0.88 : preset.waterSheen
    }
  }

  function syncEnvironmentVisibility() {
    const showSurroundings = !!campus && layers.surroundings && !empty
    if (surroundings) surroundings.group.visible = showSurroundings
    if (baseMesh) baseMesh.visible = !showSurroundings
    shadow.visible = !!campus && !showSurroundings && !walking
    horizon.visible = walking && !showSurroundings
    atmosphere.syncView(walking, view === 'plan', showSurroundings)
  }

  function setMood(next: LightingMood) {
    mood = next
    const showSurroundings = !!campus && layers.surroundings && !empty
    atmosphere.setMood(mood, walking, view === 'plan', showSurroundings)
    syncWaterMood()
    renderer.shadowMap.needsUpdate = true
    invalidate()
  }

  function setRoaming(next: boolean) {
    if (walking === next || !campus) return
    walking = next
    controls.enabled = !walking
    start = null
    isPointerDown = false
    clearHover()
    if (walking) {
      const focus = selected ? campus.buildings.get(selected)?.mesh.position : undefined
      showRoute(null)
      select(null)
      grid.visible = axes.visible = false
      syncEnvironmentVisibility()
      applyBuildingVisuals()
      roam.enter(focus ? [focus.x, focus.z] : undefined)
    } else {
      roam.exit()
      grid.visible = axes.visible = layers.axes
      syncEnvironmentVisibility()
      applyBuildingVisuals()
      events.onRoam?.(null)
    }
    invalidate()
  }

  function applyBuildingVisuals() {
    if (!campus) return
    campus.buildings.forEach(({ mesh, data }, key) => {
      const isSelected = key === selected
      const isHovered = !isSelected && key === hovered
      const base = colorMode === 'quality'
        ? (data.position_quality === 'verified' ? colorQualityVerified : colorQualityEstimated)
        : architectureColor(data, glbColors.get(key)!)

      if (isSelected) {
        mesh.material.color.copy(colorSelected)
        mesh.material.emissive.setHex(0x073b36)
      } else if (isHovered) {
        mesh.material.color.copy(base).lerp(colorHoverBoost, 0.24)
        mesh.material.emissive.setHex(0x052420)
      } else {
        mesh.material.color.copy(base)
        mesh.material.emissive.setHex(0)
      }

      const edge = edgeMats.get(key)
      if (edge) {
        if (isSelected) {
          edge.color.set('#084b44')
          edge.opacity = 0.92
        } else if (isHovered) {
          edge.color.set('#146a60')
          edge.opacity = 0.62
        } else if (colorMode === 'quality') {
          edge.color.set(data.position_quality === 'verified' ? '#1e6b54' : '#8a5d17')
          edge.opacity = 0.42
        } else {
          edge.color.set(data.position_quality === 'verified' ? '#4d6765' : '#657b8a')
          edge.opacity = walking
            ? (data.position_quality === 'verified' ? 0.36 : 0.30)
            : (data.position_quality === 'verified' ? 0.26 : 0.22)
        }
      }
    })
  }

  function applyQuality() {
    const cfg = qualitySettings[quality]
    renderer.shadowMap.enabled = cfg.shadows
    renderer.shadowMap.needsUpdate = true
    events.onQuality?.(quality)
    if (cfg.shadows && lastShadowSize !== cfg.shadowSize) {
      lastShadowSize = cfg.shadowSize
      sun.shadow.mapSize.set(cfg.shadowSize, cfg.shadowSize)
      sun.shadow.map?.dispose()
      sun.shadow.map = null
    }
    const ratio = Math.min(devicePixelRatio, cfg.dpr)
    if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio)
    if (landscape) {
      landscape.traverse(obj => {
        if (obj instanceof InstancedMesh && obj.userData.treeCrowns) {
          obj.castShadow = cfg.treeShadows
        }
      })
    }
    if (surroundings) {
      surroundings.setForestVisible(cfg.distantForest)
    }
    invalidate()
  }

  function buildCandidateLabels(): string[] {
    if (!campus) return []
    const seen = new Set<string>()
    const ordered: string[] = []
    if (selected && campus.buildings.get(selected)?.data.name) {
      ordered.push(selected)
      seen.add(selected)
    }
    for (const id of primaryLabelIds) {
      if (!seen.has(id) && campus.buildings.has(id)) {
        ordered.push(id)
        seen.add(id)
      }
    }
    // When zoomed in, surface additional real named OSM buildings subject to collision avoidance.
    if (camera.zoom >= 1.75) {
      for (const [id, item] of campus.buildings) {
        if (!seen.has(id) && item.data.name) {
          ordered.push(id)
          seen.add(id)
        }
      }
    }
    return ordered
  }

  function render() {
    renderId = 0
    // Far outlines are subpixel at low resolution. Keep all pickable meshes.
    const edges = quality !== 'low' || (!walking && camera.zoom >= 1.75)
    if (showingEdges !== edges) {
      showingEdges = edges
      for (const edge of outlines) edge.visible = edges
    }
    renderer.render(scene, walking ? roam.camera : camera)
    if (walking) return
    const markers: Marker[] = []
    if (layers.buildings && layers.labels && campus && !activeRoute) {
      const maxRightPad = width < 760 ? 60 : 80
      const minY = width < 760 ? 84 : 96
      const maxY = height - (width < 760 ? 112 : 84)
      const dy = width < 600 ? 52 : 58
      const charPx = width < 600 ? 11.5 : 13.5
      const placed: Array<{ x: number, y: number, hw: number }> = []

      for (const id of buildCandidateLabels()) {
        const item = campus.buildings.get(id)
        if (!item?.data.name) continue
        const label = shortMarkerLabel(item.data.name)
        const hw = Math.ceil((label.length * charPx + (width < 600 ? 34 : 44)) / 2)
        const pos = item.mesh.position.clone()
        pos.y += item.data.displayHeight_m
        pos.project(camera)
        const x = width * (1 + pos.x) / 2
        const y = height * (1 - pos.y) / 2
        if (x - hw < 12 || x + hw > width - maxRightPad || y < minY || y > maxY) continue
        if (placed.some(m => Math.abs(m.x - x) < (m.hw + hw + 14) && Math.abs(m.y - y) < dy)) continue
        placed.push({ x, y, hw })
        markers.push({ data: item.data, x, y })
      }
    }
    events.onFrame({ markers, scale: scale * camera.zoom, north: controls.getAzimuthalAngle(), view })
  }

  function invalidate() {
    if (!renderId && !abort.signal.aborted) renderId = requestAnimationFrame(render)
  }
  controls.addEventListener('change', invalidate)

  function layout() {
    width = Math.max(1, canvas.clientWidth)
    height = Math.max(1, canvas.clientHeight)
    roam.camera.aspect = width / height
    roam.camera.updateProjectionMatrix()
    if (portrait !== (height > width * 1.18)) {
      portrait = !portrait
      setView(view)
      if (selected && !walking) focus(selected)
      return
    }
    const small = width < 720
    if (!userPickedQuality) {
      quality = getDefaultQuality(width)
    }
    const tall = portrait && view === 'orbit'
    const span = view === 'plan' ? 1670 : tall ? 950 : 1590
    const depth = view === 'plan' ? 965 : tall ? 1570 : 810
    scale = Math.min(width * (small ? 0.93 : 0.86) / span, height * (small ? 0.64 : 0.73) / depth)
    const w = width / scale / 2, h = height / scale / 2
    Object.assign(camera, { left: -w, right: w, top: h, bottom: -h })
    controls.minZoom = 0.6
    controls.maxZoom = Math.max(8, 6 / scale)
    camera.updateProjectionMatrix()
    const size = renderer.getSize(new Vector2())
    if (size.x !== width || size.y !== height) renderer.setSize(width, height, false)
    applyQuality()
    if (activeRoute && view === 'plan') fitRoute(activeRoute)
  }

  // The UI can be a side panel even on a narrow landscape phone. Measure its
  // actual position, including safe-area insets, only when fitting a target.
  function mapArea() {
    const panel = events.panelBounds?.()
    const drawer = panel ? panel.left < width * .1 : width <= 760 && height > 520
    const right = drawer ? width : panel?.left ?? width * .62
    const top = 72
    const bottom = drawer ? panel?.top ?? height * .44 : height - 70
    return { drawer, right, top, bottom }
  }

  function fitRoute(route: Route) {
    const xs = route.path.map(s => s.point[0]), zs = route.path.map(s => s.point[1])
    const { right, top, bottom } = mapArea()
    const room = Math.min(bottom - top, height * .62)
    const ppm = Math.min(room / (Math.max(...zs) - Math.min(...zs) + 20), right * .8 / (Math.max(...xs) - Math.min(...xs) + 20))
    camera.zoom = MathUtils.clamp(ppm / scale, controls.minZoom, controls.maxZoom)
    camera.updateProjectionMatrix()
    const x = (Math.max(...xs) + Math.min(...xs)) / 2 + (width - right) / (2 * scale * camera.zoom)
    const z = (Math.max(...zs) + Math.min(...zs)) / 2 + (height - top - bottom) / (2 * scale * camera.zoom)
    controls.target.set(x, 0, z)
    camera.position.set(x, 2200, z + .01)
    controls.update()
    invalidate()
  }

  function showRoute(route: Route | null) {
    clearHover()
    if (overlay) {
      scene.remove(overlay)
      disposeObject(overlay)
      overlay = undefined
    }
    activeRoute = route
    if (route) {
      overlay = routeOverlay(route)
      scene.add(overlay)
      setView('plan')
    }
    invalidate()
  }

  function setView(next: View) {
    view = next
    controls.enableRotate = next === 'orbit'
    controls.mouseButtons.LEFT = next === 'orbit' ? MOUSE.ROTATE : MOUSE.PAN
    controls.touches.ONE = next === 'orbit' ? TOUCH.ROTATE : TOUCH.PAN
    controls.target.set(0, 0, 0)
    camera.zoom = 1
    if (view === 'plan') camera.position.set(0, 2200, 0.01)
    else if (portrait) camera.position.set(-1150, 1900, 235)
    else camera.position.set(-190, 1570, 1570)
    controls.update()
    syncEnvironmentVisibility()
    layout()
  }

  function north() {
    const offset = camera.position.clone().sub(controls.target)
    offset.set(0, offset.y, Math.hypot(offset.x, offset.z))
    camera.position.copy(controls.target).add(offset)
    controls.update()
    invalidate()
  }

  function zoom(factor: number) {
    camera.zoom = MathUtils.clamp(camera.zoom * factor, controls.minZoom, controls.maxZoom)
    camera.updateProjectionMatrix()
    controls.update()
    invalidate()
  }

  function select(id: string | null) {
    const item = id && campus?.buildings.get(id)
    selected = item && layers.buildings ? id : null
    applyBuildingVisuals()
    events.onSelect(selected && item ? item.data : null)
    invalidate()
  }

  function focus(id: string) {
    const item = campus?.buildings.get(id)
    if (!item) return
    if (!layers.buildings) setLayers({ ...layers, buildings: true })
    const offset = camera.position.clone().sub(controls.target)
    const targetPos = item.mesh.position.clone()
    targetPos.y = 0
    controls.target.copy(targetPos)
    camera.position.copy(targetPos).add(offset)
    const minFocusZoom = view === 'plan' ? 2.4 : 2.1
    if (camera.zoom < minFocusZoom) {
      camera.zoom = MathUtils.clamp(minFocusZoom, controls.minZoom, controls.maxZoom)
      camera.updateProjectionMatrix()
    }
    controls.update()
    // Leave the focused roof in the visible area beside/above the detail panel.
    const { drawer, right } = mapArea()
    const shift = new Vector2((width - right) / 2, drawer ? height * .19 : 0)
    const delta = camera.position.clone().set(shift.x, -shift.y, 0)
      .multiplyScalar(1 / (scale * camera.zoom)).applyQuaternion(camera.quaternion)
    const along = camera.position.clone().sub(controls.target)
    if (along.y > 0) delta.addScaledVector(along, -delta.y / along.y)
    camera.position.add(delta)
    controls.target.add(delta)
    controls.update()
    select(id)
  }

  function setLayers(next: Layers) {
    layers = next
    grid.visible = axes.visible = next.axes && !walking
    renderer.shadowMap.needsUpdate = true
    if (landscape) {
      landscape.visible = !!campus && next.landscape
      landscape.children.forEach(obj => { if (obj instanceof LineSegments) obj.visible = next.sport })
    }
    syncEnvironmentVisibility()
    if (!next.buildings && selected) select(null)
    if (!next.buildings && hovered) {
      hovered = null
      events.onHover?.(null)
    }
    campus?.scene.traverse(obj => {
      const layer = obj.userData.layer
      if (layer === 'building') obj.visible = next.buildings
      if (layer === 'road') obj.visible = next.road
      if (layer === 'lake' || layer === 'canal') obj.visible = next.water
      if (layer === 'sport') obj.visible = next.sport
    })
    invalidate()
  }

  function setQuality(tier: QualityTier) {
    userPickedQuality = true
    quality = tier
    applyQuality()
  }

  function setColorMode(mode: ColorMode) {
    colorMode = mode
    applyBuildingVisuals()
    invalidate()
  }

  function getBuildings(): ModelBuilding[] {
    return campus ? [...campus.buildings.values()].map(item => item.data) : []
  }

  // Pointer click selection & lightweight desktop hover inspection
  let start: Vector2 | null = null
  let isPointerDown = false
  let hoverRaf = 0
  let lastMove: { clientX: number, clientY: number } | null = null

  function pickAt(clientX: number, clientY: number): ModelBuilding | null {
    if (!campus || !layers.buildings) return null
    const rect = canvas.getBoundingClientRect()
    ray.setFromCamera(
      new Vector2(2 * (clientX - rect.left) / width - 1, 1 - 2 * (clientY - rect.top) / height),
      camera,
    )
    const hit = ray.intersectObjects(pickable, false)[0]
    return hit ? (campus.buildings.get(hit.object.userData.building_id)?.data ?? null) : null
  }

  function clearHover() {
    lastMove = null
    if (hovered !== null) {
      hovered = null
      canvas.style.cursor = ''
      applyBuildingVisuals()
      events.onHover?.(null)
      invalidate()
    }
  }

  canvas.addEventListener('pointerdown', e => {
    if (walking) return
    isPointerDown = true
    clearHover()
    start = e.button === 0 && e.isPrimary ? new Vector2(e.clientX, e.clientY) : null
  }, { signal: abort.signal })

  canvas.addEventListener('pointercancel', () => {
    isPointerDown = false
    start = null
    clearHover()
  }, { signal: abort.signal })

  canvas.addEventListener('pointerleave', () => {
    isPointerDown = false
    clearHover()
  }, { signal: abort.signal })

  canvas.addEventListener('pointermove', e => {
    if (walking || activeRoute || e.pointerType !== 'mouse' || isPointerDown || !campus || !layers.buildings) return
    lastMove = { clientX: e.clientX, clientY: e.clientY }
    if (hoverRaf) return
    hoverRaf = requestAnimationFrame(() => {
      hoverRaf = 0
      if (!lastMove || isPointerDown) return
      const hit = pickAt(lastMove.clientX, lastMove.clientY)
      const nextId = hit?.building_id ?? null
      const rect = canvas.getBoundingClientRect()
      if (nextId !== hovered) {
        hovered = nextId
        canvas.style.cursor = nextId ? 'pointer' : ''
        applyBuildingVisuals()
        invalidate()
      }
      events.onHover?.(hit ? { data: hit, x: lastMove.clientX - rect.left, y: lastMove.clientY - rect.top } : null)
    })
  }, { signal: abort.signal })

  canvas.addEventListener('pointerup', e => {
    isPointerDown = false
    if (walking || activeRoute) { start = null; return }
    if (!campus || !layers.buildings || !start || start.distanceTo(new Vector2(e.clientX, e.clientY)) > 5) {
      start = null
      return
    }
    start = null
    const hit = pickAt(e.clientX, e.clientY)
    select(hit?.building_id ?? null)
  }, { signal: abort.signal })

  canvas.addEventListener('webglcontextlost', () => {
    setRoaming(false)
    events.onError('图形上下文丢失，请重试或关闭其他三维页面。')
  }, { signal: abort.signal })

  const observer = new ResizeObserver(layout)
  observer.observe(canvas)
  setView('orbit')
  setLayers(layers)

  if (empty) events.onReady({ total: 0, named: 0, verified: 0, heights: 0, roads: 0, timestamp: '' })
  else loadCampus(modelUrl, abort.signal).then(result => {
    if (abort.signal.aborted) return disposeObject(result.scene)
    if (mobility.timestamp !== result.timestamp || result.buildings.size !== mobility.terrain.buildings.length) {
      disposeObject(result.scene)
      throw Error('路网与模型版本不一致，请重新生成数据。')
    }
    campus = result
    scene.add(result.scene)

    // Upgrade runtime surface materials with world-meter PBR maps & reflective water
    // without mutating any GLB vertex coordinates or building footprints.
    const replacedMats = new Set<MeshStandardMaterial>()
    const preset = atmosphere.getPreset()

    result.scene.traverse(obj => {
      if (!(obj instanceof Mesh)) return
      const layer = obj.userData.layer
      const style = obj.userData.style as string | undefined
      obj.receiveShadow = true
      obj.castShadow = layer === 'base' || layer === 'building'
      if (!(obj.material instanceof MeshStandardMaterial)) return

      if (layer === 'lake' || layer === 'canal') {
        const isCanal = layer === 'canal'
        applyWorldUVs(obj.geometry, isCanal ? 14 : 24, false)
        replacedMats.add(obj.material)
        const waterMat = new MeshPhysicalMaterial({
          color: new Color(preset.waterColor),
          map: pbr.waterMap,
          roughness: isCanal ? 0.10 : 0.04,
          metalness: isCanal ? 0.10 : 0.15,
          clearcoat: 1.0,
          clearcoatRoughness: isCanal ? 0.08 : 0.04,
          ior: 1.333,
          normalMap: pbr.waterNormal,
          normalScale: isCanal ? pbr.normalScaleCanal : pbr.normalScaleWater,
          envMapIntensity: isCanal ? preset.waterSheen * 0.88 : preset.waterSheen,
        })
        obj.material = waterMat
        campusWaterMats.push({ mat: waterMat, isCanal })
      } else if (layer === 'base') {
        baseMesh = obj
        obj.material.color.set('#8ea59b')
        obj.material.roughness = 0.94
      } else if (layer === 'campus') {
        applyWorldUVs(obj.geometry, 26, false)
        obj.material.color.set('#d8e6ce')
        obj.material.map = pbr.campus.map
        obj.material.normalMap = pbr.campus.normalMap
        obj.material.normalScale = pbr.normalScaleGround
        obj.material.roughness = 0.94
        obj.material.metalness = 0
        obj.material.envMapIntensity = 0.50
        obj.material.needsUpdate = true
      } else if (layer === 'grass') {
        applyWorldUVs(obj.geometry, 16, false)
        obj.material.color.set('#deecd2')
        obj.material.map = pbr.grass.map
        obj.material.normalMap = pbr.grass.normalMap
        obj.material.normalScale = pbr.normalScaleGround
        obj.material.roughness = 0.92
        obj.material.metalness = 0
        obj.material.envMapIntensity = 0.50
        obj.material.needsUpdate = true
      } else if (layer === 'road') {
        if (style === 'curb') {
          applyWorldUVs(obj.geometry, 6, false)
          obj.material.color.set('#d9ded9')
          obj.material.map = pbr.stone.map
          obj.material.roughness = 0.9
          obj.material.envMapIntensity = 0.52
        } else {
          applyWorldUVs(obj.geometry, 9, false)
          obj.material.color.set('#cfd4d2')
          obj.material.map = pbr.asphalt.map
          obj.material.normalMap = pbr.asphalt.normalMap
          obj.material.normalScale = pbr.normalScaleRoad
          obj.material.roughness = 0.88
          obj.material.metalness = 0.02
          obj.material.envMapIntensity = 0.62
        }
        obj.material.needsUpdate = true
      } else if (layer === 'sport') {
        if (style === 'soccer') {
          applyWorldUVs(obj.geometry, 26, false)
          obj.material.color.set('#e8f3e2')
          obj.material.map = pbr.soccer
          obj.material.roughness = 0.9
          obj.material.envMapIntensity = 0.48
        } else if (style === 'track') {
          applyWorldUVs(obj.geometry, 12, false)
          obj.material.color.set('#f2e6df')
          obj.material.map = pbr.track
          obj.material.roughness = 0.88
          obj.material.envMapIntensity = 0.52
        } else {
          applyWorldUVs(obj.geometry, 14, false)
          obj.material.map = pbr.stone.map
          obj.material.roughness = 0.88
        }
        obj.material.needsUpdate = true
      }
    })
    replacedMats.forEach(m => m.dispose())

    const shared = new Set<MeshStandardMaterial>()
    result.buildings.forEach(({ mesh, data }, id) => {
      pickable.push(mesh)
      shared.add(mesh.material)
      applyWorldUVs(mesh.geometry, 9, true, mesh.position)
      applyBuildingContactAO(mesh.geometry, data.displayHeight_m)
      mesh.material = mesh.material.clone()
      mesh.material.vertexColors = true
      mesh.material.map = pbr.stone.map
      mesh.material.normalMap = pbr.stone.normalMap
      mesh.material.normalScale = pbr.normalScaleBuilding
      mesh.material.roughness = 0.82
      mesh.material.metalness = 0.04
      mesh.material.envMapIntensity = 0.72
      mesh.material.needsUpdate = true
      glbColors.set(id, mesh.material.color.clone())
      const edgeMat = new LineBasicMaterial({
        color: data.position_quality === 'verified' ? '#4d6765' : '#657b8a',
        transparent: true,
        opacity: data.position_quality === 'verified' ? 0.26 : 0.22,
      })
      edgeMats.set(id, edgeMat)
      const edge = new LineSegments(new EdgesGeometry(mesh.geometry, 24), edgeMat)
      edge.visible = showingEdges
      outlines.push(edge)
      mesh.add(edge)
    })
    shared.forEach(m => m.dispose())

    syncWaterMood()
    applyBuildingVisuals()
    applyQuality()
    setLayers(layers)
    const rows = [...result.buildings.values()].map(item => item.data)
    events.onReady({
      total: rows.length,
      named: rows.filter(b => b.name).length,
      verified: rows.filter(b => b.position_quality === 'verified').length,
      heights: rows.filter(b => b.height_m !== null).length,
      roads: result.roadCount,
      timestamp: result.timestamp,
    })
  }).catch(error => {
    if (!abort.signal.aborted) events.onError('校区模型加载失败。' + error.message)
  })

  function dispose() {
    abort.abort()
    cancelAnimationFrame(renderId)
    cancelAnimationFrame(hoverRaf)
    observer.disconnect()
    roam.dispose()
    controls.dispose()
    sun.shadow.dispose()
    edgeMats.clear()
    campusWaterMats.length = 0
    atmosphere.dispose()
    pbr.dispose()
    disposeObject(scene)
    renderer.dispose()
  }

  return {
    setLayers, setView, select, focus, north, zoom, setQuality, setColorMode, setMood,
    getBuildings, showRoute, setRoaming, walkKey: roam.press, dispose,
  }
}

export type Viewer = ReturnType<typeof createViewer>
