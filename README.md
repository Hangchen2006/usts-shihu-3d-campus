# 苏州科技大学 · 石湖校区 3D 数字校园

**[打开 3D 校园](https://hangchen2006.github.io/usts-shihu-3d-campus/)** · [数据来源](data/README.md) · [代码许可](LICENSE.md) · [站点软件声明](https://hangchen2006.github.io/usts-shihu-3d-campus/THIRD_PARTY.md)

这是一个非官方的交互式校园三维项目。当前交付范围为 L1 真实轮廓，支持建筑搜索、局部步行路线和第一人称漫游。场景使用石湖校区的 OSM 轮廓，包含 64 栋建筑、51 条道路、湖面、水渠、运动场和少量已绘草地。**没有可用的实测高度、楼层或立面资料。所有体块统一挤出 15 m，仅供示意。** 25 栋有 OSM 名称，39 栋仅有编号，正式名称待校方核对。

[验收清单](docs/acceptance-checklist.md) · [交付报告](docs/release-report.md) · [视觉复核与截图](docs/visual-qa.md)。已验证 Windows 下的 Chrome、Edge 及触屏模拟。真机、Safari、Firefox、长期运行和实地通行未测试。

![石湖校区三维全景，建筑高度与景观为示意](tests/evidence/route1/desktop.png)

地图数据 [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) · [周边地表来源与 Copernicus 声明](#来源与许可)

## 在 Windows 上运行

用 Node.js 24.12 及以上的 24.x、npm 和支持 WebGL 2 的浏览器。在项目根目录打开 PowerShell。本机验证使用 Node 24.21.0、npm 11.19.0。首次安装需要 npm 网络，模型和矢量快照已随项目保存。

```powershell
npm.cmd ci
npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

浏览器打开 [本地校区](http://127.0.0.1:5173/)，在启动终端按 Ctrl+C 停止服务。端口被占用时选空闲端口并打开 Vite 报出的地址。开发和预览只需本地 HTTP，直接双击 HTML 无法正确加载资源。

- 鼠标左键旋转，右键平移，滚轮缩放。触屏单指旋转，双指平移或缩放。点击建筑或名称查看来源、基底面积与置信度。
- “俯视图”固定正北，便于比照轮廓。指北针回正，四角按钮恢复三维全景。竖屏初始方向随地块长轴调整。
- 从“图层”开启坐标轴与 100 m 网格，或关闭示意树木和球场划线。打开 [空场景](http://127.0.0.1:5173/?empty=1) 可独立测试相机与坐标轴。
- **周边山水** 默认开启。在“图层”切换“周边山水（上方山与石湖）”可比较周围地形、石湖和独立校园底座。“湖面与水渠”控制校内水体。
- **画质** 可选晴朗日间、黄金黄昏、清晨薄雾。光影、多树种植被、程序化 PBR 地表和水面反射均为示意，不代表实际天气、日照或水位。低画质关闭实时阴影和远景林群。
- **查找建筑** 支持 OSM 名称、完整或简写编号、图元引用、类别和名称状态筛选。可试“图书馆”“Ｃ１”“027”“relation/5321662”。空结果不会追加猜测的名称。点击结果或用上下键和回车定位，自动恢复隐藏的建筑层，高亮对应轮廓。核对位置不代表名称或高度已核实。
- **步行路线** 仅支持西区两段 OSM 步道的四个端点。默认南段约 146 m，北段约 47 m。可互换起终点。依据局部米制中心线按 Dijkstra 求最短路，以假设步速 1.2 m/s 估时，向上取整到秒，未含候行。两段之间缺少经核实的步行连接，跨段或选择无入口记录的建筑将报告无路径。没有楼门到楼门的导航能力，实际通行请遵循现场指示。
- **漫游** 从西区步道进入，或点选建筑后用“附近漫游”从附近的虚拟视点查看。WASD 平移，鼠标拖动或方向键转向，触屏可按住移动键并拖动画面。用 Esc 或“退出漫游”回到先前的鸟瞰视角。移动速度为虚拟场景的 4 m/s，和步行估时独立。碰撞覆盖校园边界、楼体、湖面及示意渠宽，未模拟室内、真实桥面高差、树木和临时封路。虚拟视点不代表实际入口。

## 快速预览

Git 仓库不含构建目录和 ZIP。按上节安装依赖后，可在 Windows PowerShell 生成并验证本地包。打包用系统 tar.exe，测试需安装 Chrome。

```powershell
npm.cmd run package:preview
npm.cmd run test:preview
```

解压 `artifacts/shihu-preview.zip`，在解压目录运行 `node serve.mjs`，打开 [本机预览](http://127.0.0.1:4174/)。只需 Node 24.12+ 和 WebGL 2，无需安装 npm 依赖。端口冲突可改用 `node serve.mjs 4180`。包内附带 OSM 与 Copernicus 署名、许可链接、快照与派生数据。可在包内 `data/catalog.json` 按建筑编号查来源，并以 `footprint_ref` 对照 `data/derived/shihu.geojson`。主场景加载和交互无需外网。

## 数据转换与程序化建模

沿用调研中的 React + TypeScript + Vite，直接用 Three.js、OrbitControls 和 GLTFLoader。Node 直接运行 TypeScript，前端与建模共享椭球坐标和类型定义。校内保留平面模型，周边山水从本地样本生成，纹理和天空在浏览器中绘制。无需 Blender、Python 或 API 密钥。请在项目根目录的新终端执行下列命令。浏览器回归分别需要本机安装 Chrome 和 Edge。最后一条启动 [构建预览](http://127.0.0.1:4173/)，按 Ctrl+C 停止。

```powershell
npm.cmd run generate
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
npm.cmd run audit:local
npm.cmd run test:browser
npm.cmd run test:browser -- --edge
npm.cmd run preview -- --host 127.0.0.1
```

| 命令 | 输入与输出 |
|---|---|
| `npm run generate` | 离线依次执行 `data:convert`、`model` 和 `mobility`，重建四个派生文件 |
| `npm run data:convert` | 从 `data/osm/shihu.json`、两张 CSV 重建 `data/derived/shihu.geojson` |
| `npm run model` | 读取 GeoJSON 与清单，生成 [校园 GLB](models/generated/shihu.glb) 和独立的 `models/generated/schematic.json` |
| `npm run mobility` | 从 OSM 快照、复核记录和 GeoJSON 生成 `data/derived/mobility.json`，包括步行图、碰撞边界和小地图线 |
| `npm test` | 运行数据、坐标、几何、元数据、模型、搜索、寻路及碰撞测试 |
| `npm run build` | 类型检查后生成 `dist/`，包括相对路径资源和 `THIRD_PARTY.md` |
| `npm run test:browser` | 用本机 Chrome 测试最新构建，截图写入 `.cache/route1-chrome/`。加 `-- --edge` 用 Edge，截图写入 `.cache/route1-edge/` |
| `npm run audit:local` | 对文件名、构建白名单、来源、GLB 内嵌资源和常见风险特征做本地预检 |
| `npm run package:preview` | 在 Windows 用系统 tar.exe 构建、预检并生成本地预览 ZIP |
| `npm run test:preview` | 解压预览包，启动临时 HTTP 服务，阻断外部请求，用 Chrome 验证模型、署名、山水与三时段、搜索、路径及漫游 |
| `npm run preview` | 在本地预览 `dist/`，默认端口 4173 |

安装依赖后，常规生成、构建和回归均可离线完成。[周边原始数据比对](tests/README.md) 和 OSM 更新需要联网。执行 `npm.cmd run data:fetch` 只写缓存。核对差异并备份快照后，执行 `npm.cmd run data:import` 更新快照和 GeoJSON，再执行 `npm.cmd run data:review` 从 Overpass 复核道路标签与节点。随后执行 `generate`、测试与构建。遇到来源、数量或几何不符时先复核，详见 [数据与误差说明](data/README.md)。

模型坐标原点为 WGS84 120.572600° E、31.251800° N。每单位 1 m，+X 东、+Y 上、−Z 北。建筑基底在 Y=0。面板显示的基底面积取自轮廓净面积。占位高度、路宽、渠宽、底座厚度集中在 `scripts/schematic.ts`，不会回写 CSV。更多信息见 [模型约定](models/README.md) 和 [测试说明](tests/README.md)。

## 来源与许可

**自有代码采用 [MIT](LICENSE-MIT) 或 [Apache-2.0](LICENSE-APACHE)，使用者任选其一。** 详见[代码授权范围](LICENSE.md)。校方原始资料、模型、地理数据、截图和第三方软件的权利分别处理。学校名称仅用于说明场景对象。详见[文件与许可范围](docs/redistribution.md)。

Map data [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，依据 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 使用。校界为 [way/356387820](https://www.openstreetmap.org/way/356387820)，校内要素及步行标签由 Overpass 获取，对应 [来源表](data/sources.csv) 的 SRC-001、SRC-002、SRC-014。SRC-009 仅作文字核对线索。石湖水岸来自 [relation/5320064](https://www.openstreetmap.org/relation/5320064)（SRC-004），简化容差 20 m，显示时裁至周边网格。OSM 衍生数据库按相同许可提供，分发须保留署名、许可和衍生数据获取方式。未使用校方版权图片或商业底图。

SRC-005 单独适用 [Copernicus WorldDEM-30 许可第 6 条](https://dataspace.copernicus.eu/sites/default/files/media/files/2025-06/copernicus_contributing_mission_data_access_v2_cop_dem_licenses.pdf#page=23)。GLO-30 N31E120 地表数据原始分辨率约 30 m。随源码的 [周边样本](src/scene/shihuDem.ts) 和包内 `data/catalog.json` 的 `surroundings` 保留 65×55 高程网格和简化水岸。网格东西 ±2400 m、南北 ±2000 m，由北向南、逐行从西向东，间距 75 m × 约 74.07 m。EGM2008 高程约为 3.21 m 加上样本分米数除以 10。渲染时平滑并在校界、湖岸附近压低地形。该层不用于校内测高、碰撞或步行导航，`generate` 不会重采样原始瓦片。

produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.

依法或受委托负责哥白尼计划的各组织，对 Copernicus WorldDEM-30 的任何使用均不承担责任。本项目未经数据提供方或计划机构背书。再分发时须保留署名与责任声明，并要求后续分发者遵守相同义务。

构建生成的 `dist/THIRD_PARTY.md` 同时保留自有代码的两份许可全文和以下软件声明。对外使用前仍需按实际场景核对地图审核、数据许可、署名和衍生数据获取方式。

| 直接依赖 | 用途 | 许可 |
|---|---|---|
| react、react-dom、three | 界面、三维渲染、模型几何 | MIT |
| lucide-react | 界面图标 | ISC，含 MIT 来源图标，详见随包声明 |
| vite、@vitejs/plugin-react、@types/node、@types/react、@types/react-dom、@types/three | 构建与类型声明 | MIT |
| csv-parse、polygon-clipping、@gltf-transform/core | CSV、边界裁剪与路面合并、GLB 导出 | MIT |
| typescript、gltf-validator、playwright-core | 类型检查、模型校验、浏览器测试 | Apache-2.0 |

## GitHub Pages

源码分支为 `main`，网站发布分支为 `gh-pages`，服务目录为该分支根目录。项目路径是 `/usts-shihu-3d-campus/`，Vite 以 `./` 作为资源基址。两个分支分别维护，推送源码不会同步重建网站。

更新站点时先在源码目录运行 `npm.cmd ci`、`npm.cmd run build`、`npm.cmd test`、`npm.cmd run audit:local` 和浏览器回归。检查来源与可再分发权限。发布分支仅放经过核对的 `dist/` 内容与空的 `.nojekyll`，不上传整个工作目录。按正常提交更新该分支，保留历史。等待 Pages 构建完成后核对线上首页、样式、脚本、许可文件和模型的 HTTP 状态及字节。确认 GLB 以 `model/gltf-binary` 返回并可在场景中选择建筑。

## 协同开发流程

后续由 Antigravity 根据 `HANDOFF.md` 补充 T07 所需资料和实机视觉测试，Codex 负责录入核验、补测和交付包更新。以下为原始协作流程备查。

1. 解压整个文件夹到电脑合适位置，例如 `D:\Projects\USTS-3D-Campus`。
2. 用 Antigravity 和 Codex 分别打开同一个解压后的项目根目录。
3. 先将 `prompts/01_Antigravity启动提示词.md` 的内容完整发送给 Antigravity，完成资料调研和数据记录。
4. 待 Antigravity 更新 `HANDOFF.md`、`TASKS.md` 和 `PROGRESS.md` 后，将 `prompts/02_Codex启动提示词.md` 发送给 Codex。
5. Codex 完成基础框架后，按任务清单依次传递 `prompts/03_Antigravity视觉开发提示词.md`、`prompts/04_Codex功能开发与审查提示词.md`。
6. 最后使用 `prompts/05_联合验收提示词.md` 检查项目，并根据需要使用 `prompts/06_GitHub发布提示词.md`。

每次切换智能体时，先保存文件、完成当前任务记录，再通知另一智能体继续。不要让两者同时修改同一文件。

## 文件说明

| 文件或目录 | 作用 |
|---|---|
| AGENTS.md | 全项目强制协作及工程规范 |
| PROJECT.md | 需求、技术架构、交付标准 |
| TASKS.md | 任务清单、阶段与验收条件 |
| PROGRESS.md | 记录完成情况及测试结果 |
| HANDOFF.md | 智能体之间唯一的任务交接入口 |
| prompts/ | 六个可直接复制的专用提示词 |
| docs/ | 资料调研与精细建模规范 |
| data/ | 数据来源和待核实建筑记录 |
| assets/ | 自有或合法使用的影像、纹理 |
| models/ | GLB 模型及独立示意层 |
| scripts/ | 地理处理和程序化建模脚本 |
| src/ | 网站代码 |
| tests/ | 项目自动化测试 |

## 目标

在尽可能还原苏州科技大学石湖校区真实地理布局的前提下，制作可在 Windows、iPad 和手机浏览器中运行的交互式校园三维网站。

## 最重要的原则

没有来源的建筑位置、名称、高度及外观不得当作事实。没有足够数据时，先制作为明确标注的示意模型，不得声称已还原真实校园。
