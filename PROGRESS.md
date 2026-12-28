# 项目进度日志

初始状态：项目协同模板已准备，尚未执行校园资料调研、模型制作或网站开发。

## 进度记录模板

### [日期] / [智能体] / [任务编号]
- 状态：TODO / IN_PROGRESS / BLOCKED / DONE
- 完成工作：
- 变更文件：
- 数据来源与真实性影响：
- 实际执行的验证命令：
- 验证结果：PASS / FAIL / NOT RUN（附简要输出或证据）
- 已知问题：
- 下一任务与建议负责人：

每轮工作后新增记录，不覆盖旧的历史记录。

### 2026-12-27 / Antigravity / T01
- 状态：DONE
- 完成工作：
  1. 调研并核实苏州科技大学**石湖校区**（虎丘区学府路 99 号 / 法定住所科锐路 1 号）官方公开资料与开源 GIS 数据，严格排除江枫校区（`way/478152198`）、天平校区（`way/1239374843`）、周边邻校及易混淆院校（苏州工学院），并纠偏 Wikidata `Q6579566` 坐标指向江枫校区（偏移约 6 km）的问题。
  2. 通过 OpenStreetMap Overpass API 与 OSM 0.6 REST API 实测核查石湖校区边界（`way/356387820`，v12，2026-04-06 更新，东西 1664.9 m × 南北 957.7 m，面积 979,327.5 m² / 约 1,469.0 亩）及内部全部要素：64 栋建筑轮廓（63 闭合 way + 1 个带中庭多边形 `relation/5321662`）、51 条道路（9,847.2 m，单连通 186 节点，仅 2 条 footway）、1 处湖面 + 3 条水渠线、8 处运动场地、2 处草地、0 个校门节点；同时验证 Copernicus DEM GLO-30 (`N31E120`) 公开可用（HTTP 200）。
  3. 补全 `data/sources.csv`（13 条来源及许可、坐标系、再分发合规记录）与 `data/buildings.csv`（64 栋实存建筑轮廓记录：25 栋有 OSM 名称，39 栋留空未编造；0 栋有层数/高度，全部留空并标注 `height_quality=unknown`、`facade_quality=unknown`；`position_quality` 为 24 `verified` / 40 `estimated`）。
  4. 生成 `docs/research-report.md`，涵盖来源可靠性、许可与再分发评估、WGS84 椭球 ENU 局部米制坐标转换规范（原点 `120.572600°E, 31.251800°N`）、覆盖率与拓扑误差检查、真实与示意边界、L0–L3 建模策略、阻塞项与用户补充照片/图纸清单，以及原创三维视觉与信息界面规划。
- 变更文件：
  - `data/sources.csv`
  - `data/buildings.csv`
  - `docs/research-report.md`
  - `TASKS.md`
  - `PROGRESS.md`
  - `HANDOFF.md`
- 数据来源与真实性影响：
  - 全部可再分发矢量/高程采用 WGS84（OSM ODbL 1.0 + Copernicus WorldDEM-30 Licence），严格排除不可再分发或存在加密偏移的国内图商（高德 GCJ-02、百度 BD-09、天地图 CGCS2000）及未授权的校方版权图像（官网 `xydt.htm` 平面图仅登记 URL，未下载入库）。
  - 64 栋建筑均来源于 OSM 真实矢量轮廓，未编造任何楼名、层数、高度或外立面细节。
- 实际执行的验证命令：
  - OSM Overpass API / OSM 0.6 REST API / Copernicus DEM HEAD / 14 个候选来源 URL HTTP 200 可达性核查脚本
  - 几何闭合、多边形点包含、边段相交及路网连通性拓扑校验脚本
  - `python "<scratch>/verify_t01.py"`（校验 `data/sources.csv`、`data/buildings.csv` 表头、唯一性、外键 `source_ids` 完整性、坐标严格落在石湖校区范围、无江枫/天平混入、无编造高度/楼层及 `docs/research-report.md` 关键章节完整）
- 验证结果：
  - 数据源可达性与拓扑核查：PASS（14/14 候选来源 URL 返回 HTTP 200；64 栋建筑 0 未闭合、0 越界、0 几何重叠；51 条道路 1 个连通分量）
  - CSV 与报告完整性校验：PASS（`ALL CHECKS PASSED: sources=13, buildings=64 (named=25, unnamed=39, pos_q={'verified': 24, 'estimated': 40}), report_chars=15380`）
  - 浏览器视觉核查官网 `xydt.htm` 平面图标注：NOT RUN（本机 Chrome 未开启 `chrome://inspect/#remote-debugging`，`browser` 子代理无法连接 Chrome DevTools；且遵循规范未下载校方版权原图）
- 已知问题与真实数据缺口：
  1. 党委宣传部 `宣通〔2025〕13号` 石湖校区楼宇/道路最新命名 PDF 仅限校内网访问，外部不可直达；39 栋 OSM 建筑（尤其东区 14 栋与西南宿舍区 20 栋）尚未核实正式楼名。
  2. 全部 64 栋建筑的层数（`floors`）与实测高度（`height_m`）均缺失（0/64），T04 挤出须使用独立配置的占位高度并明确标注为示意。
  3. 开源图库（Wikimedia Commons 等）无石湖校区建筑外立面 CC 许可照片（0 张可用），T07 精细外立面建模需等待用户补充自有授权照片。
  4. OSM 缺少校门精确坐标（0 个）、校内人行步道（仅 2 条 `footway`）与大部分绿化面（仅 2 块 `grass`），影响 T09 步行导航完整性。
- 下一任务与建议负责人：T02（架构设计、初始化 Web 项目），建议负责人：Codex（随后连续推进 T03、T04）。

### 2026-12-27 / Codex / T02、T03、T04

**T02 DONE**　根据 T01 选用 React 19、TypeScript 6、Vite 8、Three.js 0.188。单一 Three.js 场景管理相机、网格、拾取和按需渲染。竖屏调整初始朝向，窄屏降低像素比上限并关闭阴影。提供空场景、加载反馈、资源错误重试、WebGL 不可用提示和数据面板。锁文件保存确切版本。

**T03 DONE**　通过 SRC-001/002 的 Overpass 查询取得 197 个候选，选定 130 个要素固化到 WGS84 快照。校界、63 个建筑 way、1 个带中庭 relation、51 条道路、3 条渠、1 处湖面、8 处运动场、2 处草地导入成功。按校界裁剪并转换为 WGS84 椭球局部 ENU，统一 +X 东、+Y 上、−Z 北。面积和路长差异详见 [数据说明](data/README.md)，T01 两个原始 CSV 和报告的 SHA-256 均与接手时一致。

**T04 DONE**　Node/Three.js 程序化生成分层平地底盘、路面、水面、运动场与 64 个独立可选建筑。输出 [shihu.glb](models/generated/shihu.glb) 共 4,293 三角面，389,712 字节。原始高度和层数保留 null，单独用 15 m 占位。单独生成的树木和球场划线可关闭，未写入 GLB 或 GeoJSON。

#### 改动文件

