import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { validateBytes } from 'gltf-validator'
import { Box3, Raycaster, Vector3 } from 'three'
import { decodeCampus, loadCampus } from '../src/data/load.ts'
import { loadCatalog } from '../scripts/catalog.ts'
import { searchBuildings } from '../src/data/search.ts'
import { readBuilding } from '../src/data/schema.ts'
import { world } from '../src/data/geo.ts'
import { schematic } from '../scripts/schematic.ts'
import type { Feature } from '../scripts/convert.ts'

const bytes = new Uint8Array(readFileSync('models/generated/shihu.glb'))
const campus = await decodeCampus(bytes.buffer)
const features: Feature[] = JSON.parse(readFileSync('data/derived/shihu.geojson','utf8')).features
campus.scene.updateMatrixWorld(true)

test('Khronos GLB 验证及面数预算', async () => {
  const report = await validateBytes(bytes)
  assert.equal(report.issues.numErrors,0)
  assert.equal(report.issues.numWarnings,0)
  assert.ok(report.info.totalTriangleCount > 0 && report.info.totalTriangleCount < 50000)
})
test('GLB 64 栋逐顶点复核位置、朝向、屋顶面积、基底及占位高度', () => {
  assert.equal(campus.buildings.size,64)
  for (const {data,mesh} of campus.buildings.values()) {
    const box = new Box3().setFromObject(mesh)
    assert.ok(Math.abs(box.min.y) < 0.001)
    assert.ok(Math.abs(box.max.y - schematic.height) < 0.001)
    assert.equal(data.height_m,null)
    assert.equal(data.floors,null)
    assert.equal(data.heightSource,'placeholder')
    assert.equal(data.height_quality,'unknown')
    const source = features.find(f => f.id===data.footprint_ref)!
    const positions = mesh.geometry.getAttribute('position')
    const vertices = Array.from({length: positions.count}, (_,i) =>
      new Vector3().fromBufferAttribute(positions,i).applyMatrix4(mesh.matrixWorld))
    for (const point of source.geometry.coordinates.flat()) {
      const target = new Vector3(...world(point))
      assert.ok(vertices.some(v=>v.distanceTo(target)<0.001), data.building_id)
    }
    let roof = 0
    for (let i=0;i<vertices.length;i+=3) {
      const [a,b,c] = vertices.slice(i,i+3)
      if (Math.min(a.y,b.y,c.y)>0.1) roof+=b.clone().sub(a).cross(c.clone().sub(a)).y/2
    }
    assert.ok(Math.abs(roof-source.properties.area_m2!)<0.01, data.building_id)
  }
})
test('射线穿过 SH-BLD-027 中庭，图书馆屋顶可点选', () => {
  function hits(id: string) {
    const {mesh,data} = campus.buildings.get(id)!
    const ray = new Raycaster(new Vector3(...world(data.point,100)),new Vector3(0,-1,0))
    return ray.intersectObject(mesh)
  }
  assert.equal(hits('SH-BLD-027').length,0)
  assert.ok(hits('SH-BLD-001').length)
})
test('模型异常或示意参数混入真实字段时拒绝加载', async () => {
  await assert.rejects(() => decodeCampus(new ArrayBuffer(12)))
  const { data } = campus.buildings.get('SH-BLD-001')!
  assert.throws(() => readBuilding({...data,height_m: 15}))
  assert.throws(() => readBuilding({...data,height_quality: 'verified'}))
})

test('GLB 检索条目逐栋对应 CSV 与 OSM 引用、名称和分字段质量', () => {
  const rows = [...campus.buildings.values()].map(b => b.data)
  for (const b of loadCatalog().buildings) {
    const [entry] = searchBuildings(rows, b.building_id)
    for (const field of Object.keys(b) as (keyof typeof b)[])
      assert.deepEqual(entry[field], b[field], b.building_id + ' ' + field)
    assert.equal(searchBuildings(rows, b.footprint_ref)[0], entry)
    if (b.name) assert.ok(searchBuildings(rows, b.name).includes(entry))
    const { properties } = features.find(f => f.id === b.footprint_ref)!
    assert.equal(properties.source, 'SRC-002')
    assert.equal(properties.tags.name ?? null, b.name)
  }
})

test('模型请求超时和主动取消分开处理，拒绝 HTML 回退及截断 GLB', async t => {
  const signal = new AbortController().signal
  await assert.rejects(loadCampus('data:text/html,missing', signal), /模型路径错误/)
  await assert.rejects(loadCampus('data:application/octet-stream;base64,' + Buffer.from(bytes.slice(0,32)).toString('base64'), signal), /不完整/)
  t.mock.timers.enable({ apis: ['setTimeout'] })
  t.mock.method(globalThis, 'fetch', (_url: string, { signal }: { signal: AbortSignal }) =>
    new Promise((_resolve, reject) => signal.addEventListener('abort', () => reject(signal.reason))))
  const cancelled = new AbortController()
  const first = assert.rejects(loadCampus('cancel.glb', cancelled.signal), {name:'AbortError'})
  cancelled.abort()
  await first
  const stalled = assert.rejects(loadCampus('slow.glb', signal), /超时/)
  t.mock.timers.tick(30000)
  await stalled
})
