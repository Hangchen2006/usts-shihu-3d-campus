# 苏州科技大学石湖校区 3D 数字校园 — 视觉质量检查报告（Visual QA）

- **检查日期**：2026-12-27
- **负责智能体**：Antigravity
- **检查对象**：Codex 完成 T06 / T08（搜索深化）/ T09（西区两段 OSM 步道）/ T10（第一人称漫游）及本轮视觉修复后的完整三维场景与多端界面
- **数据与模型指纹核对（严格未改动）**：
  - `data/sources.csv` SHA-256：`03A15FEC90F5903CD4E781C38EC952EE313183E70EFC15AF46E4A0849128BD73`（含 SRC-001–SRC-014）
  - `data/buildings.csv` SHA-256：`FA6F745DA16E15550C3AD54B662B5B984E65B1176D5F94858BBD5959714E2580`
  - `data/derived/shihu.geojson` SHA-256：`216FB9BA13051D65A06C6EB40C6134FA0F0F10C8CDFDD0066B19DDCFC607C865`
  - `data/derived/mobility.json` SHA-256：`CA48FDCE9AA671A4A5D047CC4D4A59E8E6A9A43A40C47BE7F8F599D18AC70F9B`
  - `models/generated/shihu.glb` SHA-256：`F6CB0394273CFC0BA3552D4EA3AC8999F513AF88FCC10AC8A4BEAFA7F423BD4B`（4,293 三角面）
  - `models/generated/schematic.json` SHA-256：`49A1F06A5EB74BAFBF86ED2F7CA66F45379B7FC7E9F4E05F4B2E176E978B46DB`

---

## 1. 测试设备、浏览器与视口覆盖矩阵

### 1.1 实际执行并通过（PASS）
环境：Windows 11、Node 24.21.0、npm 11.19.0；无头软件 WebGL（SwiftShader），通过 `npm.cmd run test:browser`（Chrome）与 `npm.cmd run test:browser -- --edge`（Edge）实测并逐张目视审查 `.cache/regression/*.png` 与 `.cache/edge/*.png`。

| 浏览器 / 引擎 | 视口与输入模式 | 覆盖场景 | 结果 | 性能 / 报错观察 |
|---|---|---|---|---|
| Google Chrome `159.0.8154.113` | 桌面 `1440×900`（键鼠） | 全景、建筑选楼、图书馆附近漫游、搜索（含全角/编号/上下键/回车/关闭图层恢复/跨校区空结果）、步行路线（南段 146 m / 北段 47 m / 跨桥不可达 / 无楼门不可达 / 起终点互换）、第一人称漫游（WASD/拖拽转向/Esc 退出）、位置质量着色、三档画质、俯视正北与 100 m 网格、屋顶射线拾取 | **PASS** | 空闲 500 ms 新增绘制 **0 次**；缩放绘制数：中档 **149** / 低档 **85**；0 `console.error`、0 `pageerror`、0 非本地请求 |
| Google Chrome `159.0.8154.113` | 模拟触屏 `820×1180`（平板竖屏） | 全景、点选图书馆、数据说明、步行路线、第一人称漫游（触屏方向键 + 退出） | **PASS** | 零横向溢出、零标签裁切、卡片高度 < 60% 视口、路线栏与按钮无重叠 |
| Google Chrome `159.0.8154.113` | 模拟触屏 `390×844`（手机竖屏） | 全景、点选图书馆、数据说明、步行路线、第一人称漫游 | **PASS** | 底卡弹出时自动隐去背后工具栏，零半裁切遮挡；顶栏图标无重叠 |
| Google Chrome `159.0.8154.113` | 模拟触屏 `320×680`（超窄手机） | 全景、点选图书馆、数据说明、步行路线、第一人称漫游 | **PASS** | 零横向溢出、顶栏与详情首行无错位折行、无指北针半露遮挡 |
| Google Chrome `159.0.8154.113` | 模拟触屏 `844×390`（手机横屏） | 全景、点选图书馆、数据说明、步行路线、第一人称漫游 | **PASS** | 侧栏路线说明完整无截断、视图切换栏高对比度清晰可辨 |
| Microsoft Edge `159.0.4402.78` | 同上全部 5 种视口 + 异常流 | 与 Chrome 全流程回归一致（含 503 重试、`?empty=1`、无 WebGL 2 降级提示） | **PASS** | 空闲 0 次绘制、中/低档 149/85、0 报错 |

