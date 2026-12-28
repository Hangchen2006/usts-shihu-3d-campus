import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { execFileSync } from 'node:child_process'
import { loadCatalog } from './catalog.ts'
import { demNotice } from '../src/data/credits.ts'
import { frame } from '../src/data/geo.ts'
import { SHIHU_DEM, SHIHU_LAKE_ENU } from '../src/scene/shihuDem.ts'

mkdirSync('.cache',{recursive:true})
mkdirSync('artifacts',{recursive:true})
const dir=mkdtempSync('.cache/shihu-')
cpSync('dist',dir+'/site',{recursive:true})
cpSync('scripts/serve.mjs',dir+'/serve.mjs')
for (const file of ['data/README.md','data/osm/shihu.json','data/osm/walk-review.json','data/derived/shihu.geojson','data/derived/mobility.json']) {
  cpSync(file,dir+'/'+file,{recursive:true})
}
// Include the records needed for offline provenance, without research notes or imagery.
const {buildings,sources}=loadCatalog()
const catalog={
  attribution:'© OpenStreetMap contributors', license:'ODbL 1.0',
  licenseUrl:'https://opendatacommons.org/licenses/odbl/1-0/',
  coordinateOrder:'longitude,latitude', crsName:'WGS84 (EPSG:4326)',
  licenseScope:'OSM-derived data only (including lake shoreline). SRC-005 has its own licence.',
  sources:['SRC-001','SRC-002','SRC-004','SRC-005','SRC-009','SRC-014'].map(id=>{
    const source=sources.get(id)
    if(!source) throw Error('缺少离线来源 '+id)
    return source
  }),
  surroundings:{
    origin:frame.origin, axis:frame.axis, unit:frame.unit,
    lake:{source:'SRC-004',ref:'osm:relation/5320064',coordinateOrder:'east,north',simplifiedRing:SHIHU_LAKE_ENU},
    dem:{source:'SRC-005',...demNotice,order:'north to south, west to east',
      elevation:'EGM2008 metres = baseElevationM + decimeters / 10, before visual smoothing',...SHIHU_DEM},
  },
  buildings,
}
writeFileSync(dir+'/data/catalog.json',JSON.stringify(catalog,null,2)+'\n')
writeFileSync(dir+'/README.txt',`苏州科技大学石湖校区 · L1 本地交付包
解压全部文件，安装 Node.js 24.12 或更新的 24.x 版本。在解压目录打开终端，执行 node serve.mjs
在浏览器打开 http://127.0.0.1:4174/ ，使用 Ctrl+C 停止。如端口占用可执行 node serve.mjs 4180 并打开终端给出的地址。
无需安装依赖或联网。使用支持 WebGL 2 的浏览器。所有外链仅供自愿查阅。

查找建筑支持名称、编号、OSM 引用和类别，方向键和回车可定位。未命名建筑请按编号搜索。
底部切换三维、俯视、步行路线与漫游。步行路线仅覆盖西区两条独立步道，不提供楼门、跨桥、校门导航。速度假设 1.2 米/秒。实际通行请以现场指引为准。
漫游可用 WASD 或屏幕移动键，拖动转向。按 Esc 或点退出漫游。用建筑详情的“附近漫游”切换起始区域。
“图层”可关闭默认开启的“周边山水（上方山与石湖）”。“画质”提供晴朗日间、黄金黄昏和清晨薄雾。低画质关闭远景林群与实时阴影。
程序生成的 PBR 材质、多树种植被、水面反射与光影均为示意。周边地形和水位不用于测高、导航或通行判断。
当前为 L1 轮廓模型，64 栋高度均未知，15 m 为展示参数。地表、树木、场地划线、外观、路宽与渠宽均为示意。
25 栋有 OSM 标注名称，39 栋未命名。楼名均待校方复核。此包供本地预览。
外部网页可能无法连接。可在 data/catalog.json 按编号查阅全部建筑、位置与来源，以 footprint_ref 对照 data/derived/shihu.geojson 中的 id。步道属性见 data/osm/walk-review.json。
SRC-009 仅作校方公开文字线索，包内没有校方地图或图像。data/README.md 的 npm 命令和 CSV 路径适用于完整开发工程。

© OpenStreetMap contributors https://www.openstreetmap.org/copyright
OSM 衍生数据库见 data/，采用 ODbL 1.0 https://opendatacommons.org/licenses/odbl/1-0/
石湖简化水岸见 data/catalog.json 的 surroundings.lake（SRC-004）。坐标为局部东、北米数，场景 +X 东、−Z 北。
周边高程单独适用 Copernicus WorldDEM-30 许可（SRC-005），见 ${demNotice.licenseUrl}
N31E120 地表数据按校园原点重采样为 65×55 网格，保存在 surroundings.dem。展示时平滑并压低校界与湖岸附近地面。
${demNotice.attribution}
${demNotice.disclaimer}
${demNotice.redistribution}
自有代码可任选 MIT 或 Apache-2.0，数据和模型除外。完整代码许可及第三方声明位于 site/THIRD_PARTY.md
`)
const target=resolve('artifacts/shihu-preview.zip')
execFileSync('tar.exe',['-a','-cf',target,'-C',dir,'README.txt','serve.mjs','site','data'],{windowsHide:true})
console.log(target,readFileSync(target).length,'bytes')
