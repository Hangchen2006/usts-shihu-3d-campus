import { CloudSun, Sun, Sunset } from 'lucide-react'
import type { ColorMode, Layers as LayerState, LightingMood, QualityTier } from '../scene/viewer.ts'

const layerNames: Record<keyof LayerState, string> = {
  buildings: '建筑体块',
  road: '校园道路',
  water: '湖面与水渠',
  sport: '运动场地',
  landscape: '树木与球场划线（示意）',
  surroundings: '周边山水（上方山与石湖）',
  labels: '建筑标签',
  axes: '坐标轴与百米网格',
}
const layerKeys = Object.keys(layerNames) as Array<keyof LayerState>

export function LayersPanel({
  layers,
  colorMode,
  onChangeLayers,
  onChangeColorMode,
}: {
  layers: LayerState
  colorMode: ColorMode
  onChangeLayers: (next: LayerState) => void
  onChangeColorMode: (mode: ColorMode) => void
}) {
  return <div className="layers-panel">
    <h2>图层与显示</h2>
    <div className="section-label">建筑着色方式</div>
    <div className="seg-group" role="group" aria-label="建筑着色方式">
      <button aria-pressed={colorMode === 'architecture'} onClick={() => onChangeColorMode('architecture')}>建筑层次</button>
      <button aria-pressed={colorMode === 'quality'} onClick={() => onChangeColorMode('quality')}>位置质量</button>
    </div>
    <p className="panel-hint">
      {colorMode === 'quality'
        ? '已按位置置信度着色：绿色为已核对轮廓，琥珀色为待核实估算轮廓；全部高度与外观仍为未知占位。'
        : '暖色为已核对功能体块，冷雾灰为未命名/估算轮廓，便于一眼区分核实状态。'}
    </p>
    <div className="switch-list">
      {layerKeys.map(key => (
        <label key={key}>
          <span>{layerNames[key]}</span>
          <input
            type="checkbox"
            role="switch"
            checked={layers[key]}
            onChange={e => onChangeLayers({ ...layers, [key]: e.target.checked })}
          />
        </label>
      ))}
    </div>
  </div>
}

const moodMeta: Array<{ id: LightingMood, title: string, desc: string, Icon: typeof Sun }> = [
  { id: 'day', title: '晴朗日间', desc: '中高角度自然日光与蓝天云影水面倒影，建筑轮廓与绿化层次清晰。', Icon: Sun },
  { id: 'golden', title: '黄金黄昏', desc: '低角度暖金落日长影与冷蓝天光对比，石湖及校内湖面泛起霞光反射。', Icon: Sunset },
  { id: 'morning', title: '清晨薄雾', desc: '柔和东方晨光与江南湖山薄雾，强化上方山远景纵深感。', Icon: CloudSun },
]

const qualityMeta: Array<{ id: QualityTier, title: string, desc: string }> = [
  { id: 'low', title: '低画质', desc: '关闭实时阴影与远景林群，像素比上限 1.0×，优先保障手机流畅度。' },
  { id: 'medium', title: '中画质', desc: '开启 1024 柔和阴影与周边林地，像素比上限 1.5×，推荐平板与日常桌面。' },
  { id: 'high', title: '高画质', desc: '开启 2048 精细阴影与周边林地，像素比上限 2.0×，适合高分桌面验收。' },
]

export function QualityPanel({
  quality,
  mood,
  isNarrow,
  onChange,
  onChangeMood,
}: {
  quality: QualityTier
  mood: LightingMood
  isNarrow: boolean
  onChange: (tier: QualityTier) => void
  onChangeMood: (next: LightingMood) => void
}) {
  const activeMood = moodMeta.find(m => m.id === mood) ?? moodMeta[0]
  return <div className="quality-panel">
    <h2>画质与光影</h2>
    <div className="section-label">时段光影（示意氛围）</div>
    <div className="seg-group mood-seg" role="group" aria-label="时段光影">
      {moodMeta.map(({ id, title, Icon }) => (
        <button key={id} aria-pressed={mood === id} onClick={() => onChangeMood(id)}>
          <Icon size={14}/>{title}
        </button>
      ))}
    </div>
    <p className="panel-hint">{activeMood.desc}</p>

    <div className="section-label">渲染画质</div>
    <div className="seg-group" role="group" aria-label="渲染画质档位">
      {qualityMeta.map(item => (
        <button key={item.id} aria-pressed={quality === item.id} onClick={() => onChange(item.id)}>
          {item.title.replace('画质', '')}
        </button>
      ))}
    </div>
    <ul className="quality-list">
      {qualityMeta.map(item => (
        <li key={item.id} className={quality === item.id ? 'active' : ''}>
          <strong>{item.title}</strong>
          <span>{item.desc}</span>
        </li>
      ))}
    </ul>
    {isNarrow && quality !== 'low' && (
      <p className="degrade-tip">当前为窄屏/移动视口，如旋转或缩放出现卡顿，建议切回“低”档位降级以保持帧率。</p>
    )}
    <p className="panel-footnote">画质与时段光影仅调节渲染氛围与阴影精度，不改变任何真实坐标与建筑 L1 占位状态。</p>
  </div>
}