### 1.2 未执行项（NOT RUN — 严禁将模拟视为真机）
- **NOT RUN**：实体 iPad / iPhone（iOS Safari）与实体 Android 手机浏览器验证；
- **NOT RUN**：Safari、Firefox 跨浏览器渲染与排版验证；
- **NOT RUN**：物理双指捏合缩放、双指平移触控手势与独立显卡 / 移动 GPU 实时帧率、发热及长时稳定性测试；
- **NOT RUN**：基于真实授权照片的重点建筑 L2/L3 外立面精细建模验收（受 T07 资料阻塞，详见第 4 节）。

---

## 2. 校园布局、真实性与功能视觉一致性核查

| 核查维度 | 核查结果 | 依据与说明 |
|---|---|---|
| 仅限石湖校区，无其他校区混入 | **PASS** | 场景严格对应 `osm:way/356387820` 内 64 栋轮廓；搜索“江枫校区”给出明确空结果提示，不猜测补全 |
| 空间关系、正北朝向与网格 | **PASS** | 俯视图正北向上，100 m 网格与标尺一致；图书馆（`SH-BLD-001`）临中心湖西侧、南体育场在西南、`SH-BLD-027` 回字形中庭镂空清晰 |
| 未知字段与示意层透明度 | **PASS** | 64 栋高度均标“未知 · 体块为示意”（不展示 15 m 为实高），39 栋未命名标“未命名建筑”；`位置质量` 模式可一键区分 24 核对 / 40 估算；左下角常驻“建筑高度、外观及景观均为示意”与 `© OpenStreetMap contributors (ODbL)` 署名 |
| 局部步行路线视觉与诚实提示 | **PASS** | 西区南段（约 146 m / 2 分 2 秒，OSM `1496902321`）与北段（约 47 m / 40 秒，OSM `1496902322`）蓝线白描边清晰；跨桥或选无入口建筑明确提示不可达且清除旧覆盖线 |
| 第一人称漫游体验与免责提示 | **PASS** | 全景及详情“附近漫游”均可平滑进入并按 Esc / 退出按钮恢复原鸟瞰视角；小地图正北向上并实时跟随；画面明确显示“自由漫游 · 非实地导航”，未将虚拟视点伪装成真实楼门 |
| 本地工程构建与合规预检 | **PASS** | `npm.cmd run build`（395 ms）、`npm.cmd test`（17/17）、`npm.cmd run audit:local`（8 个白名单构建文件、1 个无纹理 GLB、0 外部请求）全部通过 |

---

## 3. 本轮目视检查发现的视觉缺陷与已落地的修复

在复核 Codex 基线截图（`tests/evidence/t06-t10/` 与初跑 `.cache/regression/`）时，实际发现以下 **5 项真实视觉与交互缺陷** 并已当场修复、双浏览器复验通过：

1. **【严重 · 对比度缺陷】底部视图切换栏切入“步行路线”时出现双高亮及暗底深灰字（已修复）**
   - **现象**：初版 `route.png`、`route-820.png`、`route-844.png` 中，因 `.views button` 沿用了 150 ms 背景/文字过渡且 `explore.css` 使用 `background` 简写覆盖、触屏 `:hover` 未锁白字，导致点击 `步行路线` 后 `三维视图` 仍滞留青底，而 `步行路线` 出现深青底配深灰字的低对比度不可读状态。
   - **修复**：在 `src/style.css` 与 `src/explore.css` 中移除 `.views button` 切换过渡延迟，并显式锁定 `.views button[aria-pressed=true]` 与 `:hover` 均为白字青底。
   - **复验**：Chrome / Edge 的 `route.png`、`route-820.png`、`route-844.png` 均即时单选高亮、白字清晰。
