# T05 三维场景、基础交互与视觉检查报告

- **任务编号**：T05（三维场景、基础交互与信息面板）
- **负责智能体**：Antigravity
- **验收日期**：2026-12-27
- **上游依赖**：T01（DONE）、T02–T04（Codex DONE）
- **基线数据不变性校验**：
  - `data/sources.csv` SHA-256：`6BCD8F81D56033D2698C639B5267CD574E64B39AF40C2B4D5D3339DF15E9F4C2`（未修改）
  - `data/buildings.csv` SHA-256：`FA6F745DA16E15550C3AD54B662B5B984E65B1176D5F94858BBD5959714E2580`（未修改）
  - `models/generated/shihu.glb` SHA-256：`F6CB0394273CFC0BA3552D4EA3AC8999F513AF88FCC10AC8A4BEAFA7F423BD4B`（与 T04 一致，未修改）

---

## 1. T05 核心改进项（不改变真实坐标与数据置信度）

### 1.1 三维视觉、光照材质与建筑层次（`src/scene/viewer.ts`、`src/scene/landscape.ts`）
- **色彩管理与三点日间光照**：启用 `NeutralToneMapping`（曝光 `1.03`），在原西南暖阳主光与半球环境光基础上增加东北侧柔和天光补光（`#d9eeff`，无额外阴影开销），显著提升建筑背阴面及 `SH-BLD-027` 回字形中庭的体块层次与可读性。
- **运行时材质层次细分（不改动 GLB 原始几何与坐标）**：
  - 区分湖面（`#59aec8`，低粗糙度微高光）与水渠（`#6ec0d4`）的清透质感；
  - 对 24 栋 `position_quality=verified` 建筑按已核实功能类别做低饱和微调（图书馆暖石白、餐饮暖砂色、教学/科研暖象牙白），与 40 栋 `position_quality=estimated` 建筑的冷雾灰（`#d3dde5`）形成清晰对比；
  - 新增**“位置质量着色”**模式（`setColorMode('quality')`）：一键切换为翠绿（位置已核对 24 栋）与琥珀（位置估算 40 栋）并浮出底部/顶部紧凑图例，让所有未经核实区域在三维视口中直观可见；
  - 为 `landscape.ts` 独立示意图层的程序树木补充低面数实例化树干（每棵仅 10 三角面，保持在 `Schematic` 可关闭组内，不污染 GLB/GeoJSON）。
- **悬停反馈与动态聚焦**：桌面端增加节流鼠标悬停射线检测（高光轮廓线 + 浮层提示楼名/编号/质量点，无持续空转循环）；提供 `focus(id)` 定向居中缩放，同时保持 `north()`、`setView('plan')` 与 `setView('orbit')` 的确定性行为。
- **标签优先级与屏幕边界防裁切**：将西北侧大型建筑 `SH-BLD-003`（电子与信息工程学院）纳入主标注序列；放大（`zoom >= 1.75`）后在防碰撞约束下动态释放全部 25 栋有 OSM 名称的建筑标签；浮标采用基于字符宽度的左右安全边界校验，彻底杜绝超长楼名在窄屏裁切。

### 1.2 现代校园信息界面与交互模块（`src/App.tsx`、`src/components/*`、`src/style.css`）
- **建筑查找入口（`src/components/SearchPanel.tsx`）**：提供 T05 基础查找面板（支持按名称、编号 `SH-BLD-xxx`、OSM 引用或类别筛选，提供 `全部 64 / 已命名 25 / 未命名 39` 快捷切换）。仅检索 `shihu.glb` 内真实录入的 64 栋轮廓；输入非石湖校区（如“江枫校区”）或不存在名称时显式反馈无匹配结果。为 T08 完整模糊检索与高亮联动保留干净接口。
- **三档画质设置（`src/components/LayersAndQualityPanel.tsx`）**：新增 `低 / 中 / 高` 三档控制（窄屏默认 `低`，宽屏默认 `中`），真实联动渲染器阴影开关、阴影贴图分辨率（512/1024/2048）、树冠投影与 DPR 上限（1.0×/1.5×/2.0×）；在窄屏切至中高档时给出防卡顿降级提示，并注明不影响坐标与置信度。
- **建筑详情与缺失照片指引（`src/components/BuildingDetails.tsx`）**：以三色徽章清晰呈现 6 项独立质量状态（轮廓位置、名称状态、基底面积、层数、建筑高度、外立面），展示 WGS84 质心坐标、`定位视角` 快捷按钮、OSM 原图元外链与来源编号；在 `facade_quality=unknown` 时明确说明保留基础体块并给出该建筑对应的建议实拍角度。
- **数据说明与常驻署名（`src/components/AboutPanel.tsx` 与 `footer`）**：保留左下角“建筑高度、外观及景观均为示意”状态条与 `© OpenStreetMap contributors (ODbL)` 常驻链接；详情面板增设位置核实比例条并完整披露 0 层数/高度、0 合法立面照与步行网缺口。
- **跨端响应式与手势防穿透**：`aside.card` 阻止 `pointerdown` 冒泡并启用 `touch-action: pan-y` 与 `overscroll-behavior: contain`，防止在移动/平板滚动详情或搜索列表时误触发三维画布旋转缩放。

---

## 2. 实际视觉核查过程与当场修复记录

本轮运行 `npm.cmd run test:browser`（本地无头 Google Chrome 159.0.8154.113 + SwiftShader）生成全部 13 张场景截图（位于 `.cache/screens/`）并逐张人工目视复查，实际发现并修复了以下 5 项视觉与布局问题：

