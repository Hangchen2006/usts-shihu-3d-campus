# 测试目录

在根目录安装依赖后执行以下检查。

1. `npm run generate` 从选定快照离线生成资源。重建前后可用 PowerShell 的 `Get-FileHash data/derived/*,models/generated/*` 比对。
2. `npm run typecheck` 覆盖界面、脚本、配置和测试。`npm test` 运行 Node 内置测试。包括来源关系、坏数据拒绝、椭球参考值、凹边界、校内线、带洞环、GLB 校验、顶点与面积、射线拾取和占位字段。
3. `npm run build` 更新生产构建，然后运行 `npm run test:browser`。要求本机安装 Google Chrome，测试使用独立无头会话与 SwiftShader，自动启动和关闭 Vite preview，不需要用户账号或调试端口。
4. 使用 `npm run test:browser -- --edge` 对已安装的 Edge 重跑同一套测试。Chrome 截图输出至 `.cache/route1-chrome/`，Edge 输出至 `.cache/route1-edge/`。旧的 T12 截图仍保留。
5. `npm run package:preview` 预检后打包。用 `npm run test:preview` 在独立临时目录解压验证，检查文件清单、离线目录、回环 HTTP、gzip、GLB 字节一致性与查找、步行、漫游。阻断浏览器非本机请求。

T12 追加 667×375、320×568 和 568×320 触屏模拟，专测搜索目标与路线端点可见性。浏览器检查合成截图中红绿端点和蓝线，改配色需同步核对测试。桌面增加 HTML 回退、漫游丢失 WebGL 上下文后重试。预热后循环 6 次切换路线与漫游，记录垃圾回收后 JS 堆，核对六类 WebGL 对象创建和释放的净计数。该短测不反映长时内存或真实显存用量。

浏览器测试覆盖桌面 1440×900、触屏模拟 390×844、820×1180、320×680 和 844×390。包括隐藏建筑后搜索恢复、上下键与回车、附近漫游、路线切换、无楼门与断路、WASD 移动和鼠标拖动、触屏按钮、退出、资源 503 重试、WebGL 不可用和外部资源请求检查。对最终构建统计 WebGL 绘制调用，比较同一缩放操作的中低画质差异，不以软件渲染推算真机帧率。范围见 [验收清单](../docs/acceptance-checklist.md)。

路线 1 在桌面及离线包检查署名、山水开关、三时段选择状态和场景取样区的像素差异。390×844 加测触屏切换。桌面预热后再做 6 轮关山水、开山水、黄昏、清晨、日间，按轮强制 GC 并要求六类句柄净变化为零。记录 JS 堆字节，不将短期增长外推为长期结论。

## 独立核对 SRC-005（可选联网步骤）

普通单测只依赖仓内样本。若需从原始 N31E120 瓦片交叉检查，在工程根目录用 PowerShell 请求两个字节范围，分别为文件头及第 9、10 个瓦片块（从 0 起算）。缓存不进交付包。

```powershell
New-Item -ItemType Directory -Force .cache/dem | Out-Null
$tile = (Import-Csv -Encoding UTF8 data/sources.csv | Where-Object source_id -eq SRC-005).url
curl.exe -fsSL --retry 2 --range 0-16383 -o .cache/dem/header-check.bin $tile
curl.exe -fsSL --retry 2 --range 31126287-36012748 -o .cache/dem/both.bin $tile
node tests/verify-dem.ts
```

脚本先验证分块 SHA-256，再解码浮点预测器和高程，以原点处的 WGS84 米/度比例反推采样经纬度，双线性插值后减去未取整原点值，再取整至分米。输出还包括线性近似与校内 ECEF 转换的最大平面差。若上游版本或布局变化，必须重新核对范围、格式和实际数据。

另可运行 `node tests/verify-shoreline.ts` 联网核对 SRC-004。它只向 Overpass 查询石湖 relation/5320064，分别检查简化顶点到原外环节点的偏移和原节点到简化线的距离。允许 20 m 简化和东、北各半米的取整误差。原始响应不保存，不更新快照。