2. **【中等 · 移动端遮挡】竖屏打开底部详情或路线卡时，指北针与工具圆钮半露在卡片右上角背后（已修复）**
   - **现象**：初版 `route-390.png`、`route-320.png`、`touch-320.png` 中，右侧 `.tools` 的指北针/帮助圆按钮被底部 `aside.card` 切掉一半露在边缘后方，视觉杂乱。
   - **修复**：在 `src/App.tsx` 为 `<main>` 维护 `panel-open` 状态类，在 `src/explore.css` 竖屏区间（`max-width: 760px` 且 `min-height: 521px`）卡片打开时隐藏背后 `.tools` 与 `.views`，关闭卡片后立即恢复。
   - **复验**：`route-390.png`、`route-320.png`、`touch-320.png` 均干净无露边按钮。
3. **【中等 · 超窄与横屏排版】320 px 详情顶栏折行与 844×390 横屏路线卡底行裁切（已修复）**
   - **现象**：`touch-320.png` 中 `SH-BLD-001` 与 `图书馆` 类别标签折成两行；`route-844.png` 底部免责说明行被面板下沿裁切。
   - **修复**：在 `src/style.css` 收紧 `.detail-head`、`.detail-tags`（单行不折行）与 `.focus-btn` 尺寸，并在 `src/explore.css` 矮横屏区间（`max-height: 520px`）优化 `aside.card` 内边距与结果区间距。
   - **复验**：`touch-320.png` 顶栏单行整齐，`route-844.png` 说明文字完整呈现无裁切。
4. **【优化 · 第一人称漫游空间可读性】低视角边缘悬空、墙面转角偏平与草地阴影摩尔纹（已修复）**
   - **现象**：初版 `roam.png`、`near-library.png`、`walk-820.png` 中，平视视角下远景校园边沿直接落空、15 m 墙体转角偏灰平，且低掠射角阴影在草地上出现细微斜纹。
   - **修复**：在 `src/scene/viewer.ts` 增加**仅漫游可见**的哑光雾化地平裙边（不影响鸟瞰/俯视浮岛展示，也不增加非漫游 draw calls）、微调阴影偏移（`bias: -0.00028`, `normalBias: 0.5`）与半球地光反差（`#b8ccd4`），并在中高画质漫游时轻微提高建筑轮廓边线不透明度（不编造任何立面细节，同时保持低档远景减绘预算不变）。
   - **复验**：`roam.png` 与 `near-library.png` 远景雾化过渡自然、墙体转角更立体，且空闲 0 绘制、中/低档缩放 149/85 指标无退化。
5. **【优化 · 步行路线制图清晰度】路线覆盖层增加白色底描边（已修复）**
   - **现象**：单色蓝线在浅色道路与蓝绿色水渠附近边缘对比度偏柔和。
   - **修复**：在 `src/scene/route.ts` 为精确 `route.path` 线段增加白色外描边底衬（不改变任何坐标、距离与起终点）。
   - **复验**：在 `1440×900`、`820×1180`、`390×844`、`320×680`、`844×390` 各缩放比例下路线清晰突出。

---

## 4. T07 / T11 阻塞说明、数据缺口与补拍清单

### 4.1 T07 阻塞记录与用户确认的方案 B（L1 基线收口决策）
- **T07（重点建筑真实外观优化 — 保持 `BLOCKED`）**：经复核，`assets/` 目录下仍仅有 `assets/README.md`，**合法授权的石湖校区建筑实拍照片为 0 张**；`data/buildings.csv` 中 64 栋建筑的实测层数与高度仍为 **0 栋**。严格遵循 `AGENTS.md` 与 `docs/data-and-modeling.md`，无照片支持时**绝不臆造窗户、屋顶构架或贴图**，保留 L1 真实轮廓基础体块与未知标记，因此 T07 如实保持 `BLOCKED`（待后续补充照片再重启）。
- **T11（光照与材质、画质和移动端优化 — 按方案 B 标记 `DONE`）**：用户已于 2026-12-27 明确确认**方案 B（本阶段暂不补充照片，按当前 L1 真实轮廓基线收口交付，豁免 T07 的 L2/L3 实景立面细化）**。在此范围内，T11 涉及的三点日间光照、材质层次、三档画质、低档减绘与静态阴影缓存、加载/错误降级反馈及桌面/平板/手机横竖屏响应式优化，均已在 Chrome 159 与 Edge 159 实测通过并完成本报告，满足 T11 L1 基线验收条件并解锁 Codex 的 T12 联合回归。