1. **窄屏（390×844）超长标签左边界溢出**：初版 `苏州科技大学电子与信息工程学院` 在 390 px 宽手机视口左侧被裁切。修复方式：浮标层短显去冗余校名前缀（详情卡与搜索面板保持完整 OSM 名称），并在 `viewer.ts` 引入基于字符宽度的左右半宽防溢出检查，同时在 `tests/browser.ts` 固化 `assertLayoutClean` 断言。
2. **桌面宽屏（1440×900）详情卡底部微截断**：初版 `max-height: 56vh` 导致图书馆详情卡底部 `osm:way/920093687` 贴近滚动边。修复方式：桌面端放宽至 `calc(100% - 168px)` 并微调行距，使整卡零滚动完整呈现。
3. **平板竖屏（820×1180）详情卡局部遮挡图书馆**：初版卡片距右过远。修复方式：在 `761px–960px` 区间改为右贴边 `right: var(--edge); width: 306px`，完全让出中央图书馆与湖面视区。
4. **搜索框双清除按钮**：Chrome 原生 `input[type=search]` 的 `::-webkit-search-cancel-button` 与自定义清除按钮并排出现。修复方式：CSS 隐藏 WebKit 原生取消图标。
5. **分段按钮切档过渡帧滞后**：150 ms 背景色渐变导致快速点击后视觉反馈略慢。修复方式：移除 `.seg-group button` 背景延迟，切换即刻响应。

---

## 3. 验证矩阵与复现步骤

### 3.1 已实际执行并通过（PASS）
环境：Windows 11、Node 24.21.0、npm 11.19.0、Google Chrome 159.0.8154.113（Playwright 无头模式 + SwiftShader）。

| 检查项 | 命令 / 场景 | 结果 | 关键证据 / 观察 |
|---|---|---|---|
| TypeScript 类型检查 | `npm.cmd run typecheck` | **PASS** | 0 错误 |
| 数据与模型单元测试 | `npm.cmd test` | **PASS** | 10/10 通过（含椭球坐标、中庭射线、GLB Khronos 校验与示意隔离） |
| 生产构建 | `npm.cmd run build` | **PASS** | 417 ms 完成，输出 `dist/` 及 `THIRD_PARTY.md` |
| 桌面宽屏交互与视觉 | `1440×900`（`desktop.png`、`selected.png`、`plan.png`、`coordinates.png`） | **PASS** | 正北与 100 m 网格准确；图书馆、湖面与 `SH-BLD-027` 中庭清晰；旋转/右键平移/滚轮/指北针/复位/图层/屋顶射线拾取全部通过 |
| 查找与未命名楼宇核查 | `search.png`、`unnamed-027.png` | **PASS** | 输入“江枫校区”给出准确空结果提示；定位 `SH-BLD-027` 正确显示未命名、位置估算、高度未知示意及 `osm:relation/5321662` |
| 置信度视图与三档画质 | `quality-mode.png`、`quality-panel.png` | **PASS** | `位置质量` 模式正确着色 24 核对 / 40 估算并显示图例；`高/中/低` 档位即时切换且无报错 |
| 触屏模拟（手机/平板） | `390×844`、`820×1180`（`mobile.png`、`tablet.png`、`touch-390.png`、`touch-820.png`） | **PASS** | `assertLayoutClean` 校验零横向溢出、零标签裁切、顶栏无重叠；底部/侧边详情卡均不超出视口 60% 高度 |
| 容错与空场景 | HTTP 503 重试、`?empty=1`、`noGL` | **PASS** | 均正确提示并恢复；全程 `console.error` 与 `pageerror` 为空 |

### 3.2 未执行项（NOT RUN — 严禁将模拟视为真机）
- **NOT RUN**：实体 iPad / iPhone（iOS Safari）与 Android 真机浏览器测试；
- **NOT RUN**：Firefox、Edge、Safari 跨浏览器兼容性实测；
- **NOT RUN**：真实多指捏合/双指平移物理触控手势与独立显卡/移动 GPU 连续帧率压测；
- **NOT RUN**：基于真实授权照片的重点建筑 L2/L3 外立面精细化（当前 `assets/` 仅有 `README.md`，合法建筑外立面照片为 **0 张**，须待用户补充照片且完成 T06 后进入 T07）。

### 3.3 本地复现步骤
```powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
npm.cmd run test:browser
# 启动本地开发预览手工检查（桌面/开发者工具设备模式）：
npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort
```
运行 `npm.cmd run test:browser` 后，可在 `.cache/screens/` 查看全部 13 张最新截图（`desktop`、`selected`、`search`、`unnamed-027`、`quality-mode`、`quality-panel`、`plan`、`coordinates`、`mobile`、`touch-390`、`tablet`、`touch-820`、`empty`）。

---

## 4. 真实数据缺口与面向下一轮（T06 / T07 / T08）的说明

1. **当前保留基础体块的原因**：全校 64 栋建筑仍缺少合法外立面照片（0 张）与实测楼层/高度（0 栋），严格遵循不编造原则保留 L1 轮廓体块，并在每栋建筑详情卡中给出所需拍摄角度（图书馆优先 5 角度，其余重点教学/食堂/中庭建筑正背及 45° 全景 + 楼牌照）。
2. **新增公共方法说明（向后兼容 `src/README.md` 契约）**：`createViewer(canvas, callbacks, empty?)` 参数签名与原有 6 个方法（`setLayers`、`setView`、`select`、`north`、`zoom`、`dispose`）均未破坏；向后兼容新增可选回调 `onHover` 及方法 `focus(id)`、`setQuality(tier)`、`setColorMode(mode)`、`getBuildings()`，以及工具导出 `getDefaultQuality`、`shortMarkerLabel`，方便 Codex 在 T06 验收与 T08 深化搜索时直接复用。