| 部分 | 路径 |
|---|---|
| 工程 | `package.json`、`package-lock.json`、`tsconfig.json`、`vite.config.ts`、`index.html`、`public/campus.svg` |
| 场景 | `src/{main.tsx,App.tsx,style.css,README.md}`、`src/data/{geo,schema,load}.ts`、`src/scene/{viewer,landscape}.ts` |
| 数据与建模 | `scripts/{fetch,catalog,clip,convert,schematic,landscape,model}.ts`、`data/osm/shihu.json`、`data/derived/shihu.geojson`、`models/generated/{shihu.glb,schematic.json}`、scripts、data、models 的 README |
| 验证与协作 | `tests/{data.test.ts,model.test.ts,browser.ts,gltf-validator.d.ts,README.md}`、`tests/evidence/*.png`、`README.md`、`TASKS.md`、`PROGRESS.md`、`HANDOFF.md` |

#### 实际执行与结果

环境为 Windows 11、Node 24.21.0、npm 11.19.0、Chrome 159.0.8154.113。以下均在本地执行。

| 验证 | 结果 |
|---|---|
| `npm.cmd run data:fetch`、`npm.cmd run data:import` | PASS。Overpass 快照时间 2026-12-26T18:31:24Z。校内节点口径排除两条仅穿界的外围线。 |
| Python 3.12 + 临时 pyproj 3.8.0，`Geod.polygon_area_perimeter` 和 `Transformer.from_pipeline` | PASS。校界与建筑净面积分别约 976302.62、129269.87 m²，两项与切平面计算之差均小于 0.01 m²。三组参考坐标写入测试。仅独立核查使用，项目无需 Python。 |
| `npm.cmd ci --no-audit --no-fund --registry=https://registry.npmjs.org` | PASS。按锁文件干净安装 43 个包。 |
| `npm.cmd run generate` 连续两次，`Get-FileHash`、`Compare-Object` | PASS。离线重建前后 GeoJSON、GLB、示意 JSON 三文件 SHA-256 一致。GLB 为 `F6CB0394273CFC0BA3552D4EA3AC8999F513AF88FCC10AC8A4BEAFA7F423BD4B`。 |
| `npm.cmd run typecheck`、`npm.cmd test` | PASS。10/10，包含 CSV 校验、几何、孔洞、逐顶点坐标和净面积、示意字段隔离。Khronos 校验 0 错误、0 警告。 |
| `npm.cmd run build` | PASS。Vite 生成 dist、GLB、依赖许可声明及分块资源。 |
| `npm.cmd run test:browser` | PASS。本机无头 Chrome + SwiftShader，桌面 1440×900 检查旋转、右键平移、滚轮、复位、俯视、指北、图层、点标签和射线选楼。触屏模拟 390×844、820×1180 检查点选及面板边界。空场景、模型 503 重试、模拟无 WebGL 提示通过。 |
| `npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort` | PASS。Chrome 实际访问，主页和 GLB 返回 HTTP 200，显示建筑标签。 |

可复查 [桌面全景](tests/evidence/desktop.png)、[正北网格](tests/evidence/coordinates.png)、[手机模拟](tests/evidence/touch-390.png)。其余自动截图可运行浏览器测试重建。开发时遇到路面布尔运算闭环失败，改用 polygon-clipping 并对示意路口做毫米对齐后重建通过。第一次统计测试误漏校界，已按七类要素逐项求和修正。

#### 限制与交接

- 位置 24 已核对、40 估算。25 个 OSM 名称的正式写法待核，39 个无名称。全部缺实测高度、楼层和立面。地表为 Y=0 平面，未接入 DEM。校门与步行网仍不完整，不能将可视化路面用于导航。
- **NOT RUN**　iPad、iPhone、Android 真机，Safari、Firefox、Edge，真实多指手势、独立显卡性能与长时稳定性，实地测绘及完整 T06/T12 验收。没有外部部署、Git 初始化、提交或推送。原项目无 Git。
- 本地临时 pyproj 安装位于已忽略的 `.cache/check/`，自动策略拦截了清理命令，未打入构建。
- 下一步由 Antigravity 接手 T05。当前提供的是可运行的技术基线，视觉及多端正式验收仍待完成。

### 2026-12-27 / Antigravity / T05
- 状态：DONE
- 完成工作：
  1. 视觉与三维场景升级（`src/scene/viewer.ts`、`src/scene/landscape.ts`）：启用 `NeutralToneMapping` 与三点日间光照（主阳 + 东北天光补光 + 半球光），细分湖面/水渠微高光与已核对/估算建筑材质层次；为独立示意图层树木补充低面数实例化树干（可一键关闭，未改动 GLB）；新增桌面端节流悬停预览、`focus(id)` 视角聚焦、`位置质量着色` 模式及缩放自适应标签显示与左右防溢出校验。
  2. 信息面板与现代交互模块化（`src/App.tsx`、`src/style.css`、`src/components/{BuildingDetails,SearchPanel,AboutPanel,LayersAndQualityPanel}.tsx`）：新增 `查找建筑` 入口（仅检索 64 栋实存轮廓，含全部/已命名/未命名筛选与非石湖校区空结果提示）、`画质` 三档设置（低/中/高，联动阴影分辨率/开关、树冠投影与 DPR 上限，附窄屏降级提示）、6 字段数据质量徽章、WGS84 质心显示、缺失外立面照片的建议补拍角度卡片、位置质量图例条及触屏防穿透滚动适配。
  3. 扩充 `tests/browser.ts` 视觉与布局断言（保留全部已有断言，新增横向溢出、标签边缘裁切、顶栏防重叠、搜索空结果、未命名中庭楼 `SH-BLD-027` 定位、位置质量视图及画质切换测试），目视复查 13 张多视口截图并当场修复 5 项视觉细节（390 px 手机超长标签左溢出、1440×900 详情卡底边截断、820×1180 平板详情卡遮挡图书馆、双搜索清除图标及分段按钮过渡滞后），形成 `docs/t05-visual-review.md`。
- 变更文件：
  - `src/App.tsx`、`src/style.css`
  - `src/scene/viewer.ts`、`src/scene/landscape.ts`
  - `src/components/BuildingDetails.tsx`、`src/components/SearchPanel.tsx`、`src/components/AboutPanel.tsx`、`src/components/LayersAndQualityPanel.tsx`（新增）
  - `tests/browser.ts`（仅增补断言，未删旧断言）
  - `docs/t05-visual-review.md`（新增）
  - `TASKS.md`、`PROGRESS.md`、`HANDOFF.md`
- 数据来源与真实性影响：
  - 未修改 `data/sources.csv`、`data/buildings.csv`、`data/derived/shihu.geojson`、`models/generated/shihu.glb`、`models/generated/schematic.json` 及 `src/data/*`；经 `Get-FileHash` 复核 `shihu.glb` SHA-256 仍为 `F6CB0394273CFC0BA3552D4EA3AC8999F513AF88FCC10AC8A4BEAFA7F423BD4B`。
  - 未编造任何建筑名称、高度、层数或外立面细节；全校无合法立面照片（0 张），保留 L1 基础体块并在 UI 显式提示缺口与所需补拍角度。
