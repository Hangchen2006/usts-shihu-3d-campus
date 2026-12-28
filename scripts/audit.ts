import { readFileSync, readdirSync } from 'node:fs'
import { join, extname } from 'node:path'
import { strict as assert } from 'node:assert'
import { loadCatalog } from './catalog.ts'
import { demNotice } from '../src/data/credits.ts'

const read=(f:string)=>readFileSync(f,'utf8')
const json=(f:string)=>JSON.parse(read(f))
const {sources,buildings}=loadCatalog()
const allowed=new Set(['SRC-001','SRC-002','SRC-014'])
for(const id of allowed){
  const s=sources.get(id)!
  assert.match(s.license,/ODbL 1.0/)
  assert.match(s.redistribution_allowed,/^conditional/)
  assert.ok(['www.openstreetmap.org','overpass-api.de'].includes(new URL(s.url).hostname))
}
const geo=json('data/derived/shihu.geojson')
// Surrounding layers are separate from campus GeoJSON and the walking graph.
const lake=sources.get('SRC-004')!
assert.equal(lake.url,'https://www.openstreetmap.org/relation/5320064')
assert.match(lake.license,/ODbL 1.0/)
assert.match(lake.redistribution_allowed,/^conditional/)
assert.equal(lake.coordinate_system,'WGS84 (EPSG:4326)')
const dem=sources.get('SRC-005')!
const tile='Copernicus_DSM_COG_10_N31_00_E120_00_DEM'
assert.equal(dem.url,`https://copernicus-dem-30m.s3.amazonaws.com/${tile}/${tile}.tif`)
assert.match(dem.license,/^Copernicus WorldDEM-30 Licence/)
assert.match(dem.redistribution_allowed,/^conditional .*mandatory Copernicus copyright notice/)
assert.equal(dem.coordinate_system,'WGS84 (EPSG:4326) / EGM2008 vertical')
assert.ok(geo.features.every((f:{properties:{source:string}})=>allowed.has(f.properties.source)))
assert.equal(json('data/derived/mobility.json').source,'SRC-014')
assert.ok(buildings.every(b=>b.source_ids.every(id=>id==='SRC-002' || id==='SRC-009')))
const ignored=new Set(['node_modules','.git','.cache','.vite','coverage','artifacts'])
const suspicious=/(^\.env($|\.)|^\.npmrc$|^id_(rsa|ed25519)|credentials|secret|private|unlicensed|\.(pem|key|p12|pfx|kdbx|keystore|jks)$)/i
let count=0
function inventory(folder:string) {
  for(const entry of readdirSync(folder,{withFileTypes:true})) {
    if(entry.isDirectory() && ignored.has(entry.name)) continue
    if(suspicious.test(entry.name) && entry.name!=='.env.example') throw Error('发现待人工核对的敏感文件名，未读取内容')
    assert.ok(!entry.isSymbolicLink(),'发现软链接，停止预览打包')
    const file=join(folder,entry.name)
    if(entry.isDirectory()) inventory(file)
    else count++
  }
}
inventory('.')
for(const rule of ['node_modules/','dist/','.cache/','.env','.env.*','!.env.example','.npmrc','*.pem','*.key','*.p12','*.pfx',
  'id_rsa*','id_ed25519*','credentials*.json','secrets*.json','assets/private/','assets/unlicensed/','data/raw-private/','artifacts/'])
  assert.ok(read('.gitignore').split(/\r?\n/).includes(rule))
assert.deepEqual(readdirSync('assets'),['README.md'])
assert.deepEqual(readdirSync('public'),['campus.svg'])
assert.deepEqual(readdirSync('dist').sort(),['THIRD_PARTY.md','assets','campus.svg','index.html'])
const files=['dist/index.html','dist/campus.svg','dist/THIRD_PARTY.md']
const software=read('dist/THIRD_PARTY.md')
assert.ok(software.includes('MIT OR Apache-2.0'))
for (const file of ['LICENSE-MIT','LICENSE-APACHE'])
  assert.ok(software.includes(read(file).trim()),'缺少自有代码许可文本 '+file)
for (const name of ['react','react-dom','scheduler','lucide-react','three'])
  assert.ok(software.includes('## '+name+' - '), '缺少软件声明 '+name)
let glbs=0
for(const name of readdirSync('dist/assets')) {
  assert.match(name,/^(?:(?:three-core|three-webgl|index)-[\w-]+\.js|index-[\w-]+\.css|shihu-[\w-]+\.glb)$/)
  files.push('dist/assets/'+name)
  if(name.endsWith('.glb')){
    const asset=readFileSync('dist/assets/'+name)
    assert.ok(asset.equals(readFileSync('models/generated/shihu.glb')))
    const manifest=JSON.parse(asset.toString('utf8',20,20+asset.readUInt32LE(12)))
    assert.ok(!manifest.images?.length && !manifest.textures?.length && manifest.buffers.every((b:{uri?:string})=>!b.uri))
    assert.match(manifest.asset.copyright,/OpenStreetMap contributors/)
    glbs++
  }
}
assert.equal(glbs,1)
const bundle=files.filter(f=>f.endsWith('.js')).map(read).join('\n')
  .replace(/\\(?:x([\da-f]{2})|u([\da-f]{4}))/gi,(_,x,u)=>String.fromCharCode(parseInt(x||u,16)))
for(const notice of Object.values(demNotice)) {
  assert.ok(read('README.md').includes(notice),'README 缺少 WorldDEM-30 声明')
  assert.ok(bundle.includes(notice),'站点缺少 WorldDEM-30 声明')
}
assert.ok(bundle.includes('relation/5320064') && bundle.includes('SRC-004') && bundle.includes('SRC-005'))
assert.ok(bundle.includes('https://github.com/Hangchen2006/usts-shihu-3d-campus'),'缺少衍生数据获取入口')
console.log('PASS SRC-004 ODbL shoreline, SRC-005 WorldDEM-30 source, notices in README and site')
const snapshots=['data/osm/shihu.json','data/osm/walk-review.json','data/derived/shihu.geojson','data/derived/mobility.json']
for (const file of snapshots) {
  const item=json(file)
  assert.equal(item.license,'ODbL 1.0')
  assert.equal(item.licenseUrl,'https://opendatacommons.org/licenses/odbl/1-0/')
  assert.match(item.attribution,/OpenStreetMap contributors/)
}
for (const file of [...files,...snapshots,'scripts/serve.mjs']) {
  if(extname(file)==='.glb') continue
  const content=read(file)
  if (/(?:amap\.com|map\.baidu|tianditu\.|mapbox\.com|maps\.googleapis|map\.qq\.com)|BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY|\b(?:access_token|api_key|client_secret|password)["']?\s*[:=]\s*["'][a-zA-Z0-9_-]{10,}|\b(?:ghp_|github_pat_|sk-proj-)[A-Za-z0-9_-]{20,}/i.test(content))
    throw Error('预览文件中发现需要复核的引用或密钥特征，未输出匹配内容')
}
console.log('PASS',count,'project files by name,',files.length,'allowlisted build files, 1 embedded GLB, no textures or external buffers')
