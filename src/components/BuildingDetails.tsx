import { Camera, Crosshair, ExternalLink, MapPin, Footprints } from 'lucide-react'
import { qualityLabels, type ModelBuilding, type Quality } from '../data/schema.ts'

import { categoryLabels } from '../data/search.ts'
export { categoryLabels }

export function QualityBadge({ quality, text }: { quality: Quality, text?: string }) {
  return <span className={`q-badge q-${quality}`}>{text ?? qualityLabels[quality]}</span>
}

function photoAdvice(b: ModelBuilding): string {
  if (b.category === 'library') {
    return '建议补充 5 个角度：主入口正立面全景、临湖东/南侧完整立面、左右 45° 透视及入口雨棚尺度照，以便核实真实层数与外立面。'
  }
  if (b.building_id === 'SH-BLD-027') {
    return '回字形带中庭建筑：建议补充外立面正/背/45° 视角、中庭内部一角及楼宇铭牌照，确认正式名称与地上层数。'
  }
  if (b.category === 'academic' || b.category === 'research') {
    return '建议补充主入口正立面（含楼牌）、侧立面、楼间连廊与屋顶轮廓照，避免凭空推测窗墙比例。'
  }
  if (b.category === 'dining') {
    return '建议补充入口正立面与两侧 45° 全景照，核实外墙配色、入口雨棚及总层数。'
  }
  return '当前缺乏自有许可外立面照片与层数资料，保留基础体块。建议拍摄正/背立面、两侧 45° 全景及楼牌/门牌照后进入 L2 精细化。'
}

export function BuildingDetails({ b, onFocus, onWalk }: { b: ModelBuilding, onFocus: (id: string) => void, onWalk?:()=>void }) {
  return <div className="detail-panel">
    <div className="detail-head">
      <div className="detail-tags">
        <span className="eyebrow">{b.building_id}</span>
        <span className="cat-pill">{categoryLabels[b.category] ?? b.category}</span>
      </div>
      <button className="focus-btn" onClick={() => onFocus(b.building_id)} title="聚焦到此建筑">
        <Crosshair size={14}/>定位视角
      </button>
    </div>
    <div className="detail-title">
      <h2>{b.name || '未命名建筑'}</h2>
      {onWalk && <button className="focus-btn" onClick={onWalk}><Footprints/>附近漫游</button>}
    </div>
    <p className="lead-note">
      {b.name
        ? '当前显示 OpenStreetMap 标注名称，尚待对照校方最新楼宇命名方案复核。'
        : '暂无可核实名称，按真实 OSM 矢量轮廓保留基础体块，不猜测楼名。'}
    </p>
    <dl>
      <div>
        <dt>轮廓位置</dt>
        <dd><QualityBadge quality={b.position_quality}/></dd>
      </div>
      <div>
        <dt>名称状态</dt>
        <dd><QualityBadge quality={b.name_quality}/></dd>
      </div>
      <div>
        <dt>基底面积</dt>
        <dd className="val-with-badge">
          <span>约 {Math.round(b.area_m2).toLocaleString()} m²</span>
          <QualityBadge quality={b.dimensions_quality}/>
        </dd>
      </div>
      <div>
        <dt>层数</dt>
        <dd>{b.floors ? `${b.floors} 层 · ${qualityLabels[b.floors_quality]}` : <QualityBadge quality="unknown" text="未知"/>}</dd>
      </div>
      <div>
        <dt>建筑高度</dt>
        <dd>
          {b.heightSource === 'placeholder'
            ? <span className="q-badge q-unknown">未知 · 体块为示意</span>
            : `${b.height_m} m · ${qualityLabels[b.height_quality]}`}
        </dd>
      </div>
      <div>
        <dt>外立面</dt>
        <dd><QualityBadge quality={b.facade_quality}/></dd>
      </div>
      <div>
        <dt><MapPin size={12}/>WGS84 质心</dt>
        <dd className="mono">{b.point[0].toFixed(5)}°E, {b.point[1].toFixed(5)}°N</dd>
      </div>
    </dl>
    {b.facade_quality === 'unknown' && (
      <div className="photo-hint">
        <strong><Camera size={13}/>立面资料缺口与建议补拍</strong>
        <p>{photoAdvice(b)}</p>
      </div>
    )}
    <div className="detail-foot">
      <a className="link" href={'https://www.openstreetmap.org/' + b.footprint_ref.slice(4)} target="_blank" rel="noreferrer">
        {b.footprint_ref} <ExternalLink size={13}/>
      </a>
      <p className="sourceIds">来源编号　{b.source_ids.join(' · ')}</p>
    </div>
  </div>
}
