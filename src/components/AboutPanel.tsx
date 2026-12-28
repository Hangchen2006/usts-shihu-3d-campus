import { ExternalLink } from 'lucide-react'
import { frame as geo } from '../data/geo.ts'
import { demNotice } from '../data/credits.ts'
import type { Overview } from '../scene/viewer.ts'

const credit = 'https://www.openstreetmap.org/copyright'

export function AboutPanel({ info }: { info: Overview }) {
  const estimated = info.total - info.verified
  const verifiedPct = info.total ? Math.round((info.verified / info.total) * 100) : 0
  return <div className="about-panel">
    <h2>数据说明</h2>
    <p>仅展示苏州科技大学<strong>石湖校区</strong>（已排除江枫与天平校区）。边界、建筑轮廓及道路来自 OpenStreetMap，可能与现状存在局部偏差。</p>
    <div className="completeness-bar" aria-label={`轮廓位置已核对 ${info.verified} 栋，估算 ${estimated} 栋`}>
      <span className="cb-verified" style={{ width: `${verifiedPct}%` }}/>
      <span className="cb-estimated" style={{ width: `${100 - verifiedPct}%` }}/>
    </div>
    <div className="cb-legend">
      <span><i className="q-dot q-verified"/>位置已核对 {info.verified} 栋</span>
      <span><i className="q-dot q-estimated"/>位置估算 {estimated} 栋</span>
    </div>
    <dl>
      <div><dt>建筑轮廓</dt><dd>{info.total} 栋</dd></div>
      <div><dt>位置已核对 / 估算</dt><dd>{info.verified} / {estimated} 栋</dd></div>
      <div><dt>有标注名称</dt><dd>{info.named} 栋（{info.total - info.named} 栋未命名）</dd></div>
      <div><dt>有高度记录</dt><dd>{info.heights} 栋（全校 15 m 占位）</dd></div>
      <div><dt>合法立面照片</dt><dd>0 张（全校 L1 基础体块）</dd></div>
      <div><dt>道路中心线</dt><dd>{info.roads} 条（步行网待补）</dd></div>
    </dl>
    <p>建筑高度、外立面、道路及水渠宽度、地表 PBR 纹理、多树种林木与时段光影均为示意效果，未捏造楼层与门窗。树木与周边山水均可在图层中关闭。步行路线只覆盖西区两段 OSM 步道（SRC-014），缺少跨桥、楼门和校门连接。</p>
    <p>上方山一带地表取自 Copernicus WorldDEM-30（SRC-005），约 30 m 的原始数据重采样至约 75 m 并平滑。石湖水岸取自 OSM relation/5320064（SRC-004）。地形与水位仅供远景展示，不用于测高或导航。</p>
    <p className="mono-block">局部原点 WGS84<br/>{geo.origin[0].toFixed(6)}° E · {geo.origin[1].toFixed(6)}° N<br/>坐标系：+X 东 · +Y 上 · −Z 北（米）</p>
    <a className="link" target="_blank" rel="noreferrer" href={credit}>OpenStreetMap · ODbL 1.0 <ExternalLink size={13}/></a>
    <p className="sourceIds">校内 OSM 快照 {info.timestamp.slice(0, 10)} UTC · SRC-001 / 002 / 014</p>
    <a className="link" target="_blank" rel="noreferrer" href={demNotice.licenseUrl}>Copernicus WorldDEM-30 许可 <ExternalLink size={13}/></a>
    <p className="sourceIds">{demNotice.attribution}</p>
    <p>{demNotice.disclaimer}{demNotice.redistribution}</p>
    <p>本项目为非官方演示。自有代码可任选 MIT 或 Apache-2.0，地理数据和模型不在代码许可范围内。</p>
    <a className="link" target="_blank" rel="noreferrer" href="https://github.com/Hangchen2006/usts-shihu-3d-campus">源码、衍生数据及许可 <ExternalLink size={13}/></a>
  </div>
}