- 实际执行的验证命令：
  - `npm.cmd run build`（含 `tsc --noEmit` 与 `vite build`）
  - `npm.cmd test`
  - `npm.cmd run test:browser`（本地无头 Google Chrome 159.0.8154.113 + SwiftShader）
  - `Get-FileHash data\sources.csv, data\buildings.csv, models\generated\shihu.glb, models\generated\schematic.json`
- 验证结果：
  - `npm.cmd run build`（含 typecheck）：PASS（417 ms，0 错误）
  - `npm.cmd test`：PASS（10/10）
  - `npm.cmd run test:browser`：PASS（桌面 1440×900、触屏模拟 390×844 与 820×1180、搜索空结果与未命名楼定位、位置质量模式、画质三档、布局防溢出防裁切、HTTP 503 重试、空场景、WebGL 不可用全通过，0 控制台/页面报错）
  - 多视口截图目视验收（13 张 `.cache/screens/*.png`）：PASS
  - 实体移动设备（iPad/iPhone/Android）、Safari/Firefox/Edge、真实多指手势与硬件 GPU 帧率测试：NOT RUN
- 已知问题与数据缺口：
  - 全部 64 栋建筑高度、楼层与外立面仍为 `unknown`（15 m 占位示意），39 栋建筑无名称，25 栋 OSM 名称待对照 2025 校方文件核实；校门与校内步行步道仍缺失；`assets/` 无可用建筑照片（阻塞后续 T07 精细外立面，不阻塞 T06/T08）。
- 下一任务与建议负责人：T06（MVP 核心验收，可由 Codex 按需衔接 T08/T09/T10），建议负责人：Codex。

### 2026-12-27 / Codex / T06、T08、T09、T10 和 T12/T13 预检

- **T06 DONE**　确认 Antigravity 已移交，原目录无 Git，隔离复现 T05 构建、10 项测试和 Chrome 回归。保留 T05 报告、原断言及截图，新增 [审查记录](docs/release-report.md) 与 [验收清单](docs/acceptance-checklist.md)。
- **T08 DONE**　复用 SearchPanel 和已有 GLB 清单。增加名称规范化、排序、实际编号、质量文本、上下键和回车、空结果提示。修正关闭建筑图层后无法定位及面板遮挡问题。
- **T09 DONE（仅已核对的局部步道）**　新增 SRC-014 复核 51 条路和 186 个节点，排除未证实可步行的车道和桥。西区南、北两段各两个端点，双向可选，Dijkstra 路径长度约 145.633 m、47.006 m。按 1.2 m/s 估算分别 122 秒、40 秒。无楼门及跨段通行依据时不画线并提示不可达。缺少全校连续步道，未实地测量。
- **T10 DONE**　透视相机、键鼠和触屏替代输入、方向缩略图、Esc 与退出按钮、建筑附近虚拟视点，整段检测楼体、校界和水面碰撞。支持返回原鸟瞰相机。复用渲染器、实例化树木和按需调度，低画质远景减少描边并缓存静态阴影。
- **T12/T13 BLOCKED**　独立预检、文档与 `artifacts/shihu-preview.zip` 已完成。T07 缺少有权使用的立面材料，T11 未完成，Antigravity 尚未出具本轮视觉报告。不能签署联合验收或正式发布。

#### 变更范围

| 部分 | 文件 |
|---|---|
| 界面和三维 | `src/App.tsx`、`main.tsx`、`style.css`、`explore.css`、`components/{AboutPanel,BuildingDetails,SearchPanel,RoutePanel,RoamControls}.tsx`、`scene/{viewer,route,roam}.ts` |
| 数据 | `src/data/{schema,search}.ts`、`src/navigation/{campus,geometry,network}.ts`、`data/sources.csv` 追加 SRC-014、`data/osm/walk-review.json`、`data/derived/mobility.json` |
| 工具和测试 | `scripts/{mobility,audit,preview}.ts`、`scripts/serve.mjs`、`package.json`、`.gitignore`、`tests/{browser,preview,data.test,navigation.test,search.test}.ts`、`tests/evidence/t06-t10/` |
| 文档 | 根目录、src、data、scripts、tests 的 README，`docs/acceptance-checklist.md`、`docs/release-report.md`、TASKS、PROGRESS、HANDOFF |

#### 实际命令和结果

| 命令 | 结果 |
|---|---|
| 在 `.cache/t06-baseline` 执行 `npm.cmd ci --no-fund --no-audit --registry=https://registry.npmjs.org`、`npm.cmd test`、`npm.cmd run build`、`npm.cmd run test:browser` | PASS。原依赖锁干净安装 43 包，原始 T05 回归通过，无新增依赖 |
| `npm.cmd run data:review`、`npm.cmd run mobility` | PASS。OSM 2026-12-26T19:18:17Z，51 ways、186 nodes、2 footways。详见 [数据说明](data/README.md) |
| `npm.cmd run generate`、`Get-FileHash`、`Compare-Object` | PASS。重建前后 GeoJSON、mobility、GLB、schematic 四个文件一致。T01 建筑 CSV、报告及 T04 GLB 指纹未变 |
| `npm.cmd run typecheck`、`npm.cmd test`、`npm.cmd run build` | PASS。最终 17/17，含数据异常、搜索、路径、障碍、不可达、Khronos 和逐顶点验证 |
| `npm.cmd run test:browser`、`npm.cmd run test:browser -- --edge` | PASS。Windows 11 的 Chrome 159.0.8154.113、Edge 159.0.4402.78，SwiftShader。桌面 1440×900，模拟触屏 320×680、390×844、820×1180、844×390。两浏览器静止 500 ms 新增绘制 0 次，同一缩放中档 149 次、低档 85 次。原核心回归、503、无 WebGL、查找、路线与漫游通过 |
| `npm.cmd run audit:local`、`npm.cmd run package:preview`、`npm.cmd run test:preview` | PASS。白名单 8 个构建文件，未发现额外图商资源或常见秘密特征。GLB 无纹理或外部 buffer。ZIP 407603 字节，实际解压，本机回环服务 gzip GLB 为 77000 字节，解压字节与原文件一致，Chrome 路线正常。开发页 5173 返回 200 并显示 146 米和约 2 分 2 秒 |

**NOT RUN**　真机 iPad、iPhone、Android，真实多指手势、Safari、Firefox、硬件 GPU、长时稳定性、实地路线与许可现场确认、Git 历史、外部发布。路径名和公开产物的预检范围见审查记录，不能替代全面保密审计。下一负责人为 Antigravity，资料和视觉交接见 HANDOFF。

