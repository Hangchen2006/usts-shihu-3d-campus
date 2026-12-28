import { useEffect, useRef, useState } from 'react'
import {
  Axis3D, BookOpen, Box, Building2, CircleHelp, GraduationCap, Hand, Info, Landmark, Layers,
  Map, Maximize, Minus, Mouse, Music2, Plus, RotateCcw, Search, SlidersHorizontal, Utensils, X, Route, Footprints,
} from 'lucide-react'
import type { ModelBuilding } from './data/schema.ts'
import {
  createViewer, defaultLayers, getDefaultQuality, shortMarkerLabel, type ColorMode, type Frame, type HoverInfo,
  type Layers as LayerState, type LightingMood, type Overview, type QualityTier, type Viewer,
} from './scene/viewer.ts'
import { BuildingDetails } from './components/BuildingDetails.tsx'
import { SearchPanel } from './components/SearchPanel.tsx'
import { RoutePanel } from './components/RoutePanel.tsx'
import { RoamControls } from './components/RoamControls.tsx'
import type { Pose } from './scene/roam.ts'
import './explore.css'
import { AboutPanel } from './components/AboutPanel.tsx'
import { LayersPanel, QualityPanel } from './components/LayersAndQualityPanel.tsx'

const empty = new URLSearchParams(location.search).get('empty') === '1'
const credit = 'https://www.openstreetmap.org/copyright'
const qualityShort: Record<QualityTier, string> = { low: '低', medium: '中', high: '高' }

type PanelKind = 'search' | 'layers' | 'quality' | 'info' | 'help' | 'route' | null

function MarkerIcon({ building }: { building: ModelBuilding }) {
  const Icon = building.category === 'library' ? BookOpen
    : building.category === 'dining' ? Utensils
    : building.name?.includes('音乐') ? Music2
    : building.category === 'academic' ? GraduationCap
    : Building2
  return <Icon size={15} strokeWidth={2.2}/>
}

