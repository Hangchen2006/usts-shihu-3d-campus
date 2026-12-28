// Optional live cross-check, never used by the offline suite or delivered app.
import assert from 'node:assert/strict'
import { eastNorth, type Pair } from '../src/data/geo.ts'
import { SHIHU_LAKE_ENU as ring } from '../src/scene/shihuDem.ts'

const query='[out:json][timeout:25];rel(5320064);out geom;'
const r=await fetch('https://overpass-api.de/api/interpreter?data='+encodeURIComponent(query),{
  headers:{'User-Agent':'ShihuCampus3D/0.1 (USTS public campus geography check)'},
  signal:AbortSignal.timeout(45000),
})
assert.ok(r.ok,'Overpass HTTP '+r.status)
const {elements,osm3s,remark}=await r.json()
assert.ok(!remark,remark)
assert.equal(elements.length,1)
const [lake]=elements
assert.equal(lake.id,5320064)
assert.equal(lake.type,'relation')
assert.equal(lake.tags.name,'石湖')
const points:Pair[]=[]
for(const member of lake.members) {
  if(member.role!=='outer') continue
  for(const {lon,lat} of member.geometry) points.push(eastNorth([lon,lat]))
}
assert.ok(points.length>0)
const offsets=ring.slice(0,-1).map(([e,n])=>Math.min(...points.map(([x,y])=>Math.hypot(x-e,y-n))))
const distances=points.map(([x,y])=>{
  let dist=Infinity
  for(let i=1;i<ring.length;i++){
    const [a,b]=ring[i-1], [c,d]=ring[i]
    const u=c-a, v=d-b, t=Math.min(1,Math.max(0,((x-a)*u+(y-b)*v)/(u*u+v*v)))
    dist=Math.min(dist,Math.hypot(a+u*t-x,b+v*t-y))
  }
  return dist
})
console.log('OSM relation/5320064',osm3s.timestamp_osm_base,{
  outerPoints:points.length, retained:offsets.length,
  maxOffset:Math.max(...offsets),maxDistanceToRing:Math.max(...distances),
})
// Nearest metre rounding on both axes, plus the 20 m simplification tolerance.
const rounding=Math.SQRT1_2
assert.ok(Math.max(...offsets)<=rounding && Math.max(...distances)<=20+rounding,
  'Shoreline differs from current public source, review before replacing the snapshot')