### 2026-12-27 / Antigravity / T08–T10 视觉复核与 T07/T11 状态核查
- 状态：BLOCKED（T07 缺合法实拍建筑照片；T11 依赖 T07，但当前 L1 场景下 T08–T10 视觉审查、5 项实测视觉修复与双浏览器回归均已完成并形成 `docs/visual-qa.md`）
- 完成工作：
  1. 全面复核 Codex T06/T08/T09/T10 代码与 `tests/evidence/t06-t10/` 及全视口回归截图，核对 64 栋石湖校区轮廓、局部步行路线、第一人称漫游、画质降级与常驻 OSM 署名，确认 `assets/` 仍为 0 张合法实拍建筑照片，严格保留 L1 基础体块不编造立面。
  2. 修复目视检查发现的 5 项真实视觉与交互问题：① 底部视图切换栏切入 `步行路线` 时的双高亮与暗底深灰字低对比度缺陷（`src/style.css`、`src/explore.css`）；② 390×844 与 320×680 竖屏底部面板打开时背后指北针/工具圆钮半露遮挡（`src/App.tsx`、`src/explore.css`）；③ 320 px 详情顶栏折行与 844×390 横屏路线卡底部说明裁切；④ 第一人称漫游增加漫游专属雾化地平裙边、优化阴影偏移与墙角轮廓辨识度（`src/scene/viewer.ts`）；⑤ 步行路线叠加白色制图外描边增强道路对比度（`src/scene/route.ts`）。
  3. 输出完整多端视觉质量报告 [docs/visual-qa.md](docs/visual-qa.md)，并按规范更新 `TASKS.md`、`PROGRESS.md`、`HANDOFF.md`。
- 变更文件：
  - `src/App.tsx`、`src/style.css`、`src/explore.css`
  - `src/scene/viewer.ts`、`src/scene/route.ts`
  - `docs/visual-qa.md`（新增）
  - `TASKS.md`、`PROGRESS.md`、`HANDOFF.md`
- 数据来源与真实性影响：
  - 经 `Get-FileHash` 核验，`data/sources.csv`、`data/buildings.csv`、`data/derived/shihu.geojson`、`data/derived/mobility.json`、`models/generated/shihu.glb`（`F6CB0394273CFC0BA3552D4EA3AC8999F513AF88FCC10AC8A4BEAFA7F423BD4B`）、`models/generated/schematic.json` 及 `src/data/*`、`src/navigation/*`、`tests/evidence/*` 均未改动；未编造任何坐标、高度、楼名或立面细节。
- 实际执行的验证命令：
  - `npm.cmd run build`（含 `tsc --noEmit` + `vite build`）
  - `npm.cmd test`
  - `npm.cmd run audit:local`
  - `npm.cmd run test:browser`（Chrome 159.0.8154.113）
  - `npm.cmd run test:browser -- --edge`（Edge 159.0.4402.78）
  - `Get-FileHash data\sources.csv, data\buildings.csv, data\derived\shihu.geojson, data\derived\mobility.json, models\generated\shihu.glb, models\generated\schematic.json`
- 验证结果：
  - `npm.cmd run build`：PASS（395 ms，0 错误）
  - `npm.cmd test`：PASS（17/17）
  - `npm.cmd run audit:local`：PASS（94 个项目文件按名检查、8 个白名单构建文件、1 个无纹理 GLB、0 风险特征）
  - `npm.cmd run test:browser`（Chrome 159）与 `--edge`（Edge 159）：PASS（桌面 1440×900，触屏模拟 820×1180 / 390×844 / 320×680 / 844×390，空闲 500 ms 0 次绘制，缩放中档 149 / 低档 85，0 报错，0 外部请求）
  - 修复后 9 张关键回归截图目视复验：PASS
  - 实体 iPad/iPhone/Android、Safari/Firefox、真实多指手势与硬件 GPU 帧率测试：NOT RUN
  - `artifacts/shihu-preview.zip` 重新打包：NOT RUN（留待 Codex 在 T12/T13 统一重建）
- 已知问题与阻塞项：
  - T07 因缺少合法实拍照片（`assets/` 为 0 张）与实测高度/楼层（0 栋）仍为 BLOCKED；T11 因依赖 T07 仍标 BLOCKED（L1 基线视觉与移动端优化已完成）。
  - T09 步行路线仍仅覆盖西区两段独立 OSM 步道，缺跨桥步行资格与楼门/校门连接资料。
- 下一任务与建议负责人：需用户确认是否补充实拍照片解锁 T07，或确认按当前 L1 真实轮廓基线豁免 L2/L3 外立面并由 Codex 推进 T12 联合回归与 T13 预览/发布包重建。

### 2026-12-27 / Antigravity / T11（按用户确认方案 B · L1 基线收口）
- 状态：DONE（L1 基线范围；T07 保持 BLOCKED，经用户确认方案 B 豁免本阶段 L2/L3 实景立面，保留全部未知标记与补拍清单）
- 完成工作：
  1. 根据用户明确确认的“方案 B（按当前 L1 真实轮廓基线收口交付，暂不补充立面照片）”，保持 `T07 = BLOCKED`（绝不伪造完成），将已完成光照/材质/三档画质/移动端优化及 Chrome + Edge 双浏览器 5 视口视觉验收（含 5 项视觉缺陷修复）的 `T11` 标记为 `DONE`（L1 基线范围）。
  2. 同步更新 `TASKS.md`（解锁 `T12`、`T13` 为 `TODO`）、`docs/visual-qa.md`、`docs/acceptance-checklist.md` 与 `HANDOFF.md`，正式交接给 Codex 执行 T12 联合回归与 T13 本地交付包重建。
- 变更文件：
  - `TASKS.md`、`PROGRESS.md`、`HANDOFF.md`、`docs/visual-qa.md`、`docs/acceptance-checklist.md`
- 数据来源与真实性影响：无数据或代码改动；所有未知高度/层数/立面及局部步行路网限制继续如实披露。
- 实际执行的验证命令：沿用上一条记录刚通过的完整验证结果（未再修改任何 `src/`、`data/` 或 `models/` 代码）。
- 验证结果：PASS（沿用上一轮 `build`、`test` 17/17、`audit:local`、Chrome 159 & Edge 159 `test:browser` 全通过；真机/Safari/Firefox 与 T13 重新打包仍标记 NOT RUN）。
- 已知问题：同上一条记录（T07 缺照片保持 BLOCKED；T09 仅覆西区两段 OSM 步道；实体真机与 Safari/Firefox 为 NOT RUN）。
- 下一任务与建议负责人：T12（联合回归、性能及数据质量检查）与 T13（文档完善及本地发布包重建），建议负责人：Codex。

### 2026-12-27 / Codex / T12 联合验收与 T13 本地交付

**T12 DONE（L1 本地范围） · T13 DONE（本地包）**　使用 Antigravity 已交付的方案 B 范围和 T11 视觉证据。[共同清单](docs/acceptance-checklist.md) 24 项 PASS、1 项 FAIL、5 项 NOT RUN。[交付报告](docs/release-report.md) 记录实测数据与缺口。T07 仍为 BLOCKED。T14 未执行。

