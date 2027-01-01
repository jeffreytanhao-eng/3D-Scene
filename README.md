# 3D名场面 · 3D Moments

以 Three.js 实时渲染呈现历史与航天「名场面」的沉浸式剧场单页应用（Vue 3 + Vite 6 + Three.js 0.186，纯前端、无后端）。  
首页按栏目展示场景卡片；进入剧场后由导演播放器按时间线自动切换 3D 镜头、字幕、旁白与双主角资料卡，支持暂停后自由观察与点选舰机/地标查看详情。  
另设常设「模型展厅」（`/#/showroom`）：集中展示全站 46 件 3D 馆藏，可旋转缩放、筛选搜索、查看档案参数与模型数据，并跳转对应剧场；赤城号在剧场近景与展厅均加载高清模型，大黄蜂号在展厅加载高清模型、剧场使用简化版以兼顾流畅度；B-17E 空中堡垒、B-26 掠夺者、九七舰攻 B5N2 三款飞机已完成高清重制（保留原始贴图，剧场与展厅共用）。

当前已上线场景：

| 场景 | 路由 id | 结构 | 时长 | 资料卡 |
| --- | --- | --- | --- | --- |
| 阿波罗登月 | `apollo11` | 4 幕 | 62 秒 | 单侧卡（`ApolloCard`） |
| 向火星出发（天问一号） | `tianwen1` | 3 幕 | 58 秒 | 单侧卡（`MarsCard`） |
| SpaceX 时刻 | `spacexMoments` | 6 幕 | 123 秒 | 单侧场景包卡（`PackCard`） |
| 中途岛海战 | `midway` | 序幕 + 五幕 | 400.5 秒 | 双主角并排卡（`DualPackCard`，肖像/历史照片 + 编队与装备参数） |

## 快速开始

环境：Node.js 18+（建议 20 LTS）、npm；浏览器需支持 WebGL2。

```powershell
cd "D:\project\3D Scenario"
npm install
npm run dev        # http://127.0.0.1:1234
```

| 命令 | 作用 |
| --- | --- |
| `npm run dev` | 启动 Vite 开发服务器（固定端口 1234，host `127.0.0.1`） |
| `npm run build` | 先 `vue-tsc --noEmit` 类型检查，再构建到 `dist/`（含 `static/models` 资源复制） |
| `npm run preview` | 本地预览 `dist/` |
| `npm run typecheck` | 仅运行 `vue-tsc --noEmit` |
| `npm run scene:check` | 场景包静态自检：校验场景包结构、路由解析、内置分镜引用，输出清单与总时长 |