### 4.2 解锁 T07 所需的用户补充资料（建议优先顺序）
1. **重点建筑自有授权照片**（存入 `assets/` 并登记 `data/sources.csv` 许可，避开人脸、车牌及内部安防细节）：
   - **图书馆（`SH-BLD-001`）**：主入口正立面全景、临湖东/南侧立面、左右 45° 透视、入口雨棚尺度参照、屋顶远拍（5 张）；
   - **主要校门（1 号门北大门、2 号门西大门、科锐路校门）**：校外正立面含校名牌匾、校内回望、侧面 45°（每门 3 张）；
   - **教学楼群（教 2–教 8、C1–C6、电子与信息工程学院 `SH-BLD-003`）**：每组团 1–2 栋代表楼的正立面、侧立面、连廊与屋顶形式；
   - **大型待核实单体与中庭楼（`SH-BLD-026`、`SH-BLD-027`、`SH-BLD-028`、东区组团）**：外立面正/背/45°、中庭一角及楼宇铭牌照。
2. **楼名、层数与步行连线核对**：《宣通〔2025〕13 号》最新楼宇命名对照表、主要建筑地上层数表，以及西区两段 OSM 步道之间的跨桥步行资格与楼门/校门 WGS84 坐标。

---

## 5. 可复现验证命令

```powershell
npm.cmd run build
npm.cmd test
npm.cmd run audit:local
npm.cmd run test:browser
npm.cmd run test:browser -- --edge
```

截图输出目录：Chrome 位于 `.cache/regression/`，Edge 位于 `.cache/edge/`。注意本轮已更新 `src/` 并通过 `npm.cmd run build` 更新 `dist/`，但未改动 `artifacts/shihu-preview.zip`；下一轮由 Codex 在 T12 回归与 T13 打包时统一重建预览/发布包。

---

## 6. Codex 补充复核 · 2026-12-27 · T12 最终构建

上文为 Antigravity 交接时的记录。此次独立执行 Chrome、Edge 无头回归并浏览关键截图，保留原证据。最新截图目录为 `.cache/t12-chrome/` 与 `.cache/t12-edge/`，精选 18 张存入 [T12 证据目录](../tests/evidence/t12/)。[验收清单](acceptance-checklist.md) 与 [交付报告](release-report.md) 记录最终状态。

| 用例及复现 | 状态 | 最终证据 |
|---|---|---|
| 667×375 切回三维，查找“图书馆”，回车。早期手机版按底卡取景，楼体和标签落入右侧栏下方 | PASS | [原遮挡](../tests/evidence/t12/before-focus-667.png) → [修复后](../tests/evidence/t12/focus-667x375.png)。依据实际面板矩形定位，标签中心命中选中项。568×320 亦通过 |
| 320×568 打开默认步行路线。原南端被底卡遮住，末行被截断 | PASS | [原遮挡](../tests/evidence/t12/before-route-320.png) → [修复后](../tests/evidence/t12/route-320x568.png)。按可视区域取景，缩减小屏间距，红绿端点及蓝线均在卡外 |
| 横屏和竖屏检查线路、免责声明、单一高亮和署名 | PASS | [568×320](../tests/evidence/t12/route-568x320.png) · [844×390](../tests/evidence/t12/route-844.png) · [Edge 390×844](../tests/evidence/t12/edge-route-390.png)。默认路线卡内容无滚动溢出。隐藏工具栏同时移出键盘焦点，署名加浅色底 |
| 切换北段终点形成断路 | PASS | [无路径](../tests/evidence/t12/no-path.png)，旧路线、距离和来源链接清除 |
| 查看全景、正北与建筑资料 | PASS | [全景](../tests/evidence/t12/desktop.png) · [俯视](../tests/evidence/t12/plan.png) · [图书馆](../tests/evidence/t12/selected.png) · [中庭楼](../tests/evidence/t12/unnamed-027.png) · [平板](../tests/evidence/t12/touch-820.png) |
| 按编号查找、进入漫游、确认退出按钮和触屏替代控制 | PASS | [查找](../tests/evidence/t12/search.png) · [漫游](../tests/evidence/t12/roam.png) · [320 px 移动键](../tests/evidence/t12/walk-320.png) |
| 暂停 GLB 请求，再模拟 503、状态 200 的 HTML 回退和漫游中 WebGL 上下文丢失，逐次重试 | PASS | [加载中](../tests/evidence/t12/loading.png) · [错误提示](../tests/evidence/t12/error.png)。两浏览器均可重新显示图书馆 |
| 实体设备、真实多指、Safari、Firefox、独显与移动 GPU | NOT RUN | 仅在 Windows 软件渲染环境复核。无新增真机证据 |