- 接手前阅读共用文档，项目根目录 `git status --short --branch` 报未初始化。先登记交接，再在独立副本复现。原 CSV、OSM、派生文件、GLB、锁文件、T05/T11 和 T06–T10 截图保留。对比 Antigravity 的 6 份指纹全部一致。原包另存本机缓存。
- 初检发现 667×375 搜索后楼体被遮、320×568 路线终点被盖。修正相机避让和短屏排版，收紧署名背景、隐藏面板后方的焦点。新增断言先检出 8 px 与 3 px 溢出，继续调整并复测。定位断言待下一帧标签投影完成后再取样。新增 30 秒模型请求超时、GLB 头部检查及重试反馈。[修复前后截图](docs/visual-qa.md) 已保存。
- 改动范围为 `src/{App.tsx,style.css,explore.css,data/load.ts,scene/viewer.ts}`、`.gitignore`、`scripts/{audit,preview}.ts`、`tests/{browser,browserChecks,preview,model.test,navigation.test}.ts`、`tests/evidence/t12/`、根目录和 src、scripts、tests 的 README、三份验收文档及 TASKS、PROGRESS、HANDOFF。无新增依赖。建模数据和通行资格未改。

| 实际命令或方法 | 结果 |
|---|---|
| 独立目录 `.cache/t12-clean` 和 `.cache/t12-final` 执行 `npm.cmd ci` | PASS。各安装 43 包。Windows 11、Node 24.21.0、npm 11.19.0。原版 17 项测试及 Chrome 通过 |
| `npm.cmd run generate`、`Get-FileHash`、`Compare-Object` | PASS。四个派生文件 SHA-256 前后一致。64 栋、51 条道路、2 条步道，GLB 4293 三角面、389712 字节 |
| `npm.cmd run dev -- --host 127.0.0.1 --port 5178 --strictPort`、`npm.cmd run preview -- --host 127.0.0.1` | PASS。干净副本端口 5178 与 4173 的主页及模型均 HTTP 200，路线卡可用。原 5173 开发页同样通过。首次等待 URL 以 .glb 结尾的开发页探针超时，改查带查询参数的实际模型响应及 MIME 后通过 |
| `npm.cmd run typecheck`、`npm.cmd test`、`npm.cmd run build` | PASS。新增测试的 canvas 类型标注已修复。最终 20/20，0 跳过，8 个构建文件与干净副本逐一哈希相同 |
| `npm.cmd run test:browser`、`npm.cmd run test:browser -- --edge` | PASS。Chrome 159.0.8154.113、Edge 159.0.4402.78 及 SwiftShader。原 5 视口和 3 个新增小屏用例通过。静止 500 ms 0 次绘制，缩放中档 149、低档 85。六轮路线漫游切换后 WebGL 对象计数不增，回收后 JS 堆各增加约 0.35 MiB。加载、HTML 回退、503 和上下文丢失重试通过 |
| `npm.cmd run audit:local`、独立空目录 `git check-ignore --no-index` | PASS。114 个项目文件按名核查、8 个构建文件、1 个 GLB、四份数据文件及服务脚本。未发现未经授权的图商引用或常见密钥特征。19 个忽略和 6 个保留样例均符合预期。只在缓存中初始化空测试仓库，未操作项目 Git 历史 |
| Node fetch 读取 Overpass tags、公开资料 HEAD、`curl.exe -L --max-time 16` 网页重试 | PASS。68 个 OSM 引用全部返回，64 个名称字段无变化。FAIL。本机直连 10 个可选页面超时，详见报告。未更改任何快照，随包提供离线来源目录 |
| `npm.cmd run package:preview`、`npm.cmd run test:preview`、解压目录 `node serve.mjs`、`Get-FileHash artifacts/shihu-preview.zip` | PASS。16 个文件，411276 字节。仅回环访问，阻断外网仍可查楼、算路、漫游。默认 4174 首页和 GLB 均返回 200。gzip GLB 77000 字节，解压后逐字节一致。SHA-256 见报告 |

**NOT RUN**　实体 iPad、iPhone、Android、Safari、Firefox、真实多指、硬件 GPU、长时稳定性和续航、现场核测和全校步行、校方正式命名及 L2/L3、项目 Git 历史与外部部署。下一步 Antigravity 负责实机与资料，Codex 负责外链重测、路网扩充及变更后回归。

### 2026-12-27 / Antigravity / 桌面硬件 GPU 实测、T12 小屏证据复审与真机/资料补录套件
- 状态：IN_PROGRESS（桌面独立显卡 RTX 4070 硬件 WebGL 2 验收与 T12 证据复审已完成 PASS；实体移动真机、Safari/Firefox 及授权建筑照片仍待用户现场提供，已备齐执行手册与标准补录清单）
- 完成工作：
  1. 人工目视复审 Codex T12 新增证据截图（`tests/evidence/t12/{focus-667x375,route-320x568,route-568x320,no-path,loading,error}.png`），确认 667×375 搜索避让、320×568 与 568×320 路线端点及断路/加载/503 状态均符合视觉要求。
  2. 在本机 Windows 11 独立显卡（`NVIDIA GeForce RTX 4070 Laptop GPU`，ANGLE Direct3D11，非 SwiftShader）上对 Chrome 159 与 Edge 159 执行高画质 WebGL 2 硬件渲染与 1.8 s 连续第一人称漫游帧耗时实测，并目视检查硬件渲染截图（`.cache/gpu-qa/*.png`）。
  3. 复核本机浏览器/网络环境（未安装 Firefox，局域网地址已省略）与公开资料（`assets/` 仍为 0 张照片，公开网与 Wikimedia Commons 仍无可用 CC 许可建筑立面照片与逐栋实测高度表），编写 [docs/real-device-qa-sheet.md](docs/real-device-qa-sheet.md) 与 [docs/authorized-assets-intake.md](docs/authorized-assets-intake.md)，更新 `docs/visual-qa.md` 第 7 节、`docs/acceptance-checklist.md` 与 `HANDOFF.md`。
- 变更文件：
  - `docs/real-device-qa-sheet.md`（新增）
  - `docs/authorized-assets-intake.md`（新增）
  - `docs/visual-qa.md`、`docs/acceptance-checklist.md`、`PROGRESS.md`、`HANDOFF.md`
- 数据来源与真实性影响：未改动任何 `src/`、`data/`、`models/`、`assets/` 与 `artifacts/shihu-preview.zip`；实机与授权照片未获真实数据前绝不伪造。
- 实际执行的验证命令：
  - `node .cache/gpu-qa/run.ts`（ANGLE D3D11 硬件 WebGL 2 实测 Chrome 159 + Edge 159）
  - `npm.cmd run audit:local`
- 验证结果：
  - Chrome 159（RTX 4070 D3D11 硬件 GPU 高画质漫游）：PASS（282 帧，均 5.56 ms / P95 5.80 ms，约 180.0 FPS，0 报错）
  - Edge 159（RTX 4070 D3D11 硬件 GPU 高画质漫游）：PASS（283 帧，均 6.38 ms / P95 5.70 ms，约 156.7 FPS，0 报错）
  - 硬件渲染截图与 T12 小屏证据目视复审：PASS
  - 实体 iPad/iPhone/Android 真机、Safari、Firefox、物理多指手势与授权建筑照片补录：NOT RUN（等待用户实机操作与提供授权资料）
