import { useEffect, useMemo, useState } from 'react'
import { ArrowDownUp, Clock3, ExternalLink, Footprints } from 'lucide-react'
import { mobility } from '../navigation/campus.ts'
import { shortestRoute, walkingSpeed, type Route } from '../navigation/network.ts'
import type { ModelBuilding } from '../data/schema.ts'

const {network} = mobility
export function RoutePanel({ buildings, display }: {
  buildings: ModelBuilding[], display:(route:Route|null)=>void
}) {
  const [from,setFrom]=useState(network.links[0].from)
  const [to,setTo]=useState(network.links[0].to)
  const route=useMemo(()=>shortestRoute(network,from,to),[from,to])
  useEffect(()=>{
    display(route?.metres ? route : null)
    return ()=>display(null)
  },[route,display])
  const options = <>
    <optgroup label="有 OSM 步道记录的端点">
      {network.stops.map(s=><option key={s.id} value={s.id}>{s.label}</option>)}
    </optgroup>
    <optgroup label="建筑 · 缺入口连接">
      {buildings.filter(b=>b.name).map(b=><option key={b.building_id} value={b.building_id}>{b.name}（入口未知）</option>)}
    </optgroup>
  </>
  return <section className="routing">
    <h2>步行路线</h2>
    <div className="trip">
      <label><b>起</b><select aria-label="起点" value={from} onChange={e=>setFrom(e.target.value)}>{options}</select></label>
      <label><b>终</b><select aria-label="终点" value={to} onChange={e=>setTo(e.target.value)}>{options}</select></label>
      <button aria-label="交换起终点" title="交换起终点" onClick={()=>{ setFrom(to); setTo(from) }}><ArrowDownUp/></button>
    </div>
    <div role="status">
      {from===to ? <p>起点和终点相同，请另选一个端点。</p> :
        !route ? <p className="no-path">暂无可用步行路径。{from.startsWith('SH-') || to.startsWith('SH-')
          ? '缺少已核对的楼门和步道连接。' : '南北两段之间的桥缺少步行通行依据。'}请改选同一段的两个端点。</p> : <>
          <div className="trip-result">
            <strong><Footprints/>约 {Math.round(route.metres)} 米</strong>
            <strong><Clock3/>约 {route.seconds>=60 ? Math.floor(route.seconds/60)+' 分 ' : ''}{route.seconds%60} 秒</strong>
          </div>
          <p>按 {walkingSpeed} 米/秒估算，不含停留时间。</p>
          {route.ways.map(id=><a key={id} className="link" target="_blank" rel="noreferrer" href={'https://www.openstreetmap.org/way/'+id}>OSM 步道 {id}<ExternalLink size={12}/></a>)}
        </>}
    </div>
    <p className="panel-footnote">仅覆盖西区两段独立步道。端点按方位标注，未核实现场开放情况。请以现场指示为准。</p>
  </section>
}