复现用 `npm.cmd run build`、`npm.cmd run test:browser`、`npm.cmd run test:browser -- --edge`。新增三种窄屏只复核定位与路线，其他交互沿用上文五视口的覆盖范围。当前 L1 本地包已重建并解压验证。

---

## 7. Antigravity 补充复核 · 2026-12-27 · 桌面独立显卡（ANGLE D3D11）硬件实测与 T12 证据复审

在 Codex 完成 T12/T13 交付后，Antigravity 于本机 Windows 11 补充完成以下两项可本地执行的真实硬件验收与证据复审：

### 7.1 T12 新增小屏与异常证据人工目视复审
已逐张核查 `tests/evidence/t12/` 下 `focus-667x375.png`、`route-320x568.png`、`route-568x320.png`、`no-path.png`、`loading.png` 与 `error.png`：
- `667×375` 横屏搜索“图书馆”后，图书馆主体与标签完整避开右侧卡片，无遮挡（**PASS**）；
- `320×568` 与 `568×320` 步行路线均完整展示红绿起终点与白边蓝线，说明文案无裁切（**PASS**）；
- 断路提示、加载中与 HTTP 503 重试界面清晰可读（**PASS**）。

### 7.2 桌面独立显卡硬件 WebGL 2 实测（非 SwiftShader）
测试命令：`node .cache/gpu-qa/run.ts`（连接本地 `vite preview` 构建产物，使用 `--use-gl=angle --use-angle=d3d11`，未启用 SwiftShader，切至**高画质 2048 阴影 + 2.0× DPR** 后执行 1.8 秒连续第一人称漫游 `W + ArrowRight` 采样 `requestAnimationFrame` 帧间隔，并核查硬件渲染截图 `.cache/gpu-qa/*.png`）：

| 浏览器 | 实测 WebGL 2 硬件渲染器（`UNMASKED_RENDERER_WEBGL`） | 高画质漫游采样帧数 | 平均帧耗时 | P95 帧耗时 | 实测帧率 | 页面/控制台错误 |
|---|---|---:|---:|---:|---:|---:|
| Chrome `159.0.8154.113` | `ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 Laptop GPU Direct3D11 vs_5_0 ps_5_0, D3D11)` | 282 帧 | 5.56 ms | 5.80 ms | **180.0 FPS** | 0 |
| Edge `159.0.4402.78` | `ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 Laptop GPU Direct3D11 vs_5_0 ps_5_0, D3D11)` | 283 帧 | 6.38 ms | 5.70 ms | **156.7 FPS** | 0 |

- **硬件画面目视检查**：复查 `.cache/gpu-qa/gpu-desktop-high.png`、`gpu-roam-high.png`、`gpu-focus-667x375.png`、`gpu-route-320x568.png`，D3D11 硬件渲染下阴影、雾化地平裙边、实例化树木与路线白描边均无驱动异常或着色伪影（**PASS**）。
- **细微观察（不阻塞）**：在 180 Hz 高刷新率硬件屏幕上，选中 `.marker` 标签时图标颜色瞬切而背景色有 150 ms 过渡，导致极短瞬间（~10 ms）出现图标先变白的现象；后续如有界面迭代可将 `.marker` 背景过渡收短或同步。

