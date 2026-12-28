import assert from 'node:assert/strict'
import test from 'node:test'
import { loadCatalog } from '../scripts/catalog.ts'
import { searchBuildings } from '../src/data/search.ts'
import { readBuilding } from '../src/data/schema.ts'

const {buildings} = loadCatalog()
test('搜索只匹配本校清单，精确名称与编号优先，支持全角和空格', () => {
  assert.equal(searchBuildings(buildings, ' 教学楼 ')[0].name,'教学楼')
  assert.equal(searchBuildings(buildings, 'Ｃ １ 教学楼')[0].building_id,'SH-BLD-004')
  for (const q of ['SH bld 027','027','relation/5321662','5321662']) {
    const item = searchBuildings(buildings,q)[0]
    assert.equal(item.building_id,'SH-BLD-027')
    assert.equal(item.name,null)
    assert.equal(item.position_quality,'estimated')
  }
  assert.equal(searchBuildings(buildings,'图书馆')[0].name_quality,'estimated')
  assert.equal(searchBuildings(buildings,'食堂餐饮')[0].name,'二食堂')
})
test('搜索筛选、未知名称和空结果', () => {
  assert.equal(searchBuildings(buildings,'','named').length,25)
  assert.equal(searchBuildings(buildings,'','unnamed').length,39)
  for (const q of ['未命名建筑','江枫校区','天平校区','SH-BLD-065','---']) assert.deepEqual(searchBuildings(buildings,q),[])
  assert.deepEqual(searchBuildings(buildings,'图书馆','unnamed'),[])
})
test('模型拒绝伪造来源、坐标、空白名称及楼层状态矛盾', () => {
  const row = {...buildings[0], area_m2:100, dimensions_quality:'estimated', displayHeight_m:15, heightSource:'placeholder'}
  assert.equal(readBuilding(row).building_id,'SH-BLD-001')
  for (const patch of [{source_ids:['SRC-002','not-a-source']},{point:[31,120]},{name:' '},{floors:6}]) {
    assert.throws(()=>readBuilding({...row,...patch}))
  }
})