- 已知问题：180 Hz 硬件刷新下 `.marker` 选中瞬间背景过渡略慢于图标切白（轻微视觉细节，不阻塞）；T07 仍 BLOCKED，等待用户按清单提供自有授权照片与建筑核对信息。
- 下一任务与建议负责人：用户按 `docs/real-device-qa-sheet.md` 与 `docs/authorized-assets-intake.md` 反馈真机结果与授权照片/楼名层数表 → Antigravity 归档并重启 T07（或同步 Codex 更新数据与回归）。

### 2026-12-27 / Antigravity / 路线 1：环境、周边山水与三时段写实光影升级
- 状态：DONE（前端 3D 环境、周边真实 DEM 地形、物理水面反射、程序化 PBR 地表、多树种植被与三时段光影已完成并经双浏览器 + RTX 4070 硬件 GPU 验收；建筑继续严守 L1 真实轮廓基线，不编造立面）
- 完成工作：
  1. 采样真实 Copernicus WorldDEM-30（`N31E120`，SRC-005）`65×55` ENU 高程网格（覆盖 4800 m × 4000 m，上方山实测峰高 85.64 m）与真实 OSM `relation/5320064` 石湖水岸，落地 `src/scene/shihuDem.ts` 与 `src/scene/surroundings.ts`（含 1,650 组单 DrawCall 远景林团及 `周边山水（上方山与石湖）` 图层开关）。
  2. 新增 `src/scene/pbrTextures.ts` 与 `src/scene/atmosphere.ts`：运行时为无 UV 的 GLB 生成世界米制 UV 与 `512×512` 周期无缝 PBR 地表/道路/中性石材贴图、建筑底部 Contact AO（0–4.2 m，零假窗/假楼层）、`MeshPhysicalMaterial` 清漆各向异性 fBm 涟漪物理水面、`1024×512` 域畸变 fBm 自然云层天空穹顶与 `PMREMGenerator` IBL 环境反射，支持 **晴朗日间 / 黄金黄昏 / 清晨薄雾** 一键切换。
  3. 升级 `src/scene/landscape.ts`（阔叶/水杉针叶/垂柳三树种 + 湖岸芦苇与景石，仍隔离于可关闭的 `Schematic` 组）、`src/scene/route.ts`（`toneMapped: false` 保持 ACESFilmic 下路径像素恒定）、`src/scene/roam.ts`（远裁面扩至 3800 m）、`src/scene/viewer.ts`、`src/App.tsx`、`src/components/LayersAndQualityPanel.tsx`、`src/components/AboutPanel.tsx`（含 Copernicus WorldDEM-30 法定署名）、`src/style.css` 与 `src/explore.css`（同步修复 `.marker` 180 Hz 过渡色差与深绿背景下的标题/比例尺对比度）。
  4. 历经三轮 RTX 4070 实拍截图目视精修（消除水波规则网格、升级自然 fBm 云层、自然尺度林团与低角度阴影法线偏移调优），并更新 [docs/visual-qa.md](docs/visual-qa.md) 第 8 节。
- 变更文件：
  - 新增：`src/scene/shihuDem.ts`、`src/scene/surroundings.ts`、`src/scene/pbrTextures.ts`、`src/scene/atmosphere.ts`
  - 修改：`src/scene/landscape.ts`、`src/scene/route.ts`、`src/scene/roam.ts`、`src/scene/viewer.ts`、`src/App.tsx`、`src/components/LayersAndQualityPanel.tsx`、`src/components/AboutPanel.tsx`、`src/style.css`、`src/explore.css`、`docs/visual-qa.md`、`PROGRESS.md`、`HANDOFF.md`
- 数据来源与真实性影响：
  - `data/sources.csv`、`data/buildings.csv`、`data/derived/{shihu.geojson,mobility.json}`、`models/generated/{shihu.glb,schematic.json}` 经 `Get-FileHash` 逐字节核对均未改动；
  - 周边山体高程取自 Copernicus WorldDEM-30（SRC-005，已在代码头与 `AboutPanel` 完整署名），远景石湖取自 OSM `relation/5320064`（ODbL 1.0）；地表 PBR、林木与时段光影均标注为程序化示意效果，64 栋建筑仍如实保持 L1 占位状态。
- 实际执行的验证命令：
  - `npm.cmd run build`（`tsc --noEmit` + Vite 8）
  - `npm.cmd test`
  - `npm.cmd run audit:local`
  - `npm.cmd run test:browser`（Chrome 159.0.8154.113）与 `npm.cmd run test:browser -- --edge`（Edge 159.0.4402.78）
  - `node .cache/gpu-qa/route1_showcase.ts`（NVIDIA GeForce RTX 4070 Laptop GPU · ANGLE D3D11）
  - `Get-FileHash data/sources.csv, data/buildings.csv, data/derived/shihu.geojson, data/derived/mobility.json, models/generated/shihu.glb, models/generated/schematic.json`
- 验证结果：
  - `npm.cmd run build`：PASS（388 ms，0 错误，`index-*.js` gzip `143.39 kB`）
  - `npm.cmd test`：PASS（20/20）
  - `npm.cmd run audit:local`：PASS（120 项目文件、8 白名单构建产物、1 无纹理 GLB、0 风险特征）
  - `npm.cmd run test:browser`（Chrome 159）与 `--edge`（Edge 159）：PASS（全 8 视口通过；静止 500 ms 0 绘制；缩放中/低 `154 / 89`；6 轮路线/漫游后 WebGL 句柄 `Buffer:348, Texture:23, VertexArray:273, Framebuffer:46, Renderbuffer:0, Program:29` 零泄漏；0 报错）
  - RTX 4070 D3D11 硬件 GPU 高画质实测：PASS（Chrome 159 `173.7 FPS` / 均 `5.76 ms`；Edge 159 `173.6 FPS` / 均 `5.76 ms`；8 张多时段/漫游/手机截图目视通过）
  - 实体移动真机 / Safari / Firefox 与 `artifacts/shihu-preview.zip` 重新打包：NOT RUN
- 已知问题：L1 建筑本身仍为无立面体块（T07 因 `assets/` 0 张合法实拍照片保持 BLOCKED）；`artifacts/shihu-preview.zip` 仍为上一轮 T13 快照，如需随交付包分发本轮视觉升级须运行 `npm.cmd run package:preview` 与 `npm.cmd run test:preview`。
- 下一任务与建议负责人：用户按需在桌面浏览器预览体验三时段光影，或由 Codex 重建 `artifacts/shihu-preview.zip` 并跟进后续数据/路网扩充；T07 继续等待用户提供授权实拍照片与楼名/高度核对表。

## 2026-12-28 · Codex · T12 / T13 路线 1 联合复验与本地包重建

按 Antigravity [第 8 节交接](docs/visual-qa.md) 复核。根目录没有 Git 仓库。预先备份旧场景、脚本、文档、测试和 ZIP，未修改既有数据或模型。两张 CSV、两份派生文件、GLB 与 schematic.json 的 `Get-FileHash` 结果均与交接 SHA-256 一致。