### 7.3 仍需用户现场协助补充的外部条件
- **实体移动真机与 Firefox/Safari（仍为 `NOT RUN`）**：本机未安装 Firefox，亦无法代替物理触摸 iPad / iPhone（iOS Safari）/ Android 真机；已整理一键局域网真机测试手册与记录表 [docs/real-device-qa-sheet.md](real-device-qa-sheet.md)。
- **授权建筑资料与实拍照片（T07 仍为 `BLOCKED`）**：经再次核查 `assets/` 仍仅含 `README.md`、公开网络及 Wikimedia Commons 仍无可用 CC 许可石湖校区建筑外立面照片与逐栋实测高度表；已整理可直接填写的补充清单与命名授权规范 [docs/authorized-assets-intake.md](authorized-assets-intake.md)。

---

## 8. 路线 1：环境、周边山水与三时段写实光影升级验收（2026-12-27 · Antigravity）

在严格守住石湖校区真实 WGS84 坐标、64 栋真实建筑轮廓（`shihu.glb` 逐字节未改动）与 L1 数据诚实度（**零捏造门窗、层数与假立面**）的前提下，本轮完成了 Three.js 场景环境与光影写实升级，并完成三轮截图目视精修与双浏览器/硬件 GPU 全量验证。

### 8.1 核心视觉与环境升级内容
1. **真实周边山水环境（`src/scene/shihuDem.ts`、`src/scene/surroundings.ts`）**：
   - 通过 HTTP Range 采样真实 **Copernicus WorldDEM-30（GLO-30，`N31E120`，SRC-005）** `65×55` ENU 高程网格（覆盖校园周围 `4800 m × 4000 m`，实测校园原点 `3.21 m`、上方山峰顶 `85.64 m`、石湖水面 `0.50 m`），在校界外 115 m 平滑过渡，消除“浮空切片”感；
   - 引入真实 **OSM `relation/5320064`（石湖）** 简化水岸多边形作为远景反射湖面；
   - 在校界外与上方山麓分布 `1,650` 组平滑多球冠实例化林团（单次 `InstancedMesh` 绘制，低画质自动隐藏以保障移动端帧率），并在 `图层` 面板提供 `周边山水（上方山与石湖）` 开关；在 `AboutPanel` 补充 Copernicus WorldDEM-30 法定许可署名。
2. **三时段物理光影与天空倒影系统（`src/scene/atmosphere.ts`）**：
   - 切换至 `ACESFilmicToneMapping`，构建 `1024×512` 域畸变周期 fBm 云层天空穹顶与 `PMREMGenerator` IBL 环境光；
   - 在 `画质与光影` 面板新增 **晴朗日间 / 黄金黄昏 / 清晨薄雾** 三时段一键切换，联动太阳高度角、阴影方向、暖冷补光、大气远景雾与水面反射色温；同时为 `src/scene/route.ts` 补齐 `toneMapped: false` 保证步行路线色彩与自动校验不变。
3. **程序化 PBR 地表与物理水面材质（`src/scene/pbrTextures.ts`、`src/scene/viewer.ts`）**：
   - 运行时为无 UV 的 GLB 网格按世界米制生成精确 UV（草地/校园地坪/沥青路/路缘/跑道/球场/建筑三向映射），叠加 `512×512` 周期无缝 PBR 反照率与法线贴图；
   - 为 L1 建筑底部（`0–4.2 m`）烘焙柔和接地环境光遮蔽（Contact AO）与中性石材微肌理，**不绘制任何假窗户或楼层线**；
   - 将校内湖面、水渠与远景石湖升级为 `MeshPhysicalMaterial`（清漆层 `clearcoat: 1.0` + 各向异性 fBm 柔顺风纹法线 + PMREM 天空云影反射），单 Pass 同时兼容鸟瞰正交与漫游透视相机。
