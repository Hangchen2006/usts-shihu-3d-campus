import { readFileSync, writeFileSync } from 'node:fs'
import { world, type Pair } from '../src/data/geo.ts'
import { approvedTags, validateNetwork, type Network } from '../src/navigation/network.ts'
import type { Feature } from './convert.ts'
import { schematic } from './schematic.ts'
import { loadCatalog } from './catalog.ts'

type Tags = Record<string,string>
type Way = { id: number, type:'way', nodes:number[], geometry:{lon:number,lat:number}[], tags:Tags }
type Node = { id:number, type:'node', lon:number, lat:number, tags:Tags }
const read = (file:string) => JSON.parse(readFileSync(file,'utf8'))
const source = loadCatalog().sources.get('SRC-014')
if (source?.coordinate_system!=='WGS84 (EPSG:4326)' || !source.license.startsWith('ODbL 1.0') ||
  !source.redistribution_allowed.startsWith('conditional')) throw Error('请复核 SRC-014')
const original: Way[] = read('data/osm/shihu.json').elements.filter((e:Way)=>e.tags.highway)
const geo = read('data/derived/shihu.geojson')
const features: Feature[]=geo.features
const file='data/osm/walk-review.json'
const query='[out:json][timeout:30];way(id:'+original.map(w=>w.id).join(',')+')->.w;(.w;node(w.w););out body;'
const refresh=process.argv.includes('--review')
async function review() {
  const response=await fetch('https://overpass-api.de/api/interpreter?data='+encodeURIComponent(query),{
    headers:{'User-Agent':'ShihuCampus3D/0.1 (data development for USTS campus; nodejs)'},signal:AbortSignal.timeout(45000),
  })
  if(!response.ok) throw Error('Overpass HTTP '+response.status)
  const data=await response.json()
  if (data.remark || !data.elements?.length) throw Error(data.remark || '空响应')
  const elements = data.elements.map((e:Way|Node) => {
    // Do not retain arbitrary metadata. Unknown attributes on candidates require re-review.
    const tags: Tags = {}
    for (const [k,v] of Object.entries(e.tags??{})) {
      if (/^(highway|access|foot|oneway|bridge|sidewalk|construction|area|ford|tunnel|conveying|seasonal|opening_hours)(:|$)/.test(k)) tags[k]=v
      else if (e.type==='node' || e.tags.highway==='footway') tags.review='required'
    }
    return e.type==='node'?{type:e.type,id:e.id,lon:e.lon,lat:e.lat,tags}:{type:e.type,id:e.id,nodes:e.nodes,tags}
  })
  return {query, timestamp:data.osm3s.timestamp_osm_base,source:source!.source_id,attribution:geo.attribution,license:geo.license,licenseUrl:geo.licenseUrl,elements}
}
const audit=refresh?await review():read(file)
if (audit.query!==query || audit.source!=='SRC-014' || audit.license!=='ODbL 1.0') throw Error('路网快照与来源不一致')
const nodes=new Map<number,Node>(), ways=new Map<number,Way>()
for (const e of audit.elements) (e.type==='node'?nodes:ways).set(e.id,e)
if (ways.size!==51 || nodes.size!==186) throw Error('需复核路网数量')
const toXZ = (p:Pair):Pair => {const [x,,z]=world(p); return [x,z]}
const layer = (key:string) => features.filter(f=>f.properties.layer===key).map(f=>f.geometry.coordinates.map(line=>line.map(toXZ)))
const terrain = {
  boundary:layer('campus')[0][0], buildings:layer('building'), lakes:layer('lake'),
  canals:layer('canal').flat(), canalRadius:schematic.canalWidth/2,
}
const network:Network={stops:[],links:[]}
// Labels describe relative positions, not official road names.
const reviewed = new Map([[1496902321,'西区南段'],[1496902322,'西区北段']])
for (const w of original) {
  const current=ways.get(w.id)
  if (!current || current.tags.highway!==w.tags.highway || current.nodes.join()!==w.nodes.join()) throw Error('道路节点或分类变动 '+w.id)
  const pts=current.nodes.map((id,i)=>{
    const node=nodes.get(id)
    if (!node || node.lon!==w.geometry[i].lon || node.lat!==w.geometry[i].lat) throw Error('道路坐标发生变化 '+id)
    return node
  })
  const label=reviewed.get(w.id)
  if (!label) continue
  if (!approvedTags(current.tags,pts.map(n=>n.tags)) || pts.length!==2 || pts[0].lat<=pts[1].lat)
    throw Error('步道通行条件或端点需复核 '+w.id)
  pts.forEach((p,i)=>network.stops.push({id:String(p.id),point:toXZ([p.lon,p.lat]),label:label+(i?' · 南端':' · 北端')}))
  network.links.push({from:String(pts[0].id),to:String(pts[1].id),way:w.id})
}
if (network.links.length!==reviewed.size || terrain.buildings.length!==64) throw Error('缺少已核对要素')
validateNetwork(network,terrain)
const result={terrain,network,roads:layer('road').flat(),timestamp:geo.timestamp,source:audit.source,license:geo.license,attribution:geo.attribution,licenseUrl:geo.licenseUrl}
if (refresh) writeFileSync(file,JSON.stringify(audit)+'\n')
writeFileSync('data/derived/mobility.json', JSON.stringify(result)+'\n')
console.log(audit.timestamp,ways.size,'ways,',nodes.size,'nodes,',network.links.length,'reviewed footways')
