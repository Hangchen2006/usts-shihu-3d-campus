import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import clipping from 'polygon-clipping'
import { loadCatalog, parseCatalog } from '../scripts/catalog.ts'
import { area, eastNorth, origin, signedArea, world, type Pair } from '../src/data/geo.ts'
import { clipLine, inside, orient } from '../scripts/clip.ts'
import type { Feature } from '../scripts/convert.ts'

const text = (path: string) => readFileSync(path, 'utf8')
const features: Feature[] = JSON.parse(text('data/derived/shihu.geojson')).features
const campus = features.find(f => f.id === 'osm:way/356387820')!
const boundary = campus.geometry.coordinates[0]
const rows = loadCatalog()
const footprints = features.filter(f => f.properties.layer === 'building')
const close = (n: number, ref: number, delta: number) => assert.ok(Math.abs(n-ref)<delta, `${n} vs ${ref}`)

test('T01 来源、外键、分级与未知字段保持独立', () => {
  assert.equal([...rows.sources.keys()].filter(k => k!=='SRC-014').length, 13)
  assert.equal(rows.sources.get('SRC-014')?.coordinate_system, 'WGS84 (EPSG:4326)')
  assert.equal(rows.buildings.length, 64)
  assert.equal(rows.buildings.filter(b => b.name !== null).length, 25)
  assert.equal(rows.buildings.filter(b => b.position_quality === 'verified').length, 24)
  assert.equal(rows.buildings.filter(b => b.position_quality === 'estimated').length, 40)
  for (const b of rows.buildings) {
    assert.equal(b.floors, null)
    assert.equal(b.height_m, null)
    assert.equal(b.height_quality, 'unknown')
    assert.equal(b.facade_quality, 'unknown')
    assert.equal(b.name_quality, b.name ? 'estimated' : 'unknown')
  }
})
test('拒绝重复、未知来源、错用坐标系和虚假高度', () => {
  const a = text('data/sources.csv'), b = text('data/buildings.csv')
  for (const [from, to] of [['002,二食堂','001,二食堂'],['SRC-009','SRC-999'],['WGS84','GCJ-02'],
    ['verified','likely'],[',,,verified',',15,,verified'],['356387819','920093687']]) {
    assert.throws(() => parseCatalog(a,b.replace(from,to)))
  }
  assert.throws(() => parseCatalog(a.replace('ODbL','restricted'),b))
})
test('WGS84 椭球 ENU 与 PROJ 参考值一致，世界轴东上南', () => {
  const [x,y,z] = world(origin)
  assert.equal(Math.hypot(x,y,z),0)
  const references: [Pair,Pair][] = [
    [[120.5738351,31.2520619],[117.645904794,29.038507216]],
    [[120.5813385,31.2553486],[832.331892503,393.479811844]],
    [[120.5638442,31.247533],[-834.048397751,-473.065293594]],
  ]
  for (const [lonlat,[east,north]] of references) {
    const [x,h,z] = world(lonlat,17)
    close(x,east,1e-5)
    close(z,-north,1e-5)
    assert.equal(h,17)
  }
  assert.throws(() => world([31.25,120.57]))
})
test('凹边界可分割双端在内或双端在外的线，拒绝破环', () => {
  const clip = orient([[0,0],[5,0],[5,5],[3,5],[3,2],[2,2],[2,5],[0,5],[0,0]])
  assert.deepEqual(clipLine([[1,3],[4,3]],clip), [[[1,3],[2,3]],[[3,3],[4,3]]])
  assert.deepEqual(clipLine([[-1,1],[6,1]],clip), [[[0,1],[5,1]]])
  assert.throws(() => orient(clip.slice(1)))
})
test('校界、轮廓、带洞绕序与椭球面积交叉检查', () => {
  assert.equal(features.length,1 + 64 + 51 + 3 + 8 + 1 + 2)
  assert.equal(footprints.length,64)
  assert.equal(new Set(features.map(f => f.id)).size,features.length)
  assert.equal(boundary.length,59)
  close(area([boundary.map(eastNorth)]),976302.62037,0.01)
  let sum = 0
  const unmatched = new Set(rows.buildings.map(b => b.footprint_ref))
  for (const f of footprints) {
    assert.ok(unmatched.delete(f.id))
    assert.equal(rows.buildings.find(b => b.footprint_ref===f.id)?.building_id,f.properties.building_id)
    assert.equal(clipping.difference(f.geometry.coordinates,[boundary]).length,0)
    f.geometry.coordinates.forEach((ring,i) => {
      assert.deepEqual(ring[0],ring.at(-1))
      assert.equal(signedArea(ring)>0, i===0)
    })
    sum+=area(f.geometry.coordinates.map(ring=>ring.map(eastNorth)))
  }
  close(sum,129269.87498,0.01)
  assert.equal(unmatched.size,0)
  assert.equal(footprints.find(f=>f.id==='osm:relation/5321662')!.geometry.coordinates.length,2)
})
test('校内线段与原始长度分离，源道路与运动场地数量可追踪', () => {
  const roads = features.filter(f=>f.properties.layer==='road')
  assert.equal(roads.length,51)
  assert.equal(roads.filter(r=>r.properties.tags.highway==='footway').length,2)
  assert.equal(features.filter(f=>f.properties.layer==='canal').length,3)
  assert.equal(features.filter(f=>f.properties.layer==='sport').length,8)
  close(roads.reduce((n,r)=>n+r.properties.length_m!,0),9658.187,0.03)
  close(roads.reduce((n,r)=>n+r.properties.original_length_m!,0),9831.811,0.03)
  for (const f of features) {
    if (f.geometry.type !== 'MultiLineString') continue
    assert.ok(f.properties.length_m! <= f.properties.original_length_m!)
    for (const line of f.geometry.coordinates) {
      for (let i=1;i<line.length;i++) {
        const [x,y] = line[i-1], [u,v] = line[i]
        assert.ok(inside([(x+u)/2,(y+v)/2],boundary))
      }
    }
  }
})