export function App() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const panelElement = useRef<HTMLElement>(null)
  const viewer = useRef<Viewer | null>(null)
  const [attempt, retry] = useState(0)
  const [error, setError] = useState('')
  const [summary, setSummary] = useState<Overview | null>(null)
  const [buildings, setBuildings] = useState<ModelBuilding[]>([])
  const [frame, setFrame] = useState<Frame>({ markers: [], north: 0, scale: 1, view: 'orbit' })
  const [layers, setLayers] = useState<LayerState>({ ...defaultLayers, axes: empty })
  const [colorMode, setColorMode] = useState<ColorMode>('architecture')
  const [mood, setMood] = useState<LightingMood>('day')
  const [quality, setQuality] = useState<QualityTier>(() => getDefaultQuality(window.innerWidth))
  const [isNarrow, setIsNarrow] = useState(() => window.innerWidth < 760)
  const [building, setBuilding] = useState<ModelBuilding | null>(null)
  const [hover, setHover] = useState<HoverInfo | null>(null)
  const [panel, setPanel] = useState<PanelKind>(null)
  const [pose, setPose] = useState<Pose | null>(null)

  useEffect(() => {
    const onResize = () => setIsNarrow(window.innerWidth < 760)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    try {
      viewer.current = createViewer(canvas.current!, {
        panelBounds: () => panelElement.current?.getBoundingClientRect(),
        onFrame: setFrame,
        onRoam: setPose,
        onQuality: setQuality,
        onReady: info => {
          setSummary(info)
          setBuildings(viewer.current?.getBuildings() ?? [])
        },
        onError: setError,
        onSelect: b => {
          setBuilding(b)
          setPanel(null)
        },
        onHover: setHover,
      }, empty)
    } catch {
      setError('无法启动 WebGL 2，请使用支持硬件加速的浏览器。')
    }
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        viewer.current?.setRoaming(false)
        viewer.current?.select(null)
        setPanel(null)
      }
    }
    window.addEventListener('keydown', escape)
    return () => {
      window.removeEventListener('keydown', escape)
      viewer.current?.dispose()
      viewer.current = null
    }
  }, [attempt])

  useEffect(() => { viewer.current?.setLayers(layers) }, [layers, attempt])
  useEffect(() => { viewer.current?.setColorMode(colorMode) }, [colorMode, attempt])
  useEffect(() => { viewer.current?.setMood(mood) }, [mood, attempt])

  function handleQualityChange(tier: QualityTier) {
    setQuality(tier)
    viewer.current?.setQuality(tier)
  }

  function toggle(next: PanelKind) {
    if (building) viewer.current?.select(null)
    setPanel(next === panel ? null : next)
  }

  function pickFromSearch(id: string) {
    if (!layers.buildings) setLayers({ ...layers, buildings: true })
    viewer.current?.focus(id)
  }

  function startWalk() {
    if (!layers.buildings || !layers.water || !layers.road) setLayers({ ...layers, buildings: true, water: true, road: true })
    viewer.current?.setRoaming(true)
  }

  const distance = [500, 200, 100, 50, 20, 10, 5, 2, 1].find(d => d * frame.scale <= 105) ?? 1
  const ready = summary && !error
  const showHover = hover && !panel && hover.data.building_id !== building?.building_id
  const hasSurroundings = !empty && layers.surroundings
  const hasSky = !empty && (Boolean(pose) || (frame.view === 'orbit' && layers.surroundings))
  const mainClass = [
    pose ? 'walking' : '',
    hasSurroundings ? 'has-surroundings' : '',
    hasSky ? `has-sky mood-${mood}` : '',
    !pose && panel === 'route' ? 'routing-open' : '',
    !pose && (panel || building) ? 'panel-open' : '',
  ].filter(Boolean).join(' ')

  return <main className={mainClass}>
    <canvas key={attempt} ref={canvas} aria-label="石湖校区三维场景" onPointerDown={() => { if (panel !== 'route') setPanel(null) }}/>
    <header>
      <div className="brand">
        <span className="logo"><Landmark size={29} strokeWidth={1.7}/></span>
        <div><h1>苏州科技大学</h1><small>石湖校区 <i/> 3D 数字校园</small></div>
      </div>
      {ready && !pose && <nav>
        {!empty && (
          <button className="card" aria-label="查找建筑" aria-expanded={panel === 'search'} onClick={() => toggle('search')}>
            <Search/><span>查找建筑</span>
          </button>
        )}
        <button className="card" aria-label="图层" aria-expanded={panel === 'layers'} onClick={() => toggle('layers')}>
          <Layers/><span>图层</span>
        </button>
        {!empty && (
          <button className="card" aria-label="画质" aria-expanded={panel === 'quality'} onClick={() => toggle('quality')}>
            <SlidersHorizontal/><span>光影·{qualityShort[quality]}</span>
          </button>
        )}
        {!empty && (
          <button className="card" aria-label="数据说明" aria-expanded={panel === 'info'} onClick={() => toggle('info')}>
            <Info/><span>数据说明</span>
          </button>
        )}
      </nav>}
    </header>

    {!ready ? <div className="message card" role={error ? 'alert' : 'status'}>
      {error ? <>
        <span>{error}</span>
        <button onClick={() => { setError(''); setSummary(null); setBuildings([]); setBuilding(null); setPanel(null); retry(n => n + 1) }}>
          <RotateCcw/>重新加载
        </button>
      </> : <><div className="spinner"/>正在加载校区模型…</>}
    </div> : pose && viewer.current ? <RoamControls pose={pose} press={viewer.current.walkKey} exit={() => viewer.current?.setRoaming(false)}/> : <>
      <div className="markers">
        {frame.markers.map(({ data, x, y }) => (
          <button
            key={data.building_id}
            className="marker"
            aria-pressed={building?.building_id === data.building_id}
            style={{ left: x, top: y }}
            onClick={() => viewer.current?.select(data.building_id)}
          >
            <MarkerIcon building={data}/>{shortMarkerLabel(data.name!)}
          </button>
        ))}
      </div>

      {showHover && (
        <div
          className="hover-tip card"
          style={{
            left: Math.min(Math.max(hover.x, 84), window.innerWidth - 110),
            top: Math.max(hover.y - 16, 76),
          }}
        >
          <span className={`q-dot q-${hover.data.position_quality}`}/>
          <strong>{hover.data.name || '未命名建筑'}</strong>
          <em>{hover.data.building_id}</em>
        </div>
      )}

      {colorMode === 'quality' && !empty && panel !== 'route' && (
        <div className="quality-legend card" role="status">
          <span><i className="q-dot q-verified"/>位置已核对 ({summary.verified})</span>
          <span><i className="q-dot q-estimated"/>位置估算 ({summary.total - summary.verified})</span>
          <span className="ql-sep">高度与外观：未知 (15m 示意)</span>
        </div>
      )}

      {(panel || building) && (
        <aside ref={panelElement} className="card" onPointerDown={e => e.stopPropagation()}>
          <button className="close" aria-label="关闭" onClick={() => toggle(null)}><X/></button>
          {building && <BuildingDetails b={building} onFocus={id => viewer.current?.focus(id)} onWalk={startWalk}/>}
          {panel === 'search' && (
            <SearchPanel buildings={buildings} selectedId={building?.building_id ?? null} onPick={pickFromSearch}/>
          )}
          {panel === 'info' && <AboutPanel info={summary}/>}
          {panel === 'route' && viewer.current && <RoutePanel buildings={buildings} display={viewer.current.showRoute}/>}
          {panel === 'layers' && (
            <LayersPanel
              layers={layers}
              colorMode={colorMode}
              onChangeLayers={setLayers}
              onChangeColorMode={setColorMode}
            />
          )}
          {panel === 'quality' && (
            <QualityPanel
              quality={quality}
              mood={mood}
              isNarrow={isNarrow}
              onChange={handleQualityChange}
              onChangeMood={setMood}
            />
          )}
          {panel === 'help' && <>
            <h2>操作指南</h2>
            <h3><Mouse/>鼠标操作</h3>
            <p>左键拖动旋转，右键拖动平移，滚轮缩放。悬停预览楼宇编号，点击建筑或名称查看资料。</p>
            <h3><Hand/>触屏操作</h3>
            <p>单指旋转，双指平移或捏合缩放。轻触建筑查看资料与数据置信度。</p>
            <h3><Footprints/>自由漫游</h3>
            <p>选楼后进入漫游可从附近查看。用 WASD 或屏幕按键移动，拖动转向。按 Esc 或“退出漫游”返回。虚拟视点与真实入口无关。</p>
            <p>俯视图锁定正北。点击指北针可回正方向，点击四角图标可恢复全景；可在“光影与画质”面板切换晴朗日间、黄金黄昏、清晨薄雾及渲染档位。</p>
          </>}
        </aside>
      )}

      <div className="tools">
        <button className="compass card" aria-label="回正北" title="回正北" onClick={() => viewer.current?.north()}>
          <span style={{ transform: 'rotate(' + frame.north + 'rad)' }}>
            <b>N</b>
            <svg viewBox="0 0 20 32">
              <path fill="#e56a52" d="M10 0 18 18 10 15 2 18Z"/>
              <path fill="#627878" d="M10 32 18 18 10 15 2 18Z"/>
            </svg>
          </span>
        </button>
        <div className="card">
          <button aria-label="放大" title="放大" onClick={() => viewer.current?.zoom(1.32)}><Plus/></button>
          <button aria-label="缩小" title="缩小" onClick={() => viewer.current?.zoom(1 / 1.32)}><Minus/></button>
        </div>
        <button className="card" aria-label="全景复位" title="全景复位" onClick={() => { viewer.current?.select(null); viewer.current?.setView('orbit') }}>
          <Maximize/>
        </button>
        <button className="card" aria-label="操作指南" title="操作指南" onClick={() => toggle('help')}>
          <CircleHelp/>
        </button>
      </div>

      <div className="views card">
        <button aria-pressed={panel !== 'route' && frame.view === 'orbit'} onClick={() => { setPanel(null); viewer.current?.showRoute(null); viewer.current?.setView('orbit') }}><Box/>三维视图</button>
        <button aria-pressed={panel !== 'route' && frame.view === 'plan'} onClick={() => { setPanel(null); viewer.current?.showRoute(null); viewer.current?.setView('plan') }}><Map/>俯视图</button>
        {!empty && <button aria-pressed={panel === 'route'} onClick={() => toggle('route')}><Route/>步行路线</button>}
        {!empty && <button aria-label="第一人称漫游" onClick={startWalk}><Footprints/>漫游</button>}
      </div>

      <div className="scale" style={{ width: distance * frame.scale }}>{distance} m</div>
      {layers.axes && <div className="axes card"><Axis3D/>+X 东　+Y 上　−Z 北　网格 100 m</div>}
    </>}

    <footer>
      {empty ? <strong>坐标测试 · 空场景</strong> : <>
        <button className="note" disabled={!ready || !!pose} onClick={() => toggle('info')}>
          <i/>建筑高度、外观及景观均为示意
        </button>
        <a href={credit} target="_blank" rel="noreferrer">© OpenStreetMap contributors (ODbL)</a>
      </>}
    </footer>
  </main>
}
