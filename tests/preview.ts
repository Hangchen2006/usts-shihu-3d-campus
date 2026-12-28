import { strict as assert } from 'node:assert'
import { mkdirSync, mkdtempSync, readFileSync, readdirSync } from 'node:fs'
import { execFileSync,spawn } from 'node:child_process'
import { once } from 'node:events'
import { chromium } from 'playwright-core'
import { loadCatalog } from '../scripts/catalog.ts'
import { demNotice } from '../src/data/credits.ts'
import { frame } from '../src/data/geo.ts'
import { SHIHU_DEM, SHIHU_LAKE_ENU } from '../src/scene/shihuDem.ts'
import { checkCredits, environmentCycle } from './browserChecks.ts'

mkdirSync('.cache',{recursive:true})
const dir=mkdtempSync('.cache/check-preview-')
const siteFiles=['index.html','campus.svg','THIRD_PARTY.md',...readdirSync('dist/assets').map(f=>'assets/'+f)]
const dataFiles=['data/README.md','data/osm/shihu.json','data/osm/walk-review.json','data/derived/shihu.geojson','data/derived/mobility.json']
const expected=['README.txt','serve.mjs','data/catalog.json',...dataFiles,...siteFiles.map(f=>'site/'+f)]
const entries=execFileSync('tar.exe',['-tf','artifacts/shihu-preview.zip'],{encoding:'utf8',windowsHide:true})
  .trim().split(/\r?\n/).filter(n=>!n.endsWith('/'))
assert.deepEqual(entries.sort(),expected.sort())
execFileSync('tar.exe',['-xf','artifacts/shihu-preview.zip','-C',dir],{windowsHide:true})
for(const f of siteFiles) assert.ok(readFileSync(dir+'/site/'+f).equals(readFileSync('dist/'+f)),f)
for(const f of [...dataFiles,'serve.mjs'])
  assert.ok(readFileSync(dir+'/'+f).equals(readFileSync(f==='serve.mjs'?'scripts/serve.mjs':f)),f)
const catalog=JSON.parse(readFileSync(dir+'/data/catalog.json','utf8'))
const {buildings,sources}=loadCatalog()
assert.deepEqual(catalog.buildings,buildings)
assert.deepEqual(catalog.sources,['SRC-001','SRC-002','SRC-004','SRC-005','SRC-009','SRC-014'].map(id=>sources.get(id)))
assert.equal(catalog.license,'ODbL 1.0')
assert.match(catalog.licenseScope,/OSM-derived data only/)
const {origin,lake,dem}=catalog.surroundings
assert.deepEqual(origin,frame.origin)
assert.equal(lake.source,'SRC-004')
assert.equal(lake.ref,'osm:relation/5320064')
assert.deepEqual(lake.simplifiedRing,SHIHU_LAKE_ENU)
assert.equal(dem.source,'SRC-005')
for(const [key,value] of Object.entries({...SHIHU_DEM,...demNotice})) assert.deepEqual(dem[key],value)
const readme=readFileSync(dir+'/README.txt','utf8')
assert.match(readme,/OpenStreetMap contributors[\s\S]*ODbL 1.0/)
for(const item of [...Object.values(demNotice),'周边山水','晴朗日间','黄金黄昏','清晨薄雾','SRC-004','SRC-005'])
  assert.ok(readme.includes(item),'missing preview notice or instruction')
console.log('PASS ZIP allowlist',entries.length,'files, byte checks and offline catalog',buildings.length)
const child=spawn(process.execPath,['serve.mjs','0'],{cwd:dir,windowsHide:true})
try {
  const [output]=await Promise.race([once(child.stdout,'data'),once(child,'exit').then(()=>{throw Error('本地预览未启动')})])
  const url=String(output).trim()
  assert.ok(url.startsWith('http://127.0.0.1:'))
  assert.equal((await fetch(url+'data/osm/shihu.json')).status,404)
  assert.equal((await fetch(url+'data/catalog.json')).status,404)
  assert.equal((await fetch(url+'serve.mjs')).status,404)
  assert.equal((await fetch(url+'THIRD_PARTY.md')).status,200)
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
  try {
    const page=await browser.newPage()
    const errors:string[]=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error') errors.push(m.text())})
    page.on('request',req=>{if(!req.url().startsWith(url)) errors.push('external request')})
    await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort())
    const glb=page.waitForResponse(r=>r.url().endsWith('.glb'))
    await page.goto(url)
    await page.getByRole('button',{name:'图书馆',exact:true}).waitFor()
    const model=await glb
    assert.equal(model.headers()['content-encoding'],'gzip')
    assert.equal(model.headers()['content-type'],'model/gltf-binary')
    assert.ok((await model.body()).equals(readFileSync('models/generated/shihu.glb')))
    await checkCredits(page)
    await environmentCycle(page,dir)
    console.log('PASS offline SRC-004/005, terrain and all three lighting presets')
    await page.getByRole('button',{name:'查找建筑'}).click()
    await page.getByRole('searchbox').fill('027')
    await page.getByRole('searchbox').press('Enter')
    assert.match(await page.locator('aside').innerText(),/osm:relation\/5321662/)
    await page.getByRole('button',{name:'步行路线'}).click()
    assert.match(await page.locator('.trip-result').innerText(),/146 米[\s\S]*2 分 2 秒/)
    await page.getByRole('button',{name:'第一人称漫游'}).click()
    await page.getByRole('button',{name:'退出漫游'}).click()
    await page.getByRole('button',{name:'三维视图'}).click()
    await page.getByRole('button',{name:'图书馆',exact:true}).waitFor()
    assert.deepEqual(errors,[])
    console.log('PASS extracted archive, local-only HTTP, gzip GLB',model.headers()['content-length'],'bytes, Chrome + route panel')
  } finally {await browser.close()}
} finally { child.kill() }
