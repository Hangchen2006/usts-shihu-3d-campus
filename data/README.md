# 数据目录

T01 已填入 13 条来源、64 条建筑记录。T09 追加 SRC-014 步道通行属性复核。建筑清单和原有来源行均保留。
- sources.csv：source_id 为唯一编号，记录来源与许可。
- buildings.csv：building_id 为唯一编号；source_ids 对应来源。未知字段留空；质量使用 verified / estimated / unknown。
- 后续 GeoJSON、路网及局部坐标文件须记录坐标系与转换方式。
- 模型或地图是否可以再分发必须依据真实授权，不因可浏览而默认允许。

## 快照与许可

[© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)。`osm/shihu.json` 与 `derived/shihu.geojson` 中的 OSM 数据及其衍生数据库按 ODbL 1.0 提供。保留署名并按相同许可提供可获取的衍生数据库。项目不使用任何未获许可的图像。

- SRC-001 为石湖校区 [way/356387820](https://www.openstreetmap.org/way/356387820)，SRC-002 为 [Overpass](https://overpass-api.de/api/interpreter) 返回的建筑、路、水和用地要素。OSM 数据时间为 2026-12-26T18:31:24Z，对应北京时间 12 月 27 日。
- `osm/shihu.json` 保存查询、端点、时间、许可及 130 个入选要素的原始 WGS84 节点坐标、way 节点编号或 relation 成员几何。只保留本项目需要的标签。穿界道路和水渠保留整条源线用于复核。未保存用户和编辑者信息。
- `derived/shihu.geojson` 使用 [经度, 纬度] 十进制度。Feature ID 对应 `osm:way/…` 或 `osm:relation/…`。属性中 `source` 指向来源表，`building_id` 指向建筑表，`tags` 为入选 OSM 属性。建筑清单中 SRC-009 只是文字线索，不能用作位置或高度依据。
- 位置质量沿用清单（24 verified、40 estimated）。25 个 OSM 名称在模型中保守记为 estimated，39 个空名为 unknown。尺寸与净面积由轮廓推算，质量为 estimated。全部高度、楼层、立面 unknown，均无实测来源。校门和大部分步行道缺失。

## 提取与裁剪

1. 从根目录运行 `npm run data:fetch`，以 `scripts/fetch.ts` 的查询取得候选要素，写到忽略的 `.cache/overpass.json`。当前查询框为南 31.24750、西 120.56380、北 31.25620、东 120.58140。查询框只用于选择候选，校界以真实闭环为准。
2. 更新前对比已有快照，再运行 `npm run data:import`。按 `footprint_ref` 一对一匹配 63 个 way 和 [relation/5321662](https://www.openstreetmap.org/relation/5321662)。外环逆时针、内环顺时针。建筑须在校界内，质心与清单点水平差小于等于 0.1 m。凹形和带洞多边形的质心本身可能落在建筑实体外，不能当作入口。
3. 校内道路沿用 T01 清单的选取口径，源线需至少一个节点在校界内。按校界所有交点切段，再保留中点在校内的段，输出 MultiLineString。候选中 `way/790749805` 学府路和 `way/356413189` 水渠分别穿界约 21.95 m 和 25.68 m，但无校内节点，不计入 51 条道路和 3 条水渠。9 条入选道路及 2 条入选水渠实际被截短。湖、运动场和草地按边界求交。
4. 只有核验通过才保存入选快照与 GeoJSON。当前数量和字段约束用于发现上游漂移。新建筑、楼名变化、出现高度、复杂多外环或非闭合成员需复核后再改入库逻辑、清单和测试。日常离线 `npm run generate` 不使用缓存和网络。

## 步行与漫游数据

SRC-014 通过 Overpass 对照 51 条入选 way 与 186 个节点的 ID、顺序、经纬度、道路分类及通行标签。快照时间为 2026-12-26T19:18:17Z，查询及复核字段在 `osm/walk-review.json` 内。原始 SRC-002 的标签筛选会丢弃通行限制，不能据此推断可步行。两次记录来自同一 OSM 数据库，未进行独立实地核验。

| OSM 来源 | 处理 |
|---|---|
| [1496902321](https://www.openstreetmap.org/way/1496902321) | 西区南段，节点 13710570377 ↔ 13710570376，145.633 m |
| [1496902322](https://www.openstreetmap.org/way/1496902322) | 西区北段，节点 13710570374 ↔ 13710570375，47.006 m |
| [1496902323](https://www.openstreetmap.org/way/1496902323) | 两段之间为 residential 桥，缺少行人通行依据，排除 |

只采用已复核的两条双向 footway，无其他限制标签及节点限制。发现标签、方向、几何或节点变动时停止更新并审核。展示名称“西区南段”等仅描述相对方位。仅按相同节点 ID 相连，不吸附附近道路、质心或跨渠节点。估时取距离除以 1.2 m/s 向上取整，速度为界面假设。缺少门点、楼门接线、合法过街与桥面步行资料，不能推断其通行资格或无障碍条件。

`derived/mobility.json` 采用与 GLB 一致的 [X,Z] 局部米制坐标，包含 `network`、碰撞面 `terrain` 和缩略图道路 `roads`。只有 `network.links` 允许寻路。漫游使用其余几何做空间限制与虚拟取景，不生成接入步道的假路线。离线用 `npm run mobility` 重建。联网更新前备份快照，再执行 `npm run data:review`。此处 OSM 衍生数据同样按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供，© OpenStreetMap contributors。

## 局部坐标与验证

`src/data/geo.ts` 使用 WGS84 半长轴 6378137 m、扁率 1/298.257223563。按零椭球高将各点和原点（120.572600° E，31.251800° N）转地心地固坐标 ECEF，差向量点乘原点处东、北单位向量。东向量为 (−sin λ, cos λ, 0)，北向量为 (−sin φ cos λ, −sin φ sin λ, cos φ)，λ 和 φ 是原点经纬弧度。Three.js 与 glTF 取 (E, h, −N)，每单位 1 m。地表 h=0 是展示平面，没有垂向测量。禁止把 GCJ-02、BD-09 或经纬度数值直接当场景坐标。

| 校核量 | 本次转换 | T01 报告 |
|---|---:|---:|
| 校界东西 × 南北 | 1666.37 × 953.89 m | 1664.9 × 957.7 m |
| 校界面积 | 976302.62 m² | 979327.5 m² |
| 64 栋净面积合计 | 约 129269.87 m² | 129671.6 m² |
| 51 条道路源线总长 | 9831.81 m | 9847.2 m |
| 校内裁剪后道路总长 | 9658.19 m | 未区分 |
| 3 条水渠源线 / 校内 | 1867.10 / 1420.30 m | 1870.7 m |

独立用 pyproj 3.8.0 的 `Geod(ellps='WGS84').polygon_area_perimeter` 对有向环求和，校界 976302.6204 m²，建筑合计 129269.8750 m²，分别与本次未逐项取整的切平面结果相差小于 0.01 m²。PROJ 先执行 cart 再执行 topocentric，校验图书馆质心为东 117.645905 m、北 29.038507 m。测试固化参考值，无需安装 Python。T01 未留对应计算脚本，差异原因未确定，保留报告和 CSV 备注，程序统一使用本次几何计算值。

这些比较只反映计算误差。志愿测绘的绝对位置、边界和时效未做现场核测。T01 提到的 ±2–8 m 仅为参考估计。线宽、树木、场地划线、底座和建筑挤出高度均不得用于测量或导航。