4. **多树种校园生态与水岸细化（`src/scene/landscape.ts`）**：
   - 保持严格隔离在可关闭的 `Schematic` 图层及原 `schematic.json` 树位坐标内，将树木细分为多叶冠阔叶乔木、水岸多层水杉针叶与垂柳 3 个树种（带垂直树冠 AO 与柔化接触阴影圆盘），并沿校内中心湖岸点缀实例化芦苇丛与护岸景石；同步修复了上一轮记录的 `.marker` 180 Hz 过渡色差小问题。

### 8.2 三轮目视复核与当场修复项
- **第一轮 → 第二轮**：修复 `plan`/`coordinates` 视图左上角品牌在深绿林地背景上的低对比度（统一为 `has-surroundings` 磨砂白底）与右下角比例尺可读性（白色描边且零水平 padding，保持 `getBoundingClientRect().width` 像素换算精确）；将周边远景林团由大尺度棱面块改写为自然尺度的平滑多球冠林群；升级天空至 `1024×512` 并收紧草地/道路 PBR 贴图平铺与阴影视锥（`±940 m`）。
- **第二轮 → 第三轮**：针对 RTX 4070 实拍漫游截图发现的正弦波叠加网格状水纹、圆形云朵感与低角度落日墙角轻微阴影条纹，将水面法线改写为纯各向异性域畸变 fBm 柔顺涟漪、天空云层升级为域畸变 fBm 自然云带、并将阴影法线偏移调优至 `normalBias = 0.78 / bias = -0.00035`。终版截图（`.cache/gpu-qa/route1/r1-{day-high,golden-high,morning-high,golden-roam-lib,golden-roam-pan,day-roam-lib,plan,mobile-golden}.png`）均目视复核 **PASS**。

### 8.3 终版实测验证汇总
| 检查项 | 命令 / 环境 | 结果 |
|---|---|---|
| 类型检查与生产构建 | `npm.cmd run build`（`tsc --noEmit` + Vite 8） | **PASS**（388 ms，0 报错，`index-*.js` gzip `143.39 kB`） |
| 单元测试（坐标/GLB/路网/搜索） | `npm.cmd test` | **PASS**（20/20） |
| 本地合规与白名单审计 | `npm.cmd run audit:local` | **PASS**（120 项目文件、8 白名单产物、1 无纹理 GLB、0 风险特征） |
| 锁定数据与 GLB 哈希核验 | `Get-FileHash`（6 个核心数据/模型文件） | **PASS**（`shihu.glb` 仍为 `F6CB0394...BD4B`，全部逐字节未变） |
| Chrome 159 全视口自动化回归 | `npm.cmd run test:browser`（8 视口 + 异常恢复） | **PASS**（静止 500 ms 0 绘制；缩放中/低 `154 / 89`；6 轮路线/漫游后 WebGL 句柄 `348/23/273/46/0/29` 完全一致；0 报错） |
| Edge 159 全视口自动化回归 | `npm.cmd run test:browser -- --edge`（8 视口 + 异常恢复） | **PASS**（静止 500 ms 0 绘制；缩放中/低 `154 / 89`；6 轮 WebGL 句柄 `348/23/273/46/0/29` 完全一致；0 报错） |
| RTX 4070 硬件 GPU 高画质实测 | `node .cache/gpu-qa/route1_showcase.ts`（ANGLE D3D11，高画质 2048 阴影 + 1650 林团） | **PASS**（Chrome 159：**173.7 FPS** / 均 `5.76 ms`；Edge 159：**173.6 FPS** / 均 `5.76 ms`；0 报错） |
| 实体移动真机 / Safari / Firefox | — | **NOT RUN**（沿用 `docs/real-device-qa-sheet.md` 待用户实机补充） |
| 本地交付包重建（`artifacts/shihu-preview.zip`） | `npm.cmd run package:preview` + `test:preview` | **NOT RUN**（当前 `dist/` 已最新通过校验，旧 ZIP 保留待确认后统一重建） |
