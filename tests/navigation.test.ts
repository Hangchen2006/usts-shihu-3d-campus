import test from 'node:test'
import assert from 'node:assert/strict'
import { mobility } from '../src/navigation/campus.ts'
import { loadCatalog } from '../scripts/catalog.ts'
import { readFileSync } from 'node:fs'
import { world } from '../src/data/geo.ts'
import { clearSegment, type Terrain } from '../src/navigation/geometry.ts'
import { approvedTags, shortestRoute, validateNetwork, type Network } from '../src/navigation/network.ts'

const {terrain, network} = mobility
test('SRC-014 快照逐点对应步道图，穷举四端点与 64 栋无入口建筑', () => {
  const review = JSON.parse(readFileSync('data/osm/walk-review.json','utf8'))
  const records = new Map<string, {lat:number, lon:number, tags:Record<string,string>, nodes:number[]}>()
  for (const item of review.elements) records.set(item.type + '/' + item.id, item)
  assert.equal(records.size, 51 + 186)
  assert.equal(network.stops.length, 4)
  for (const link of network.links) {
    const way = records.get('way/' + link.way)!
    assert.deepEqual(way.nodes.map(String), [link.from, link.to])
    const nodes = way.nodes.map(id => records.get('node/' + id)!)
    assert.ok(approvedTags(way.tags, nodes.map(n => n.tags)))
    for (const [i, node] of nodes.entries()) {
      const [x,,z] = world([node.lon, node.lat])
      assert.deepEqual(network.stops.find(s => s.id === String(way.nodes[i]))?.point, [x,z])
    }
  }
  const {buildings} = loadCatalog()
  for (const a of network.stops) {
    for (const b of network.stops) {
      const link = network.links.find(l => l.from === a.id && l.to === b.id || l.to === a.id && l.from === b.id)
      const route = shortestRoute(network, a.id, b.id)
      if (a.id === b.id) assert.equal(route?.metres,0)
      else if (!link) assert.equal(route,null)
      else assert.deepEqual(route?.ways,[link.way])
    }
    for (const b of buildings) {
      assert.equal(shortestRoute(network,a.id,b.building_id),null)
      assert.equal(shortestRoute(network,b.building_id,a.id),null)
    }
  }
})
test('步道与原始 OSM 节点匹配，双向计距估时，跨桥和无楼门时不可达',()=>{
  validateNetwork(network,terrain)
  assert.deepEqual(network.links.map(l=>l.way),[1496902321,1496902322])
  const south=shortestRoute(network,'13710570377','13710570376')!
  const north=shortestRoute(network,'13710570375','13710570374')!
  assert.ok(Math.abs(south.metres-145.633)<.001)
  assert.ok(Math.abs(north.metres-47.006)<.001)
  assert.equal(south.seconds,122)
  assert.equal(north.seconds,40)
  assert.equal(shortestRoute(network,'13710570377','13710570375'),null)
  assert.equal(shortestRoute(network,'13710570377','SH-BLD-001'),null)
  assert.equal(shortestRoute(network,'13710570377','13710570377')?.metres,0)
})
test('拒绝车行桥、条件性限制、节点限制及未经核对的方向',()=>{
  const tags={highway:'footway',oneway:'no'}
  assert.ok(approvedTags(tags,[{},{}]))
  const restrictions:Record<string,string>[]=[{highway:'residential',bridge:'yes'},{oneway:'yes'},{foot:'no'},{'foot:conditional':'private'},{access:'private'}]
  for (const patch of restrictions)
    assert.equal(approvedTags({...tags,...patch},[{},{}]),false)
  assert.equal(approvedTags(tags,[{access:'no'},{}]),false)
})
const sample:Terrain={
  boundary:[[-1,-1],[11,-1],[11,11],[-1,11],[-1,-1]],
  buildings:[[[[3,3],[4,3],[4,7],[3,7],[3,3]]]],lakes:[],canals:[],canalRadius:0,
}
test('独立测试图按边长选最短合法折线，拒绝穿楼捷径和错误节点',()=>{
  const graph:Network={stops:[
    {id:'a',label:'A',point:[0,5]},{id:'b',label:'B',point:[3,0]},
    {id:'c',label:'C',point:[3,10]},{id:'d',label:'D',point:[6,6]},
  ],links:[['a','b'],['a','c'],['b','d'],['c','d']].map(([from,to],way)=>({from,to,way}))}
  validateNetwork(graph,sample)
  assert.deepEqual(shortestRoute(graph,'a','d')?.path.map(s=>s.id),['a','c','d'])
  for (const to of ['d','e','a']) assert.throws(()=>validateNetwork({...graph,links:[{from:'a',to,way:1}]},sample))
})
test('碰撞检查覆盖整段位移、凹角、楼体、校界及水域',()=>{
  assert.ok(clearSegment(sample,[0,5],[0,10]))
  assert.ok(!clearSegment(sample,[0,5],[6,5]))
  assert.ok(!clearSegment(sample,[0,5],[0,11]))
  assert.ok(!clearSegment({...sample,lakes:sample.buildings,buildings:[]},[1,4],[8,4]))
  assert.ok(!clearSegment({...sample,canals:[[[1,2],[1,4]]]},[0,3],[2,3]))
  assert.ok(!clearSegment(sample,[2,4],[2.7,4]))
})
