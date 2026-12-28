# 文件与许可范围

本项目为非官方校园三维演示。仓库公开可见性、代码许可、数据再分发和网站部署是四项独立事项。下表按文件说明本次核查结果。

| 文件 | 来源及处理 |
|---|---|
| 自有程序与测试代码 | 可任选 MIT 或 Apache-2.0，详见[代码许可及例外](../LICENSE.md)。该授权不涵盖文档、截图、数据、模型或校方原始材料。 |
| [OSM 快照](../data/osm/)、[派生数据](../data/derived/)、[建筑表](../data/buildings.csv)中的 OSM 信息及 [SHIHU_LAKE_ENU](../src/scene/shihuDem.ts) | [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，SRC-001、002、004、014。按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供 OSM 数据和衍生数据库。目录内含可机读的快照、简化水岸、裁剪结果和步行图，获取源码即可取得。转换过程见[数据说明](../data/README.md)与[生成脚本](../scripts/README.md)。 |
| [校园模型](../models/generated/shihu.glb)、[示意参数](../models/generated/schematic.json)、[测试截图](../tests/evidence/) | 依据上述数据用项目脚本生成模型并在浏览器中绘制。没有导入第三方建筑模型、校园照片或商业底图。GLB 自含几何，15 m、树木和材质为示意。模型和截图中的底层数据仍适用各自声明，项目不对这些文件另作整体授权。 |
| [SHIHU_DEM](../src/scene/shihuDem.ts) 和显示周边地表的画面 | SRC-005 是重采样后的 Copernicus GLO-30 地表数据，适用 [WorldDEM-30 第 4、6 条](https://dataspace.copernicus.eu/sites/default/files/media/files/2025-06/copernicus_contributing_mission_data_access_v2_cop_dem_licenses.pdf#page=23)。须保留[完整改编署名、免责与下游义务](../README.md#来源与许可)。原始瓦片不入库，复核步骤见[测试说明](../tests/README.md)。 |
| [来源表](../data/sources.csv)中的其他条目 | SRC-003、006 至 013 为消歧、事实核对、链接或候选来源。校方简介、校园地图、沙盘图及校内命名材料的原件均不随仓库分发。请从来源表访问原站，另行取得使用许可。未授权校方资料、个人影像与内部资料不属于本项目授权范围。 |

## 软件依赖

版本和许可元数据见 [package-lock.json](../package-lock.json)。16 项直接依赖的用途和许可见 [README](../README.md#来源与许可)。锁文件中 69 个包条目包含不同平台的可选包，声明覆盖 MIT、ISC、Apache-2.0、BSD-3-Clause、MPL-2.0 和 Unlicense。依赖安装目录不入库。

生产构建的 `dist/THIRD_PARTY.md` 包含自有代码的双许可全文及 Vite 汇总的 React、React DOM、Scheduler、Three.js 的 MIT 许可，以及 Lucide React 的 ISC 和部分图标的 MIT 声明。分发构建产物时请保留该文件及软件内的原始声明。更换依赖后重新构建并复查。

## 分发前复核

- 公开使用 OSM 衍生数据库或基于它的作品时，保留[可见署名](https://osmfoundation.org/wiki/Licence/Attribution_Guidelines)和许可链接，并依据 [ODbL 第 4.6 条](https://opendatacommons.org/licenses/odbl/1-0/) 提供对应版本的机器可读数据或变更方法。单独提供站点时也要给访问者获取途径。
- 本地包的 `data/catalog.json` 分开列示石湖水岸和高程数据。`data/` 内另有快照和派生文件。部署静态目录时，不能假设访问者持有此包。
- 地理数据许可不等同于地图审核结论。正式面向公众提供地图服务前，需按实际内容及发布场景核对[地图审核管理规定](https://ghzrzyw.beijing.gov.cn/zhengwuxinxi/zcfg/gz/202205/t20220530_2724733.html)。本项目未取得审图号，也未认定适用免审情形。
- 新照片、测量、纹理、建筑模型或截图需逐项核查来源、再分发权限和隐私，再调整忽略规则与检查清单。不要直接公开工作目录、缓存、日志或原始授权凭据。
