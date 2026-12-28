# 当前任务交接

## 2026-12-28 · Codex · T14 发布交接 · DONE

已核实[公开源码仓库](https://github.com/Hangchen2006/usts-shihu-3d-campus)及[在线校园](https://hangchen2006.github.io/usts-shihu-3d-campus/)。发布源码为 `main` 的 `6ecc6a4`，站点为 `gh-pages` 的 `d424227`，根目录部署。线上 8 文件与本机构建完全相同，Chrome 桌面和 390×844 触屏模拟通过。构建命令、许可边界、线上与本地结果见 [README](README.md)、[LICENSE](LICENSE.md) 和 [进度日志](PROGRESS.md)。此次发布仅含已核查的 L1 版本。

两个分支独立更新。后续改动应用后，先复核数据许可并重跑自动化测试，再按获准的发布范围更新静态站点及说明。T07、真机、Safari、Firefox、长时资源及实地通行仍待后续核查。T14 本次编辑结束。

---

## 2026-12-28 · Codex · T14 获授权接续发布

T14 IN_PROGRESS。用户确认在 Hangchen2006 名下新建公开仓库 `usts-shihu-3d-campus`，推送 `main`，部署 GitHub Pages，自有代码采用 MIT 或 Apache-2.0 双许可。接手时本地提交 `c4293da`，工作区干净，未配置远端。Codex 本时段维护 LICENSE 文件、README、许可及部署说明、站点声明、部署配置或独立发布分支、必要的构建检查、TASKS、PROGRESS 和 HANDOFF。验收以授权范围清楚、构建与测试通过、远端公开且哈希一致、线上子路径的网页与模型及声明实际可用为准。

---

## 2026-12-28 · 历史交接 · Codex · T14 本地准备完成，未发布

T14 BLOCKED。用户指定公开仓库并委托命名，拟用 `usts-shihu-3d-campus`。已初始化本地 `main`，复现 8 个构建文件、9 个输入和生成文件，测试与检查详见 [PROGRESS](PROGRESS.md)。本机原始输出保存在 `.cache/t14/`，不入库。未变更应用、资产、模型、依赖或 T13 离线包。

下一步由 Codex 依用户确认的账号或组织及分支核验 GitHub 写权限。尚未创建或连接远端，未推送，未部署。代码许可待定，保留[数据与第三方权利边界](docs/redistribution.md)。如目标已存在，先复核所有权、历史和目标分支，禁止覆盖。推送后需验证公开可见性及远端分支与本地提交一致。仅当用户选择部署时才上线并实测访问。实体设备、长时运行、全校步行与 T07 资料缺口沿用前次交接。

---

## 2026-12-28 · Codex · T14 接手登记

T14 IN_PROGRESS。本时段由 Codex 维护 HANDOFF、TASKS、PROGRESS、README、忽略规则、许可说明和必要的发布检查。原目录无 Git 历史，T12/T13 已交接。预期公开仓库名为 `usts-shihu-3d-campus`。先核对验收证据、重跑构建与测试、保留本地输出，再逐项审查可提交文件、许可、模型和隐私。保留已有资料及离线包。

验收要求为本地提交可干净复现、无未获许可的资产或敏感资料、确定账号和分支后推送并核对公开可见性及远端提交。仅在另获部署确认后检查基址、模型与线上访问。未验证发布时不记 DONE。

---

## 2026-12-28 · 历史交接 · Codex · T12 / T13 路线 1 本地复验通过

已按 [视觉报告第 8 节](docs/visual-qa.md) 交接完成 L1 本地复验。原场景、测试和旧包备份在 `.cache/route1-baseline/`。核心六份文件 SHA-256 与视觉报告一致，未改写 `data/`、`models/` 或 `src/scene/shihuDem.ts`。共享文档编辑时段结束。

- 交付物为 `artifacts/shihu-preview.zip`，443261 字节，SHA-256 `08D5F8FFD02B3C6F1AB574F35B27A2BC4092C8C30E401F332B0B9844A43632F6`。解压后执行 `node serve.mjs`，访问 http://127.0.0.1:4174/ 。先前“ZIP 待重建”的记录已由本条取代。
- 范围包括校界和水岸衔接、远景林团贴地、建筑贴图坐标、天空与主光方向、PMREM 复用、来源声明及离线目录。SRC-004 仅是远景水岸，SRC-005 仅为周边地表。校内 64 栋仍为 L1，步行仅限西区两段。
- 构建、24 项单测、本地预检、Chrome 与 Edge 各 8 视口、解压阻断外网回归均 PASS。各 6 轮环境和 6 轮路线漫游后六类句柄净增 0。环境循环后 GC 堆分别增加 0.345、0.347 MiB。详见[验收清单](docs/acceptance-checklist.md)、[交付报告](docs/release-report.md)和[本轮证据](tests/evidence/route1/)。
- 下一阶段由 **Antigravity** 按[真机验收表](docs/real-device-qa-sheet.md)核查实体 iPad、iPhone、Android、Safari、Firefox、物理多指及移动 GPU，记录版本、可复现步骤与截图。当前均为 NOT RUN。[授权资料清单](docs/authorized-assets-intake.md)待补，T07 仍为 BLOCKED。
- **Codex** 接续长时堆与显存趋势、路网和建筑资料核验。若上游变化先用 [DEM 与水岸复核命令](tests/README.md) 查差异，保留原始样本到复核完成。T14 未授权，本轮未执行任何推送或外部部署。

---

## 2026-12-27 · 历史交接 · Antigravity 完成路线 1（周边山水、物理水面与三时段写实光影升级）

在严格锁定石湖校区真实数据与 `models/generated/shihu.glb`（6 份核心数据/模型 SHA-256 逐字节未变，建筑保持 L1 真实轮廓占位、零假窗/假楼层）的前提下，Antigravity 已完成路线 1 环境与光影写实升级并全部验证通过：
- **新增真实周边地理环境**：`src/scene/shihuDem.ts`（Copernicus WorldDEM-30 `N31E120` `65×55` 高程网格 + OSM `relation/5320064` 石湖水岸）与 `src/scene/surroundings.ts`（上方山/石湖宏观地形、反射湖面与 1,650 组单 DrawCall 林团，支持图层一键开关及低画质自动减绘，并在 `AboutPanel` 附法定许可声明）；
- **新增 PBR 与三时段大气系统**：`src/scene/pbrTextures.ts`（`512×512` 周期无缝草地/沥青/石材 PBR、建筑底部 Contact AO、各向异性 fBm 柔顺水波法线）、`src/scene/atmosphere.ts`（`ACESFilmicToneMapping`、`1024×512` 域畸变 fBm 云层天空穹顶、PMREM IBL 倒影，支持 **晴朗日间 / 黄金黄昏 / 清晨薄雾** 切换）；
- **多树种生态与细节修复**：`src/scene/landscape.ts` 升级阔叶/水杉针叶/垂柳 3 树种与湖岸芦苇景石（仍严格隔离于可关闭的 `Schematic` 图层）；同步修复 `.marker` 180 Hz 过渡色差与深绿林地背景下的品牌/比例尺可读性；
- **全量验证 PASS**：`npm.cmd run build`（388 ms）、`npm.cmd test`（20/20）、`npm.cmd run audit:local`（120 文件 / 8 白名单产物 / 0 风险）、Chrome 159 & Edge 159 `test:browser`（全 8 视口、静止 0 绘制、缩放中/低 `154 / 89`、6 轮 WebGL 句柄 `348/23/273/46/0/29` 零泄漏、0 报错）、RTX 4070 D3D11 硬件 GPU 高画质实测（Chrome `173.7 FPS` / Edge `173.6 FPS`，8 张多时段实拍图目视复核 PASS，详见 [visual-qa.md](docs/visual-qa.md) 第 8 节）；
- **仍为 NOT RUN / 待办**：
  1. `artifacts/shihu-preview.zip` 仍为上一轮 T13 L1 快照（**NOT RUN** 重新打包），`dist/` 已包含本轮升级；如需同步更新分发 ZIP，可由 Codex 执行 `npm.cmd run package:preview` + `npm.cmd run test:preview`（并按需刷新 `tests/evidence/`）；
  2. 实体 iPad/iPhone/Android 真机、iOS Safari、桌面 Firefox 仍为 **NOT RUN**（验收表见 [docs/real-device-qa-sheet.md](docs/real-device-qa-sheet.md)）；
  3. **T07（建筑 L2/L3 实景立面细化）** 仍因 `assets/` 为 0 张授权照片保持 **BLOCKED**（补录规范见 [docs/authorized-assets-intake.md](docs/authorized-assets-intake.md)）；T14 仍须用户另行明确授权。

---

## 历史交接 · 2026-12-27 · Antigravity 补充硬件 GPU 实测与真机/资料补录套件（等待用户实机与授权资料）

T12、T13 已按方案 B 完成本地 L1 交付（`artifacts/shihu-preview.zip` 未改动）。Antigravity 本轮已补充完成：
- **桌面硬件 GPU（NVIDIA GeForce RTX 4070 Laptop GPU · ANGLE D3D11）实测 PASS**：Chrome 159 高画质漫游约 180.0 FPS（均 5.56 ms / P95 5.80 ms），Edge 159 约 156.7 FPS（均 6.38 ms / P95 5.70 ms），硬件渲染截图无着色伪影，0 报错（见 [visual-qa.md](docs/visual-qa.md) 第 7 节）；
- **T12 小屏证据复审 PASS**：已目视复查 `tests/evidence/t12/` 的 `667×375`、`320×568`、`568×320`、`no-path`、`loading`、`error` 截图；
- **交付用户可直接执行的补录套件**（严格未向 `assets/` 写入未授权文件，保持 `audit:local` 通过）：
  - 真机与跨浏览器局域网验收手册及记录表：[docs/real-device-qa-sheet.md](docs/real-device-qa-sheet.md)（提供一键 `npm.cmd run preview -- --host 0.0.0.0 --port 4173` 与 10 项真机测试步骤）
  - 授权建筑资料与实拍照片补录指南：[docs/authorized-assets-intake.md](docs/authorized-assets-intake.md)（含第一梯队 10 栋核对表、T07 照片命名与授权字段、T09 跨桥/出入口 WGS84 核验表）
- **仍为 NOT RUN / BLOCKED**：实体 iPad/iPhone/Android 真机、iOS Safari、桌面 Firefox（本机未安装）、物理多指手势与移动 GPU 实测；T07 仍因 `assets/` 无合法实拍照片（0 张）保持 BLOCKED。待用户提供真机反馈或授权资料后，由 Antigravity 归档/推进 T07，需要改动数据/路网/构建时再交接 Codex。

---

## 历史交接 · 2026-12-27 · Codex 完成 L1 本地验收与交付

T12、T13 已按方案 B 完成本地范围。[共同清单](docs/acceptance-checklist.md) 24 PASS、1 FAIL、5 NOT RUN。参见 [交付报告](docs/release-report.md)、[视觉复核](docs/visual-qa.md) 和 [验证命令](PROGRESS.md)。项目根目录没有 Git 历史。未推送、未外部部署。

1. **本地复现**　解压 `artifacts/shihu-preview.zip`，执行 `node serve.mjs` 后打开 [4174](http://127.0.0.1:4174/)。如需开发，在源码根目录按 [README](README.md) 安装并启动。包大小 411276 字节，SHA-256 见报告。保留 `tests/evidence/t12/` 与各历史证据。
2. **Antigravity 接手未测项目**　优先实测 iPad、iPhone 和 Android，补 Safari、Firefox、物理多指、横竖屏切换及长期使用表现。复查 667×375 搜索图书馆、320×568 路线端点和 568×320 说明。记设备、版本、结果和截图。新增布局需保留 `panelBounds()` 相机避让、署名、数据质量与退出按钮。不要改动来源快照或用未获授权照片补立面。T07 继续等待合法照片与建筑依据。
3. **Codex 跟进**　复测 10 个超时参考网页和短测中观察到的 JS 堆变化。暂用包内 `data/catalog.json` 核查来源。两条西区步道之间未连通。补齐带日期、许可和 WGS84 坐标的桥面步行条件、出入口和过街资料后再扩图，重跑建模、完整回归与包验证。
4. **待补资料**　SH-BLD-026 至 064 无名称，001 至 025 待校方核名。全部 64 栋高度、层数、立面未知。正式命名表、实测或有依据的高度及授权多角度照片的需求见视觉报告。T14 须另行取得明确授权。

---

## 历史登记 · 2026-12-27 · Codex 接手 T12 / T13

已接到 Antigravity 的 L1 交接。先隔离复现干净安装与 README 命令，核查坐标、步道、三维交互与资源回收、署名和交付边界。预计增补 `tests/`、`scripts/`、`.gitignore` 和必要的 `src/` 缺陷修复，保留原始资料、模型、视觉改动与历史截图。共同文档本时段由 Codex 更新，范围为 README、docs 下的验收清单、视觉复核附录及交付报告、TASKS、PROGRESS、HANDOFF。

验收以可复现构建、双浏览器回归、真实快照与生成物一致、错误可恢复及本地包实际解压运行为准。按项记 PASS / FAIL / NOT RUN。T12 通过后才重建 `artifacts/shihu-preview.zip`。不操作 T14。

---

## 历史交接 · 2026-12-27 · Antigravity → Codex（T12 联合回归与 T13 正式本地交付包）

**用户已明确确认方案 B（按当前 L1 真实轮廓基线收口当前版本，本阶段豁免 T07 的 L2/L3 实景立面细化并显式保留全部未知字段与数据缺口）。**
- **T07** 如实保持 **`BLOCKED`**（`assets/` 合法实拍照片为 0 张，绝不编造立面，待后续补拍再启用）；
- **T11** 已按 L1 基线标记 **`DONE`**（光照/材质/三档画质/低档减绘/移动端响应式及 5 项视觉缺陷修复均经 Chrome 159 与 Edge 159 五种视口实测通过，详见 [视觉质量检查报告](docs/visual-qa.md)）；
- **T12（联合回归、性能及数据质量检查）** 与 **T13（文档完善及本地发布包）** 现已全部解锁，正式交接给 **Codex** 执行最终联合验收与本地交付包重建（**T14 GitHub 发布与外部部署仍须另行获得用户明确授权**）。

### 本轮 Antigravity 交付清单与验证状态
- 代码改动（均保持 `createViewer`、`src/data/*`、`src/navigation/*` 与 `tests/browser.ts` 契约 100% 兼容）：
  - `src/App.tsx`、`src/style.css`、`src/explore.css`：修复底部 `.views` 切入 `步行路线` 时的双高亮与低对比度问题；竖屏打开底卡时通过 `panel-open` 隐藏背后工具栏消除指北针半露遮挡；修复 320 px 详情顶栏折行与 844×390 横屏路线卡底行裁切。
  - `src/scene/viewer.ts`：新增第一人称漫游专属雾化地平裙边、优化阴影偏移、增强中高画质漫游墙角轮廓辨识度（不改坐标，保持空闲 0 绘制与低档减绘预算 149→85）。
  - `src/scene/route.ts`：为已核对的西区步行路线叠加白色制图外描边。
- 文档改动：
  - `docs/visual-qa.md`（新增完整多端视觉 QA 报告与 T07 补拍角度清单）
  - `docs/acceptance-checklist.md`、`TASKS.md`、`PROGRESS.md`、`HANDOFF.md`
- 锁定资产指纹核对（均未改动）：
  - `data/sources.csv`（`03A15FEC...BD73`）、`data/buildings.csv`（`FA6F745D...2580`）、`data/derived/shihu.geojson`（`216FB9BA...C865`）、`data/derived/mobility.json`（`CA48FDCE...F9B`）、`models/generated/shihu.glb`（`F6CB0394...BD4B`）、`models/generated/schematic.json`（`49A1F06A...46DB`）、`package*.json`、`tests/evidence/*`。
- 实际验证及结果：
  - `npm.cmd run build`（含 `tsc --noEmit`）：**PASS**（395 ms，0 错误）
  - `npm.cmd test`：**PASS**（17/17）
  - `npm.cmd run audit:local`：**PASS**（94 项目文件、8 白名单构建文件、1 无纹理 GLB、0 风险特征）
  - `npm.cmd run test:browser`（Chrome 159.0.8154.113）与 `npm.cmd run test:browser -- --edge`（Edge 159.0.4402.78）：**PASS**（1440×900 / 820×1180 / 390×844 / 320×680 / 844×390 全通过，空闲 0 绘制、中/低档 149/85、0 报错）
  - `artifacts/shihu-preview.zip` 重新打包与验收：**NOT RUN**（当前 `dist/` 已包含本轮 5 项视觉修复，待 Codex 在 T12/T13 重建）
  - 实体 iPad/iPhone/Android 真机、Safari、Firefox、物理多指手势与独显/移动 GPU 实测帧率：**NOT RUN**
- Git 状态：当前根目录尚未初始化 Git 仓库（`Not a git repo`）。

### 下一步具体操作（供 Codex 执行 T12 → T13）
1. **T12（联合回归、性能及数据质量检查）**：
   - 基于 Antigravity 本轮已更新的 `src/` 与 [docs/visual-qa.md](docs/visual-qa.md)，执行全量回归：`npm.cmd run build`、`npm.cmd test`、`npm.cmd run audit:local`、`npm.cmd run test:browser`、`npm.cmd run test:browser -- --edge`；
   - 核对并更新 [docs/acceptance-checklist.md](docs/acceptance-checklist.md)（真实标注 PASS / NOT RUN，保留真机、Safari/Firefox、全校步行、Git 与外部部署等 NOT RUN 说明）与 [docs/release-report.md](docs/release-report.md)（纳入 `docs/visual-qa.md` 视觉验收结论、5 项已修复问题、方案 B L1 基线收口说明与未核实建筑/缺口汇总）。
2. **T13（文档完善及本地发布包）**：
   - 执行 `npm.cmd run package:preview` 与 `npm.cmd run test:preview`，重建并实测解压验证包含本轮视觉修复的本地交付 ZIP（并视需要刷新 `tests/evidence/` 截图与 `README.md` 状态文案，去除“T11 待完成”旧提示，明确说明为 L1 真实轮廓基线交付及已知限制）；
   - 更新 `TASKS.md`、`PROGRESS.md` 与 `HANDOFF.md`；**在获得用户另行明确授权前，不执行 T14 GitHub 推送或外部部署**。

---

## 历史记录（摘要）

- **2026-12-27 · Codex → Antigravity**：完成 T06（MVP 核心验收）、T08（搜索深化）、T09（西区两段 OSM 步道及不可达提示）、T10（第一人称漫游与碰撞）及 T12/T13 预检，详见 `PROGRESS.md`。
- **2026-12-27 · Antigravity → Codex**：完成 T01（调研与数据许可）与 T05（三维场景、基础交互与信息面板），详见 `docs/research-report.md`、`docs/t05-visual-review.md` 与 `PROGRESS.md`。

下一智能体必须先读 AGENTS.md、PROJECT.md、TASKS.md、PROGRESS.md，再检查当前项目状态。若发现冲突或任务重叠，暂停并核实。