> 调试时若不想让 Vite / 无头浏览器 / 截图占满 C 盘，可先把临时目录指向项目内（见[开发文档](docs/DEVELOPMENT.md#3-c-盘占用与临时目录约定)）：
>
> ```powershell
> $env:TEMP='D:\project\3D Scenario\.tools\tmp'; $env:TMP=$env:TEMP
> ```

## 目录结构

```text
D:\project\3D Scenario
├─ index.html                    # 挂载点与入口脚本 /web/src/main.ts
├─ vite.config.ts                # base './'、@ 别名、static/models 复制插件
├─ tsconfig.json / package.json
├─ static/models/                # 全部场景 GLB（构建时复制到 dist/assets/models/）
│  ├─ *.glb                      #   航天类 GLB（原 static/models/*）
│  └─ midway/*.glb               #   中途岛 31 个 GLB（含新增水牛/复仇者/B-17E/B-26，按目录整体复制）
├─ web/src/
│  ├─ main.ts / App.vue          # 应用入口、旧分片 404 自动刷新恢复
│  ├─ router/index.ts            # hash 路由：/ 首页、/showroom 模型展厅、/theater/:id 剧场
│  ├─ views/
│  │  ├─ Home.vue                # 首页栏目与场景卡片（数据来自 data/sections.ts）
│  │  ├─ Showroom.vue            # 模型展厅：分类/搜索/馆藏目录/3D 舞台/档案面板（?model=<id> 深链）
│  │  └─ TheaterScene.vue        # 剧场页：挂载引擎、导演播放、卡片/字幕/控制/点选小窗
│  ├─ components/                # PackCard / DualPackCard / TargetPopup / ModelPreview / ShowroomStage / 控制栏等
│  ├─ director/                  # DirectorPlayer 状态机、SceneStep 类型、连续播放过渡
│  ├─ engine/                    # 引擎抽象：SceneRuntime / SceneDriver / ThreeAdapter / useScene
│  │  ├─ drivers/ThreeAdapter.ts # Three.js 渲染、相机跟随、自由/暂停观察、分辨率自适应、点选入口
│  │  ├─ ApolloScene.ts / MarsScene.ts / apollo*.ts / mars*.ts / tianwenModels.ts
│  │  └─ pauseLook.ts / celestial.ts
│  ├─ packs/                     # 场景包体系
│  │  ├─ index.ts / registry.ts  # 自动发现 packs/*/index.ts、校验、文本解析、转换成 SceneDef
│  │  ├─ types.ts                # ScenePack / CardSpec / DualCardSpec / TargetInfo / Text
│  │  ├─ legacy.ts               # 内置航天场景（apollo11 / tianwen1）只读适配
│  │  ├─ midway/                 # 中途岛场景包（详见 docs/MIDWAY_SCENE.md）
│  │  └─ spacexMoments/          # SpaceX 时刻场景包
│  ├─ scenes/                    # 内置任务分镜脚本与各幕时长（apollo.ts / mars.ts / scripts.ts）
│  ├─ data/sections.ts           # 首页栏目与场景卡片数据
│  ├─ data/showroom.ts           # 模型展厅 46 件馆藏数据（文案、参数、加载函数、分组）
│  ├─ audio/                     # 5 首背景音乐与淡入淡出播放器（含序幕专属曲）
│  ├─ i18n/                      # 中英切换、全局文案表与场景包文案注入
│  ├─ layouts/AppShell.vue       # 顶栏、语言切换、音乐开关、全局水印
│  ├─ styles/global.scss
│  └─ assets/                    # 海报、照片、贴图、海面法线贴图（web/src/assets/ww2 等）
├─ scripts/scene-check.mjs       # npm run scene:check
├─ docs/                         # 设计文档、开发文档、中途岛场景专章
├─ THIRD_PARTY_NOTICES.md        # 第三方模型 / 贴图 / 照片 / 音乐许可与署名（新增素材必须登记）
└─ .tools/                       # 本地开发工具（已 gitignore，不参与构建）
   ├─ gltf-tools/                # GLB 检查、减面、材质剔除等转换工具
   ├─ verify/                    # Playwright 无头验收脚本、模型下载/转换/贴图生成脚本
   └─ tmp/                       # 运行验证时的临时目录（TEMP 重定向目标）
```

## 核心特性

- **场景包可插拔**：在 `web/src/packs/<packId>/index.ts` 默认导出一个 `ScenePack` 即自动注册，无需改动任何中心文件；`npm run scene:check` 做静态校验。
- **自动分镜导演机**：`DirectorPlayer` 以 `steps[]` 驱动旁白/字幕/镜头/淡入淡出，支持点击画面、空格、滚轮打断（暂停），字幕区出现「继续播放」胶囊从被打断处续播；底部控制栏提供返回首页、步骤进度、停止、循环、连续播放、从头开始与下一场景；结束后可循环或连续播放。
- **卡片系统**：单侧卡 `PackCard`、双主角卡 `DualPackCard`（中途岛左美右日并排对比），双卡支持 `stages` 在同一幕内按进度切换多组卡片。中途岛双卡不再内嵌 3D 模型，改为展示双方指挥官肖像或历史名照片；大屏时两张卡片分列画面左右两缘，≤1000px 停靠右上区域（内部并排），≤700px 折叠为底部抽屉。
- **暂停观察**：暂停时可用 OrbitControls 拖拽旋转 / 滚轮缩放（默认围绕当前注视点）；场景包还可声明 `targets` 并实现 `runtime.pickAt`，点击画面中的舰船、飞机、岛屿弹出目标详情小窗（阵营/类型/名称/简介/参数/3D 预览）。
- **结束自由观察**：场景包声明 `end.freeLook: true` 后，播放结束把镜头交还用户；`end.keepAnimating` 控制结束后场景动画是否继续。
- **中途岛海战场景**：序幕 + 五幕共 400.5 秒（198 秒序幕按情节分五段、不等长 54/46/32/36/30 秒：山本主力舰队出动，镜头从舰首沿大和号左舷缓慢掠过主炮、副炮与舰桥（近景特写）→ 南云机动部队四航母与赤城号近景，随后拉高绕出展示四航母与护航圈（密电破译与「四对三」兵力对比仅以字幕交代，双方舰队相隔数百海里、不同框）→ 中途岛东岛机场近景：夯土跑道/停机坪与一排排停放的岸基机群特写（无卡片、不展示全岛俯瞰；跑道为泥土/珊瑚土而非混凝土，机坪旁树林为多叶团树冠 + 分枝；岛屿面积约为旧版两倍，8 片林地共 192 棵乔木 + 19 棵海岸棕榈，机场收缩为三跑道、机库/营房/油库/防空阵地与水上飞机坡道；PBY 坡道外移至新东南岸。B-17E/B-26、F4F/F2A、SBD/TBF、PBY 全部停在机场，不安排起飞或通场）→ 美军第16/第17特混舰队各自成队设伏（无卡片，企业号舰岛近景开场，末段贴近约克城号右舷）→ 双方指挥官收束（先拉高俯瞰美军两支特混舰队，再硬切南云四艘航母，双方不同框）；序幕仅第 1、5 段显示双卡（第 2–4 段纯画面）；正片五幕：第一幕「战前设伏与拂晓发现」合并原战前设伏与 PBY 发现，交代日军侦察机未能先发现美军航母；第二幕「空袭中途岛与换装两难」呈现第一攻击波空袭、友永请求再攻、南云换装、利根 4 号机迟来报告与陆航 B-17E/B-26 反击；其后为鱼雷机悲歌、俯冲五分钟、飞龙反击与终局），31 个 GLB 模型（7 艘航母、13 个战列舰/巡洋舰/驱逐舰/轻母模型、11 种舰载机与岸基飞机：新增 F2A-3 水牛、TBF-1 复仇者、B-17E 空中堡垒、B-26 掠夺者；其中 B-17E、B-26、九七舰攻已换装带完整原始贴图的高清重制版），three.js `Water` 海面反射、程序化天空/云层/雾、PMREM 环境反射、Sprite 粒子特效与舰体起火/侧倾/下沉动画。编队间距按真实编队关系示意压缩（两支特混舰队「相距数百海里」为史实距离；画面中南云航母箱形队约 960 m、护航圈半径约 1.7 km，山本主力与美军护航舰同步拉开；第16特混舰队两艘航母相距约 1.0 km，两支舰队中心间隔约 1.7 km），舰艇横向展开避免挤作一团；序幕不再出现空中飞机；海水统一为深蓝海色，军舰尾迹改为近舰尾短促白沫 + 中心破碎湍流 + 两侧弱 V 形开尔文尾迹与横向波纹（低透明度、随距离渐隐）；暂停后控制栏提供「回看前一段」；暂停自由观察限制镜头高度（minY 1.4），拖拽不会钻入水下；序幕舰队以约 0.55 单位/秒缓慢航行并伴随升沉/纵摇/横摇；序幕使用专属曲目《The Storm Is Coming》，进入正片后自动切回常规配乐。
- **模型展厅**：`/#/showroom` 常设展厅收录 46 件馆藏（中途岛 31 件 + 航天探索 15 件，含新增 F2A-3 水牛、TBF-1 复仇者、B-17E、B-26 四件岸基飞机展品，以及 Starmind、天问一号环绕器、天问一号着陆平台等程序化模型）。独立 `ShowroomStage` 提供摄影棚环境反射、圆形展台、OrbitControls 拖拽/缩放、自动旋转、线框、重置视角与全屏；支持分类与舰种筛选、关键词搜索、键盘 ← → 切换、`?model=<id>` 深链、实时模型数据（三角面/网格/材质/贴图）与「在剧场中查看」跳转；首页 Hero 与顶栏均有入口。军舰采用双画质：赤城、大黄蜂的展厅高清版位于 `static/models/midway/hd/`（贴图 ≤2048、完整几何），场景/卡片使用同源 LOD（赤城约 13.3 万面、大黄蜂约 17.1 万面，贴图 1024）；B-17E（约 13.5 万面、26 张贴图）、B-26（约 10.6 万面、18 张 2048 宽贴图）、九七舰攻（约 9.1 万面、23 张贴图）均为高清重制版，展厅与剧场共用同一份 GLB。
- **音频与多语言**：5 条可交叉淡入淡出的背景音轨（默认压低音量垫底），进入场景按包声明自动切歌，中途岛序幕通过 `stepTracks` 使用专属曲目；中/英一键切换并记忆到 `localStorage`。
- **性能自适应**：ThreeAdapter 在持续掉帧时按 0.1/0.15 步进下调渲染像素比（下限 0.75，不自动回升避免闪屏）；场景包模型按主副本缓存 + 克隆共享几何/材质，卡片预览独立加载可释放。

## 文档索引

| 文档 | 内容 |
| --- | --- |
| [docs/DESIGN.md](docs/DESIGN.md) | 总体设计：产品体验、信息架构、场景包数据模型、导演机状态机、ThreeAdapter 渲染流程、暂停点选时序、UI/音频/i18n、模型展厅、性能与已知限制 |
| [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) | 开发指南：环境与命令、目录约定、新增场景包/分镜/卡片/目标、模型转换与许可流程、验收脚本与排错 FAQ |
| [docs/MIDWAY_SCENE.md](docs/MIDWAY_SCENE.md) | 中途岛场景专章：序幕+五幕节奏表、各幕画面与镜头、舞台配色与海面、模型清单与替代说明、点选目标 id 映射、修改入口 |
| [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) | 第三方素材许可与署名；新增或替换模型/贴图/照片/音乐时必须同步更新 |

> 接手交接请先阅读 [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) 第 12 节「交接基线（2026-12-22）」，其中列出当前验证状态、近期改动落点、已知注意事项与验证脚本入口。

## 素材与许可

第三方模型、贴图、照片与音乐均记录在 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。其中 Sketchfab 模型采用 CC BY 许可，需要保留作者署名与本项目修改说明；中途岛资料卡使用的指挥官肖像与历史照片来自 Wikimedia Commons（公有领域 / CC0）；3D Warehouse 模型与其余网络图片在对外发布前需按该文件「使用说明」确认授权。中途岛的 `web/src/assets/ww2/waternormals.jpg` 为本项目程序化生成的平铺法线贴图（`three.js Water` 插件为 MIT 许可），不涉及第三方素材。