**变更范围**

- `src/scene/{surroundings,pbrTextures,atmosphere,viewer,landscape}.ts` 与 `src/App.tsx`。处理原网格高出校界和湖岸的问题，裁切显示水面，按地形三角面布置远景林团，补入建筑节点平移，统一天空与光源方向。移除重复提交和冗余几何转换，复用天空画布与 PMREM，释放场景时解绑穹顶。
- `src/data/credits.ts`、`src/components/AboutPanel.tsx`、`scripts/{preview,audit}.ts`、`README.md`。校内外来源分离，离线目录保留 SRC-004 的简化水岸与 SRC-005 的高程样本和独立声明。
- `tests/{surroundings.test,verify-dem,verify-shoreline,browser,browserChecks,preview}.ts`、`tests/README.md`、[9 张截图和资源采样](tests/evidence/route1/)、[清单](docs/acceptance-checklist.md)、[报告](docs/release-report.md)、TASKS、PROGRESS 和 HANDOFF。保留既有截图和历史记录。

**复核和复现**　用 HTTP Range 读取 SRC-005 原始 COG 头和两个相关分块。首次大范围下载超时，分段续取并校验后，`node tests/verify-dem.ts` 复算 3575/3575 个分米值一致，近似投影最大平面差 0.534 m 以内。`node tests/verify-shoreline.ts` 对照 Overpass 石湖外环 423 个坐标，78 个保留顶点偏移均小于 0.644 m。此前超时的 10 页用 Node GET 重测均为 200，标题对应。隔离目录执行 `npm.cmd ci --offline --no-audit --no-fund` 安装 43 包，`npm.cmd run build` 8 文件与主目录逐一同哈希，`npm.cmd run generate` 4 文件与原件同哈希。Vite 开发 5173、预览 4173 主页和 GLB 均 200。

初次类型检查发现测试空纹理类型过窄，改为通用 Texture。补充天空方向回归后，从构建开始按序重跑。以下为最终构建 `index-FDsoldwH.js` 的验证结果。

| 按执行顺序 | 结果 | 证据 |
|---|---|---|
| `npm.cmd run build` | PASS | tsc --noEmit，Vite 8 产出 8 文件，共 1463790 字节 |
| `npm.cmd test` | PASS | 24/24，新增 DEM、实际网格射线与林团、光源方向、平移 UV 四项 |
| `npm.cmd run audit:local` | PASS | SRC-004/005、声明、白名单与文件名。首次 124 个项目文件，归档 10 份新证据后打包再审 134 个。GLB 无内嵌纹理或外部 buffer |
| `npm.cmd run test:browser` | PASS | Chrome 159.0.8154.113，8 视口。环境循环后堆 +0.345 MiB，路线漫游 +0.180 MiB |
| `npm.cmd run test:browser -- --edge` | PASS | Edge 159.0.4402.78，8 视口。环境循环后堆 +0.347 MiB，路线漫游 +0.206 MiB |
| `npm.cmd run package:preview` | PASS | 重新构建与审计。`artifacts/shihu-preview.zip` 443261 字节，SHA-256 `08D5F8FFD02B3C6F1AB574F35B27A2BC4092C8C30E401F332B0B9844A43632F6` |
| `npm.cmd run test:preview` | PASS | 新目录解压 16 文件，对照 64 栋与 6 来源，Chrome 阻断外部请求后通过署名、山水、三时段、搜索、路线与漫游。GLB gzip 77000 字节，原件一致。另解压实测默认端口 4174 成功 |

两端为无头 SwiftShader，空闲 500 ms 无新增绘制，缩放中/低档 154 / 89 次。各预热后 6 轮环境切换（18 次时段变化）与 6 轮路线漫游，六类 WebGL 句柄均回到基线 353 / 23 / 445 / 46 / 0 / 34。[采样记录](tests/evidence/route1/measurements.json) 显示 GC 后堆仍有增长。短测无法判断长期泄漏。

实体移动设备、Safari、Firefox、物理多指、长时资源、修正后硬件帧率、实地通行均 NOT RUN。T07 因缺授权照片保持 BLOCKED，T09 仅限两段。Antigravity 接真机与资料复核，Codex 接长时回归及新数据核验。未执行 T14、GitHub 推送或外部部署。

## 2026-12-28 · Codex · T14 公开仓库准备

**BLOCKED，尚未发布。** 用户指定公开且委托命名，拟用 `usts-shihu-3d-campus`。接手时项目根目录没有 Git 仓库。已用 `git init -b main` 建立本地仓库。GitHub 公共 API 根路径返回 HTTP 200。本机有 Git 凭据管理器账号记录，未安装 GitHub CLI。尚未确认目标账号或组织及推送分支，未验证创建权限。网站部署及项目自有代码许可待用户决定。未创建远端、推送或对外部署。

### 变更及检查范围

- 更新 `.gitignore` 和 `.gitattributes`，按已核对文件放行数据、模型、静态资源，隔离私人材料、原始影像、归档、依赖、日志和工具缓存。模型为程序生成的 389712 字节 GLB，无贴图或外部 buffer。既有数据、应用源码、依赖锁文件和离线包保持原样。
- 更新 README、[再分发说明](docs/redistribution.md)、交付报告、验收清单、视觉报告、真机表、TASKS、PROGRESS、HANDOFF。将本地 ZIP 链接改为文件名或打包步骤。四份文档中共五处本机局域网地址已隐去，历史测试结论保留。
- 对照 16 个直接依赖的本地包、69 条锁文件依赖记录和 5 个打包软件的许可声明。检查 14 条来源、OSM 署名和可机读数据、WorldDEM-30 改编声明及免责文字。未附校方原始图像、商业底图、DEM 瓦片、原始拍摄资料，未向校园原始资料授予许可。
- 按提交清单检查文本、GLB 元数据、文件大小、链接及 PNG 元数据。逐张查看 36 张应用截图缩略图。所有疑似手机号的 11 位数字均可回查 OSM 节点。未发现常见凭证、私人联系方式、本机用户路径或局域网地址。特征检查不能保证发现全部秘密，也不构成地图审核结论。

### 实际复验

Windows、Node 24.21.0、npm 11.19.0。原始日志保留在本机 `.cache/t14/`，不随源码提交。通过 `git checkout-index` 导出隔离目录进行安装、再生成、双浏览器和重打包测试。原项目的 T13 ZIP 未被替换。

