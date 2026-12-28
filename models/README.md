# 模型目录

运行 `npm run generate` 重建。生成文件不要手工修改。

- `generated/shihu.glb` 为 L0 和 L1 合并场景，4,293 个三角面、389,712 字节，无外部纹理。根节点 `SH_Campus` 保存坐标参考、快照时间、来源、计数和 `schematic` 参数。地理数据来自 [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，使用 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)。源数据、许可和裁剪规则详见 [data](../data/README.md)。
- `SH_Ground` 在 Y=0，`SH_Base` 下方厚度仅为展示。路面、水面和运动场的微小垂直错层用于避免重叠闪烁，不代表高程。路与水渠的合并网格在 `extras.refs` 保留所有元素 ID。精确中心线在 GeoJSON 内。
- `SH-BLD-001` 至 `SH-BLD-064` 每栋一个可独立拾取的网格。节点平移为 CSV 质心的米制世界坐标，顶点相对质心，基底 Y=0。坐标约定为 +X 东、+Y 上、−Z 北。不要再居中、翻转或附加地图偏移。
- 屋顶颜色区分位置质量（暖白已核对、冷灰估算）。节点 extras 见 `src/data/schema.ts` 的 `ModelBuilding`。当前全部 `heightSource="placeholder"`、`height_m=null`、`floors=null`，展示值 `displayHeight_m=15`。不要把展示值用于测量。带洞建筑为 `SH-BLD-027`，其质心落在中庭内。
- `generated/schematic.json` 单独保存确定性生成的示意树木及绘制球场划线的参考环。树木三元组依次是东向米、北向米、符号半径米，均无实测依据。只由浏览器示意图层读取，不写入 GLB 或地理清单。树木、场地划线可一键关闭。
