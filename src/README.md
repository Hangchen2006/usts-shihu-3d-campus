# 源代码目录

`main.tsx` 挂载 React。`App.tsx` 持有浮层和状态，`style.css` 处理响应式布局。`scene/viewer.ts` 管理 Three.js、相机、拾取、按需刷新和销毁。`scene/landscape.ts` 仅负责独立示意图层。

- `createViewer(canvas, callbacks, empty?)` 返回 `Viewer`。挂载一次，在 React 清理函数中调用 `dispose()`。第三参数用于空场景。
- `onReady(Overview)` 提供当前计数和快照时间，`onError(message)` 处理异步错误，创建 WebGL 失败由调用方捕获。
- 可选回调 `panelBounds()` 提供详情卡或路线卡的视口矩形，供相机在搜索定位、横竖屏切换和路线取景时避让。应用使用铺满视口的 canvas。
- `onSelect(ModelBuilding | null)` 为选择状态的唯一入口。`onFrame(Frame)` 提供标签屏幕锚点、指北针弧度、横向像素/米和视图类型。标签位置相对 canvas，单位为 CSS 像素。
- 操作用 `select(id | null)`、`setView('orbit' | 'plan')`、`north()`、`zoom(factor)`、`setLayers(Layers)`。`defaultLayers` 包含 buildings、road、water、sport、landscape、labels、axes。竖屏只调整初始相机。
- `data/load.ts` 负责请求、解析 GLB、校验和建立 ID 索引。`data/schema.ts` 定义字段质量与显示数据，`data/geo.ts` 定义坐标。不要在组件里另行维护建筑坐标或实测属性。
- `getBuildings()` 只返回已加载楼栋。`data/search.ts` 进行规范化、筛选及排序，`focus(id)` 负责定位并触发选择。App 同步恢复隐藏的建筑图层。悬停经 `onHover` 处理。`setQuality('low'|'medium'|'high')` 与 `setColorMode('architecture'|'quality')` 分离画质与着色，`onQuality` 将自动档变化传回 UI。
- `navigation/campus.ts` 载入离线数据，`network.ts` 对已核对的双向步道执行 Dijkstra，`geometry.ts` 检查地面线段。`RoutePanel` 控制起终点并调用 `showRoute(route | null)`。仅 `network.links` 用于路径计算，不能用渲染路面、质心或小地图线吸附。
- `scene/roam.ts` 提供移动、相机、触屏及失焦清理。调用 `setRoaming(true | false)` 切换，复用同一个 renderer 和 scene，退出恢复正交相机。按键用 `walkKey(code, down)`，`onRoam(pose | null)` 更新 `RoamControls`。只有按键移动时持续请求帧，保持静止时按需渲染。