| 命令或方法 | 结果 |
|---|---|
| `npm.cmd run build`、`npm.cmd test`、`npm.cmd run audit:local`、`npm.cmd run test:preview` | PASS。主目录类型检查通过，Vite 构建 444 ms，8 文件共 1463790 字节，逐一与 T13 同哈希。24/24，无失败或跳过，原 ZIP 解压回归通过 |
| `node tests/verify-dem.ts`、`node tests/verify-shoreline.ts` | PASS。以既有缓存复算 3575 个高程样本。联网返回 423 个水岸坐标，78 个保留顶点偏差均小于 0.644 m |
| `git check-ignore --no-index`、`git diff --cached --check`、本机 `node .cache/t14/scan.cjs` | PASS。按命令参数测试 33 项忽略和 13 项保留。扫描暂存树，128 个普通文件，最大 1614574 字节。历史记录中的 IP 已处理。未读取本机密钥文件 |
| `npm.cmd ci --offline --no-audit --no-fund`、`npm.cmd run generate`、`npm.cmd run build`、`npm.cmd test`、`npm.cmd run audit:local` | PASS。隔离安装 43 包，重建前后 9 份数据与模型、8 个构建文件均与原目录 SHA-256 一致，24 项单测全部通过 |
| `npm.cmd run test:browser`、`npm.cmd run test:browser -- --edge` | PASS。Chrome 159.0.8154.113、Edge 159.0.4402.78 各 8 视口，空闲 500 ms 零绘制，中低档缩放 154 / 89，短时 WebGL 回收与错误恢复通过 |
| `npm.cmd run package:preview`、`npm.cmd run test:preview` | PASS。隔离目录重建 ZIP 后核验 16 项内容，阻断外部请求，Chrome 离线回归通过。主目录 ZIP 的 SHA-256 仍为 `08D5F8FFD02B3C6F1AB574F35B27A2BC4092C8C30E401F332B0B9844A43632F6` |
| 本机 `node .cache/t14/subpath.mjs` | PASS。仅开放回环地址的 `/usts-shihu-3d-campus/`，根路径返回 404，子路径 8 文件 HTTP 200，Chrome 载入原件 GLB、选中图书馆。未进行线上验证 |

**NOT RUN**　GitHub 写入与远端验证、网站部署与在线访问、实体移动设备、物理多指、Safari、Firefox、修正后硬件帧率、长时内存及续航、实地通行和无障碍。T07 仍缺授权照片及实测资料，T09 仅西区两段。Codex 待用户确认后核对连接与目标，正常推送并比较分支哈希与可见性，验证通过后才能登记发布。

## 2026-12-28 · Codex · T14 授权后接续

**IN_PROGRESS。** 用户确认账号 Hangchen2006、公开建仓、`main` 推送及 GitHub Pages 部署。自有代码按 `MIT OR Apache-2.0` 双许可，接收者可以任选。以本地复验版 `c4293da843bfe9874c46c4e4fc8e909cfed6ffdf` 为基础。该版通过 `git fsck --full --no-dangling` 和独立本地克隆测试，重建后工作区干净。

匿名 API 遇到限流，浏览器控制不可用，临时 GitHub CLI 没有登录会话。改用支持系统 Git 凭据管理器的 R `gh` 客户端，核实目标账号及写权限，确认不存在同名仓库后新建 [GitHub 公开仓库](https://github.com/Hangchen2006/usts-shihu-3d-campus)。建立 origin 后 `git ls-remote --refs origin` 为空，`git push --dry-run` 通过。客户端工具只在本地使用，不属于应用依赖。

新增 LICENSE.md、LICENSE-MIT、LICENSE-APACHE 和 scripts/notices.ts。更新 package.json、锁文件中的项目许可字段、scripts/audit.ts、scripts/preview.ts、src/components/AboutPanel.tsx、许可和运行说明、任务及交接文档。构建保留两份完整代码许可，数据说明面板可访问源码、衍生数据库和署名。未对地理数据、模型或原始资料另行授权。保留 T13 原 ZIP，新包在隔离目录验证。生产构建、24 项单测和本地预检通过，子路径下 8 文件与本地构建相同。网站分支只准备经审计的静态文件及空 `.nojekyll`。

## 2026-12-28 · Codex · T14 已发布并验证

**DONE。** 仅针对已验收的 L1 源码与静态站点。[公开仓库](https://github.com/Hangchen2006/usts-shihu-3d-campus) 默认分支为 `main`。自有代码可选 [MIT 或 Apache-2.0](LICENSE.md)，地理数据、模型和校园原始资料未纳入代码授权。收尾只更新 README、TASKS、PROGRESS、HANDOFF 四份文档，不改站点内容。

| 检查 | 实际结果 |
|---|---|
| 源码和提交审查 | `git diff --cached --check`、本地暂存树扫描通过。132 个普通文件，36 张已复核应用截图、1 个无外部资源的 GLB，无额外原始影像、未授权素材或工作缓存。修改双许可与说明面板后，`npm.cmd run build` 通过，8 个文件合计 1476884 字节 |
| 隔离目录复现 | `git checkout-index` 导出，`npm.cmd ci --offline --no-audit --no-fund` 安装 43 个包，`npm.cmd run generate`、`npm.cmd run build`、`npm.cmd test`、`npm.cmd run audit:local` 全部通过。9 份数据与模型前后一致，8 份构建产物双目录同哈希。单测 24/24 |
| 双浏览器及本地包 | `npm.cmd run test:browser`、`npm.cmd run test:browser -- --edge` 各 8 视口通过，均为空闲 500 ms 零绘制，中低档缩放 154 / 89，六轮资源回收达标。`npm.cmd run package:preview`、`npm.cmd run test:preview` 在隔离目录通过，16 文件共打包 447375 字节，含新许可。T13 原包另存保留 |
| GitHub 源码 | `git push -u origin refs/heads/main:refs/heads/main` 成功。发布版本 [6ecc6a43ba891d26603e78e9184a9e19c279f9f9](https://github.com/Hangchen2006/usts-shihu-3d-campus/commit/6ecc6a43ba891d26603e78e9184a9e19c279f9f9)。`git ls-remote --symref` 匿名读取及 GitHub API 核对默认分支、公开可见性与提交通过 |
| GitHub Pages | `git push -u origin refs/heads/gh-pages:refs/heads/gh-pages` 成功。独立分支 [d424227446ef6dd78bce23f9c311437301e9c7d4](https://github.com/Hangchen2006/usts-shihu-3d-campus/commit/d424227446ef6dd78bce23f9c311437301e9c7d4)，只含 8 文件和空 `.nojekyll`。建站请求返回 409，查询发现站点已在构建。初次首页 404，随后 [Pages 部署](https://github.com/Hangchen2006/usts-shihu-3d-campus/actions/runs/52209972588) 成功，API 确认 `built` 且来源为该提交 |
| 线上实测 | 本地 Playwright 检查 [Pages 项目路径](https://hangchen2006.github.io/usts-shihu-3d-campus/)，基址 `./`。8 个文件 HTTP 200 且均与本地构建逐字节相同，GLB 返回 `model/gltf-binary`。Chrome 桌面选中图书馆并核对署名与数据入口。390×844 触屏模拟搜索 027、南段路线、跨段不可达、漫游前进及退出通过 |

证据保留在发布机 `.cache/t14/publish/` 和 `artifacts/t14/`，不上传本机日志。移动真机、物理多指、Safari、Firefox、修正后硬件帧率、长时运行、全校导航及实地通行均为 NOT RUN。T07 仍缺授权照片及现场核实。地图服务的适用审核要求须按实际用途另行核对，本次技术验证不代表校方背书或行政审批。
