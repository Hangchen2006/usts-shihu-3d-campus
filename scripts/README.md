# 脚本目录

从项目根目录执行 Node.js 24 脚本。输入输出和快照更新规则见 [README](../README.md) 与 [数据说明](../data/README.md)。

| 脚本 | 职责 |
|---|---|
| `fetch.ts` | 联网获取基础 Overpass 响应，筛选后写入临时缓存 |
| `mobility.ts` | 默认离线读取步道核查快照、比对通行标签及 OSM 节点并生成步行图与碰撞面。传入 `--review` 才联网更新通行快照 |
| `audit.ts` | 检查来源、构建资产白名单、敏感文件名、GLB 与构建内容 |
| `notices.ts` | 在 Vite 生成的软件声明中加入项目代码双许可全文和源码、数据入口，供站点及离线包保留 |
| `preview.ts`、`serve.mjs` | 生成本地交付 ZIP，内含从清单筛选的离线来源目录及无 npm 依赖的回环 HTTP 服务。仅提供 site 下的静态资源，压缩传输 |
| `catalog.ts` | 读取并验证来源、建筑字段、外键和坐标约束 |
| `clip.ts`、`convert.ts` | 校界裁剪、环方向、关联关系、质心和面积核验，按需更新快照或离线生成 GeoJSON |
| `model.ts` | 由 Three.js 生成多边形地面、带洞挤出体和分组路面，用 glTF Transform 写出 GLB |
| `schematic.ts`、`landscape.ts` | 独立配置示意高度和线宽，生成浏览器单独加载的树木和场地示意参数 |

坐标换算共用 `src/data/geo.ts`。道路和水渠按米制中心线做圆角缓冲，示意路口在毫米网格对齐后合并并与校界求交。这个处理只影响展示网格。只改示意配置时可运行 `npm run model`，变动源数据时执行完整 `npm run generate`。
