# Third-Party Notices · 第三方素材许可与署名声明

本文件集中记录本项目使用的外部模型、贴图、照片与音乐等第三方素材及其许可要求。
这些信息不在应用页面中展示；新增或替换素材时请同步更新本文件。

## SpaceX Moments 场景素材

### 3D 模型（Sketchfab · CC Attribution）

以下模型均来自 Sketchfab，采用 CC BY 许可（<https://creativecommons.org/licenses/by/4.0/>），并已做格式优化（Meshopt 压缩、贴图 WebP 转换等）；部分模型为适配场景做了修改，具体见备注。

| 素材 | 作者 | 来源 | 许可 | 本项目的修改 |
| --- | --- | --- | --- | --- |
| SpaceX Starman 驾驶员（Space X Dragon Suit） | Diuis | <https://sketchfab.com/3d-models/space-x-dragon-suit-c600b853268249bdb9dd59bac7ead0b9> | CC BY | 无骨骼站姿模型重新烘焙为坐姿并调整腿部/手部姿态 |
| 2008 Tesla Roadster | the_86_guy | <https://sketchfab.com/3d-models/2008-tesla-roadster-317dabbe5e824948a92091f7bd39c2de> | CC BY | 隐藏硬顶、仅保留前风挡、调整车漆与轮毂颜色、重新压缩 |
| Falcon 9 - SpaceX | Stanley Creative | <https://sketchfab.com/3d-models/falcon-9-spacex-394f7cf52d124bbd9db69f24d1ff2f08> | CC BY | 重新压缩，场景中仅使用一级助推器节点；着陆腿展开动画由模型自带节点驱动 |
| SpaceX Falcon Heavy V4 | Clarence365 | <https://sketchfab.com/3d-models/spacex-falcon-heavy-v4-a91bccdf8e624997892bab2f0fbec28f> | CC BY | 重新压缩，分离侧助推器节点用于落地动画；侧助推器着陆腿为本项目补充的程序化几何 |
| Starlink Spacex Satellite | Malacodart | <https://sketchfab.com/3d-models/spacex-starlink-satellite-0a60f6720c5141c9a1c6d71aac108b31> | CC BY | 重新压缩，用于 100 颗卫星阵列实例化（前 60 颗铺开后扩展至 100 颗） |
| Mars Base Camp (diploma) | ice_space | <https://sketchfab.com/3d-models/mars-base-camp-diploma-7b43c20462f84791a7f8e15f6d916023> | CC BY | 隐藏模型自带地形网格，仅保留居住舱、塔架与太阳能阵列等建筑；缩放并贴合火星表面；贴图转 WebP、几何 Meshopt 压缩 |

应用内保留署名格式：`<模型名> by <作者> · CC BY · via Sketchfab`。
（按本项目要求，署名统一收录于本声明文件，不叠加在场景画面上。）

### 程序化建模

- **Starmind 概念卫星及远景密集阵列**：没有使用第三方 3D 模型，为本项目根据公开概念渲染与官方信息图（展开高度 20 m、翼展 70 m、110 m² 可展开液体散热器、150 kW 峰值 / 120 kW 平均计算载荷）原创的程序化模型；远景 1968 颗整齐阵列复用同一套程序化几何做实例化渲染。
- **着陆场、39A 发射场、火星基地地表渐隐贴片、重型猎鹰侧助推器着陆腿与火焰/烟尘特效**：为本项目原创的程序化几何与粒子效果。

### 地球与火星贴图

| 素材 | 来源 | 许可 | 说明 |
| --- | --- | --- | --- |
| 8K 地表昼面、夜间灯光、云层、法线、海面高光（`web/src/assets/moments/earth/`） | Solar System Scope（基于 NASA 影像）<https://www.solarsystemscope.com/textures/> | CC BY 4.0 | 由原始 8K 素材转制；夜景/云层/法线缩至 4K，高光缩至 2K，以控制运行时显存 |
| 火星表面 8K 贴图（`web/src/assets/textures/mars8k.webp`）、月球贴图等（`web/src/assets/textures/`） | Solar System Scope | CC BY 4.0 | 沿用原项目贴图，转制为 WebP |

### 卡片照片与概念图

| 文件 | 内容 | 来源 / 署名 | 使用说明 |
| --- | --- | --- | --- |
| `recovery-lz1.jpg` | 2015-12-21 猎鹰 9 号一级助推器停在 LZ-1 | SpaceX 摄影，经 Space.com 图集转载 | 版权归 SpaceX；对外发布前请确认图片使用许可 |
| `falcon-heavy-liftoff.jpg` | 2018-02-06 重型猎鹰从 39A 升空 | NASA/Kennedy Space Center，编号 `KSC-20180206-PH_KLS02_0044` | 公有领域（NASA Media Usage Guidelines，不得暗示 NASA 背书） |
| `starman-roadster.jpg` | Starman 坐在红色 Roadster 驾驶位，地球在身后 | SpaceX 摄影，经 Space.com 图集转载 | 版权归 SpaceX；对外发布前请确认图片使用许可 |
| `starlink-stack.jpg` | 2019-05 整流罩内 60 颗星链卫星堆叠 | SpaceX 摄影，经 Space.com 图集转载 | 版权归 SpaceX；对外发布前请确认图片使用许可 |
| `starmind-hero.webp` | Starmind AI1 概念渲染 | SpaceX 官方概念渲染，经公开媒体转载 | 仅作概念参考；对外发布前请确认图片使用许可 |
| `mars-base-concept.jpg` | 火星基地概念图 | NASA/JPL-Caltech，编号 `PIA23302` | 公有领域（NASA/JPL Image Use Policy） |

### 背景音乐

| 文件 | 使用场景 | 说明 |
| --- | --- | --- |
| `web/src/audio/Beyond the Event Horizon.mp3` | SpaceX Moments | 由项目提供；对外发布前请确认曲目授权 |
| `web/src/audio/Beyond the Event Horizon - Mars.mp3` | 向火星出发 | 由项目提供；对外发布前请确认曲目授权 |

## 阿波罗十一号 / 向火星出发 场景素材

### 3D 模型（Sketchfab · CC Attribution）

以下模型均来自 Sketchfab，采用 CC BY 许可（<https://creativecommons.org/licenses/by/4.0/>）；为适配场景做了分件、比例归一、材质与贴图调整，并统一进行 Meshopt 几何压缩与贴图 WebP 转换，具体见备注。

| 素材 | 文件 | 作者 | 许可 | 本项目的修改 |
| --- | --- | --- | --- | --- |
| Saturn V（分级版） | `static/models/saturn-v-staged.glb` | devPilot0615 | CC BY | 重新分组为 S-IC / S-II / S-IVB 三级，复位原模型偏移的级间段与仪器舱，按米制缩放并与 KSP 飞船/逃逸塔拼接，压低金属度与提高粗糙度适配无环境贴图场景 |
| Apollo CM / SM / LES（KSP） | `static/models/apollo-cm.glb`、`apollo-sm.glb`、`apollo-les.glb` | hl_models | CC BY | 指令舱与服务舱按真实直径归一后叠放并整体缩放到 11.3 m 总长；逃逸塔按箭体直径等比缩放；压低金属度、提高粗糙度 |
| Long March 5 | `static/models/long-march-5.glb` | andertan | CC BY | 按三角形质心与到助推器轴线距离拆分为芯一级、四枚助推器、上面级与左右两片整流罩；按真实 57 m 总高缩放；压低金属度、提高粗糙度 |
| 祝融号火星车 | `static/models/zhurong-rover.glb` | Da-Hei-Niu-Elvis | CC BY | 按真实尺寸放大 1.8 倍（约 3.15×1.85×2.58 m），居中并落到底面，压低金属度、提高粗糙度 |

### 程序化建模与既有模型

- **天问一号着陆平台（细化版）**：未使用第三方模型，为本项目依据 CNSA 公开着陆影像原创的程序化几何（六边形平台、四条 A 字着陆腿与蜂窝缓冲足垫、双平行桁架坡道、甲板设备与国旗贴图）；除剧场场景外也在模型展厅作为独立展品展出。
- **登月舱**：沿用 NASA 3D Resources 的 Apollo Lunar Module 模型（`static/models/apollo-lunar-module.glb`，NASA 公有领域），按高度拆分为下降级与上升级。
- **登月舱适配段（SLA）四片弧面、天问一号环绕器、进入段气动外壳、火焰与路径线**：为本项目原创的程序化几何与特效；其中天问一号环绕器也在模型展厅作为独立展品展出。

## 二战经典场景 · 中途岛海战（Battle of Midway）

原三个程序化二战场景已移除。当前仅启用「中途岛海战」场景，全部 3D 模型来自 Sketchfab 与 3D Warehouse 的免费授权模型，均已转换为 GLB、几何 Meshopt 压缩、按 1 单位 ≈ 10 米归一尺度并调整材质配色后放入 `static/models/midway/`。应用内不叠加水印，署名统一收录于本文件。

模型分为两档画质：**场景 / 卡片 LOD** 放在 `static/models/midway/`（贴图 ≤1024、适度减面，保证演示流畅）；**展厅高清版** 放在 `static/models/midway/hd/`（贴图 ≤2048、保留完整或接近完整的几何，仅在模型展厅 `/#/showroom` 加载）。目前赤城、大黄蜂提供展厅高清版，其余舰机两档共用同一文件。

### 3D 模型（Sketchfab）

| 素材 | 文件 | 作者 | 来源 | 许可 | 本项目的修改 |
| --- | --- | --- | --- | --- | --- |
| CV-6 USS Enterprise (War Thunder) | `enterprise.glb` | KojfDiscord | <https://sketchfab.com/3d-models/cv-6-uss-enterprise-war-thunder-dccd1e9ba04b47218aa958c53c34151c> | CC BY 4.0 | OBJ→GLB，贴图 1024 WebP，减面 28%，Meshopt 压缩，舰艏/吃水线归一 |
| U.S. Navy Aircraft Carrier USS Hornet (CV-8) | `hd/hornet.glb`（展厅 HD）、`hornet.glb`（场景 LOD） | 全斗焕（Sketchfab: lxyun_2） | <https://sketchfab.com/3d-models/u-s-navy-aircraft-carrier-uss-hornet-cv-8-858bbf73170b47ccb26407ee86d7fa81> | CC BY 4.0 | FBX→GLB（转换时重映射贴图路径与材质）；隐藏/移除 9 个重复的 `wing_l*` 节点；展厅 HD 保留 347,401 三角面的完整舰体与 2048 WebP 贴图；场景/卡片 LOD 减面至 170,909 三角面（49.2%）、1024 WebP 贴图；两档均 Meshopt 压缩、合并同材质绘制批次并做舰艏/吃水线归一 |
| CV IJN Hiryu (War Thunder) | `hiryu.glb` | KojfDiscord | <https://sketchfab.com/3d-models/cv-ijn-hiryu-war-thunder-e12cad9eb1614cf9a87ee0651d0ebe72> | CC BY 4.0 | OBJ→GLB，贴图 1024 WebP，减面，Meshopt 压缩，材质粗糙度整理 |
| CV IJN Soryu (War Thunder) | `soryu.glb` | KojfDiscord | <https://sketchfab.com/3d-models/cv-ijn-soryu-war-thunder-3ce90529c33149f6a321d8dadffc0b2c> | CC BY 4.0 | OBJ→GLB，贴图 1024 WebP，Meshopt 压缩，舰艏/吃水线归一（替换了原选定的 42manako DAE 模型：该文件仅含 SketchUp 边线与甲板贴片，缺少可渲染船体） |
| Douglas SBD Dauntless — 2106 | `sbd.glb` | mgg8 | <https://sketchfab.com/3d-models/douglas-sbd-dauntless-2106-85bce7afc5f04c049f5eed527ca54401> | CC0 公有领域 | 原样保留几何，贴图 1024 WebP、Meshopt 压缩、机头/机长归一 |
| Mitsubishi A6M2 ZERO - zeke | `zero.glb` | Savinien B. | <https://sketchfab.com/3d-models/mitsubishi-a6m2-zero-zeke-d701787b75fa4c979792b0c0c14221e2> | CC BY 4.0 | FBX→GLB，按材质名重挂贴图，减面，贴图 1024 WebP，Meshopt 压缩 |
| Douglas TBD Devastator | `tbd.glb` | helijah | <https://sketchfab.com/3d-models/douglas-tbd-devastator-5e8ae7e285d74f59b77fcbbd6a351f96> | CC BY 4.0 | OBJ→GLB，减面至约 12%，贴图 1024 WebP，Meshopt 压缩，机头/机长归一 |
| Nakajima B5N "Kate" | `kate.glb` | helijah | <https://sketchfab.com/3d-models/nakajima-b5n-kate-030b98bbffd6481ebc86f6133e42ebcd> | CC BY 4.0 | 高清重制：OBJ→GLB，保留约 30% 三角面（90,752 面）与 23 张原始贴图（主贴图 1024 WebP q85），Meshopt 压缩，机头/机长归一；旧版仅保留 12% 面数 |
| Aichi D3A "Val" | `val.glb` | helijah | <https://sketchfab.com/3d-models/aichi-d3a-val-6f47d38de28b4a879481850b68bca501> | CC BY 4.0 | OBJ→GLB，减面至约 12%，贴图 1024 WebP，Meshopt 压缩，机头/机长归一 |
| Grumman F4F Wildcat Airplane | `wildcat.glb` | Kohl 3D | <https://sketchfab.com/3d-models/grumman-f4f-wildcat-airplane-ac26b8bf6be44ba7b903ca7fbdedf7e4> | CC BY 4.0 | RAR 内 FBX→GLB，按材质名重挂 albedo/normal/roughness/metallic 贴图，移除顶点量纲异常的螺旋桨网格，贴图 1024 WebP，Meshopt 压缩 |
| Pby | `pby5.glb` | manilov.ap | <https://sketchfab.com/3d-models/pby-f6014246a64c40e99b70f6fc406afa4d> | CC BY 4.0 | 解压并解析 WRL→GLB，去掉天空背景节点，贴图 1024 WebP，Meshopt 压缩，降低蓝色饱和度接近蓝灰涂装 |
| IJN Musashi (War Thunder) Spearhead | `yamato.glb` | KojfDiscord | <https://sketchfab.com/3d-models/ijn-musashi-war-thunder-spearhead-89ef8ecab2ba47d0b0676044d45bbde0> | CC BY 4.0 | 用作序幕的大和级代表舰（武藏与大和 1942 年外观基本一致）；OBJ→GLB，按位置焊接后减面至约 5.5 万三角面，贴图 512 WebP，Meshopt 压缩，舰艏/吃水线归一 |
| IJN Nagato (War Thunder) Spearhead | `nagato.glb` | KojfDiscord | <https://sketchfab.com/3d-models/ijn-nagato-war-thunder-spearhead-72d62280a7da4e8c88f1d34431eb379e> | CC BY 4.0 | OBJ→GLB，减面至约 8.6 万三角面，贴图 512 WebP，Meshopt 压缩，舰艏/吃水线归一 |
| IJN Haruna (War Thunder) | `haruna.glb` | KojfDiscord | <https://sketchfab.com/3d-models/ijn-haruna-war-thunder-c0ee08f6f8ff4e38beec19100a603128> | CC BY 4.0 | OBJ→GLB，减面，贴图 512 WebP，Meshopt 压缩，舰艏/吃水线归一 |
| IJN Tone War Thunder | `tone.glb` | Jimphf | <https://sketchfab.com/3d-models/ijn-tone-war-thunder-41e7ee84be564e1bb263b6e96a57c774> | CC BY 4.0 | 利根号；同型舰筑摩（Chikuma）在场景中以同一模型二次实例化表示；OBJ→GLB，减面至约 6.3 万三角面，贴图 512 WebP，Meshopt 压缩 |
| IJN Isuzu (War Thunder) | `isuzu.glb` | KojfDiscord | <https://sketchfab.com/3d-models/ijn-isuzu-war-thunder-8d7ac68588304d909d32c2e18dfa51ee> | CC BY 4.0 | 作为长良级轻巡洋舰（长良 / 神通 / 由良）的同级代表；OBJ→GLB，减面至约 2.7 万三角面，贴图 512 WebP，Meshopt 压缩 |
| IJN Kagero (War Thunder) Ninth Wave | `kagero.glb` | KojfDiscord | <https://sketchfab.com/3d-models/ijn-kagero-war-thunder-ninth-wave-d1910ea8a49e4148b1df09750eaaf6f2> | CC BY 4.0 | 作为机动部队阳炎级驱逐舰的代表；OBJ→GLB，减面，贴图 512 WebP，Meshopt 压缩 |
| CVL IJN Ryujo (War Thunder) | `ryujo.glb` | KojfDiscord | <https://sketchfab.com/3d-models/cvl-ijn-ryujo-war-thunder-93004dd46cc5453f85966d0b03e1b782> | CC BY 4.0 | 北方部队轻型航母；OBJ→GLB，Meshopt 压缩，贴图 512 WebP，舰艏/吃水线归一 |
| Japanese Aircraft Carrier Hōshō | `hosho.glb` | kriss50 | <https://sketchfab.com/3d-models/japanese-aircraft-carrier-hosho-86d7cfdf955a44ebb033d4b5188f2f22> | CC BY 4.0 | 主力部队轻型航母；原下载包不含贴图（仅纯白顶点色），本项目运行时按 IJN 涂装逐三角写入顶点色（舰体与上层建筑日军灰、木甲板、水线下舰底红）并叠加程序化飞行甲板贴图（木纹、白色中线、艏部日之丸）；Meshopt 压缩，舰艏/吃水线归一 |
| USS Portland (War Thunder) | `portland.glb` | KojfDiscord | <https://sketchfab.com/3d-models/uss-portland-war-thunder-6bb1df7b80254f2ab4b724eca88096a2> | CC BY 4.0 | 第17特混舰队重巡洋舰（真实参战）；OBJ→GLB，减面，贴图 512 WebP，Meshopt 压缩，舰艏/吃水线归一 |
| USS Pensacola (War Thunder) | `pensacola.glb` | KojfDiscord | <https://sketchfab.com/3d-models/uss-pensacola-war-thunder-68f0558bc6914aba867bac7437c7b3e4> | CC BY 4.0 | 第16特混舰队重巡洋舰（真实参战）；OBJ→GLB，减面，贴图 512 WebP，Meshopt 压缩，舰艏/吃水线归一 |
| USS New Orleans (War Thunder) | `neworleans.glb` | KojfDiscord | <https://sketchfab.com/3d-models/uss-new-orleans-war-thunder-a6158d75f7d945d58a227252358f3196> | CC BY 4.0 | 第16特混舰队重巡洋舰（真实参战）；场景中二次实例化代表同级舰明尼阿波利斯、阿斯托利亚；OBJ→GLB，减面至约 6.3 万三角面，贴图 512 WebP，Meshopt 压缩 |
| USS Atlanta (War Thunder) | `atlanta.glb` | KojfDiscord | <https://sketchfab.com/3d-models/uss-atlanta-war-thunder-e2b7dbc5fe414c5e88fa947bbedc7ad9> | CC BY 4.0 | 第16特混舰队轻巡洋舰（真实参战）；OBJ→GLB，减面，贴图 512 WebP，Meshopt 压缩，舰艏/吃水线归一 |
| USS Porter (War Thunder) | `porter.glb` | KojfDiscord | <https://sketchfab.com/3d-models/uss-porter-war-thunder-5590bc807d534f708e91700fcacbb027> | CC BY 4.0 | 波特级驱逐舰；同型舰菲尔普斯（DD-360）、巴奇（DD-363）均参加中途岛海战，场景中多次实例化代表美军护航驱逐舰；OBJ→GLB，减面，贴图 512 WebP，Meshopt 压缩 |
| Brewster F2A-3 Buffalo (War Thunder) | `buffalo.glb` | KojfDiscord | <https://sketchfab.com/3d-models/f2a-3-buffalo-war-thunder-af9bf718b6ef46648f9e544bf3cb91b9> | CC BY 4.0 | 中途岛岸基航空兵 VMF-221 的 F2A-3 水牛战斗机；OBJ→GLB，贴图 1024 WebP，Meshopt 压缩（约 4.55 万三角面），机头/机长归一（0.81 单位≈8.1 m） |
| Grumman TBF-1C Avenger (Custom Payload) (War Thunder) | `avenger.glb` | KojfDiscord | <https://sketchfab.com/3d-models/tbf-1c-avenger-custom-payload-war-thunder-d7bbf1ce841c49e2aee714ec21f37805> | CC BY 4.0 | 作为中途岛海军 TBF-1 复仇者分队代表（TBF-1C 为同族后续型）；OBJ→GLB，减面至约 18%（约 4.64 万三角面），贴图 1024 WebP，Meshopt 压缩，机头/机长归一（1.22 单位≈12.2 m）；保留透明座舱材质 |
| Boeing B-17 Flying Fortress | `b17e.glb` | helijah | <https://sketchfab.com/3d-models/boeing-b-17-flying-fortress-927f07f6ddcf470ab0387ce5829024d5> | CC BY 4.0 | 高清重制，作为中途岛陆航 B-17E/F 空中堡垒代表（模型为早期型 B-17，无下颌炮塔，外形接近 B-17E/F）；OBJ/MTL→GLB，保留 26 张原始蒙皮/仪表贴图（主贴图 1024，WebP q85），由 76.5 万三角面减至约 13.5 万面，Meshopt 压缩，机头/机长归一（2.27 单位≈22.7 m） |
| Martin B-26G Marauder — 43-34581 | `b26.glb` | mgg8 | <https://sketchfab.com/3d-models/martin-b-26g-marauder-43-34581-ec9cd1afbdab41c7a080d32f28a76a77> | CC0 1.0 | 高清重制，作为中途岛陆航 B-26 掠夺者代表（模型为 B-26G 43-34581，与 B-26/B-26B 同族）；保留原生 2048 宽彩色/法线贴图并转 WebP（18 张），由 19.3 万面减至约 10.6 万面，Meshopt 压缩，机头/机长归一（1.78 单位≈17.8 m） |

### 3D 模型（Sketchfab · 展厅高清模型，含非商业许可）

> **发布前需确认**：赤城高清模型采用 CC BY-NC-SA 4.0（署名—非商业性使用—相同方式共享）。若站点正式上线涉及商业或付费运营，需取得作者授权、改用可商用模型，或临时用场景版旧许可模型替换。

| 素材 | 文件 | 作者 | 来源 | 许可 | 本项目的修改 |
| --- | --- | --- | --- | --- | --- |
| IJN Aircraft Carrier Akagi "赤城" (1942) | `hd/akagi.glb`（展厅 HD）、`akagi.glb`（场景 LOD） | 全斗焕（Sketchfab: lxyun_2） | <https://sketchfab.com/3d-models/ijn-aircraft-carrier-akagi-1942-ee55fa5447e54b85874cd341da494e3d> | CC BY-NC-SA 4.0（<https://creativecommons.org/licenses/by-nc-sa/4.0/>） | FBX→GLB（转换时重映射贴图路径与材质）；清理空节点与未引用贴图；展厅 HD 保留 247,577 三角面的完整舰体与 2048 WebP 贴图；场景/卡片 LOD 减面至 132,584 三角面（53.6%）、1024 WebP 贴图；两档均 Meshopt 压缩、合并同材质绘制批次并做舰艏/吃水线归一。替换了原 3DW KUCHIRI55 低模 |

### 3D 模型（3D Warehouse · SketchUp）

以下模型来自 SketchUp 3D Warehouse，按 3D Warehouse 通用模型许可（General Model License）免费使用；本项目仅使用其中的舰船本体并重新着色、压缩。

| 素材 | 文件 | 作者 | 来源 | 许可 | 本项目的修改 |
| --- | --- | --- | --- | --- | --- |
| WWII IJN CV Kaga with Battleship Yamashiro | `kaga.glb` | Nikos D | <https://3dwarehouse.sketchup.com/model/887dc65b-3c80-41ab-8f2a-6707b3364855/WW2-JAPANESE-IMPERIAL-NAVY-IJN-CV-KAGA-AIRCRATCARRIER-WITH-BATTLESHIP-YAMASHIRO-BB> | 3D Warehouse General Model License | 从 4.12M 三角面的整场景中裁剪出加贺号航母分支，去除山城号战列舰、约 20 架舰载机、烟雾与场景装饰；减面至约 18%，压暗浅色船体，贴图 1024 WebP，Meshopt 压缩 |
| USS Yorktown (CV-5) | `yorktown.glb` | Sea Cadets | <https://3dwarehouse.sketchup.com/model/85e85fc7-6088-472c-aac1-f6523b77a046/USS-Yorktown> | 3D Warehouse General Model License | 白色船体重着色为蓝灰涂装、红色船底压暗、木甲板贴图调暖；贴图 1024 WebP，Meshopt 压缩 |

### 程序化内容

- 海面采用 three.js 官方 `Water` 插件（three.js MIT License，<https://threejs.org/docs/pages/Water.html>）；其法线贴图 `web/src/assets/ww2/waternormals.jpg` 为本项目用正弦波叠加脚本生成的 512×512 可平铺切线空间法线贴图，不含第三方素材。
- 天空渐变着色器、云层、光照、爆炸 / 黑烟 / 水柱 / 高射炮烟团粒子、舰尾航迹贴图、中途岛环礁远景均为本项目原创程序化内容。
- 首页海报 `web/src/assets/ww2/midway.jpg` 为本项目在应用内渲染的第五幕画面截图（包含上述第三方舰机模型），不是第三方图片。
- 3D 场景画面不包含历史照片或第三方音频；资料卡使用的历史照片见下节，沿用全局背景音乐（见上文版权说明）。

### 资料卡历史照片（Wikimedia Commons）

以下照片用于序幕与六幕左右双卡（与暂停目标小窗无直接关系），由 Wikimedia Commons 缩至宽 720px 并转 WebP 放入 `web/src/assets/ww2/`；均为公有领域（PD）或 CC0，可自由使用。白宫/军方等官方照片不代表其对本项目的认可。

| 文件 | 内容 | Commons 来源（文件名） | 状态 / 署名 |
| --- | --- | --- | --- |
| `nimitz.webp` | 切斯特·尼米兹上将肖像 | `File:Chester Nimitz as CNO (cropped).jpg` | 公有领域（U.S. Navy） |
| `yamamoto.webp` | 山本五十六大将肖像 | `File:Portrait of Yamamoto Isoroku (cropped).jpg` | 公有领域（日本） |
| `yamato.webp` | 大和号战列舰试航 | `File:Yamato during Trial Service.jpg` | 公有领域（日本帝国海军） |
| `fletcher.webp` | 弗兰克·弗莱彻少将肖像 | `File:Frank Jack Fletcher-g14193.jpg` | 公有领域（U.S. Navy） |
| `spruance.webp` | 雷蒙德·斯普鲁恩斯少将肖像 | `File:Ray Spruance.jpg` | 公有领域（U.S. Navy） |
| `nagumo.webp` | 南云忠一中将肖像 | `File:Chuichi Nagumo.jpg` | 公有领域（日本） |
| `yamaguchi.webp` | 山口多闻少将肖像 | `File:TamonYamaguchi.jpg` | 公有领域（日本） |
| `akagi.webp` | 1942 年 4 月赤城号飞行甲板 | `File:AkagiDeckApril42.jpg` | 公有领域（日本帝国海军） |
| `kaga.webp` | 加贺号航空母舰 | `File:Japanese Navy Aircraft Carrier Kaga.jpg` | 公有领域（日本帝国海军） |
| `soryu.webp` | 苍龙号航空母舰（1938） | `File:Japanese aircraft carrier Soryu 1938.jpg` | 公有领域（日本帝国海军） |
| `hiryu.webp` | 飞龙号航空母舰（1939） | `File:Japanese aircraft carrier Hiryu 1939.jpg` | 公有领域（日本帝国海军） |
| `enterprise.webp` | 企业号航空母舰（1939 年 4 月） | `File:USS Enterprise (April 1939).jpg` | 公有领域（U.S. Navy） |
| `hornet.webp` | 大黄蜂号驶离汉普顿锚地（1941-10） | `File:USS Hornet (CV-8) underway in Hampton Roads on 27 October 1941.jpg` | 公有领域（U.S. Navy） |
| `yorktown.webp` | 中途岛海战中的约克城号（1942） | `File:USS Yorktown (CV-5) underway at Midway 1942.jpg` | 公有领域（U.S. Navy） |
| `pby.webp` | PBY-5A 卡特琳娜（VP-61，1943） | `File:PBY-5A VP-61 Aleutians Mar 1943.jpg` | 公有领域（U.S. Navy） |
| `zero.webp` | 赤城号零式舰战（1941-12） | `File:Zero Akagi Dec1941.jpg` | 公有领域（日本帝国海军） |
| `wildcat.webp` | VF-5 的 F4F-3 野猫编队（约 1941） | `File:F4F-3 Wildcats of VF-5 in flight c1941.jpg` | 公有领域（U.S. Navy） |
| `kate.webp` | 九七舰攻 B5N2 飞越希卡姆机场（1941-12） | `File:B5N2 Bomber "Kate" Over Hickam Field full.jpg` | CC0（日本帝国海军） |
| `tbd.webp` | VT-3 的 TBD-1 毁灭者（1942-06-04） | `File:Douglas TBD-1 Devastator of VT-3 in flight on 4 June 1942 (80-G-21668).jpg` | 公有领域（U.S. Navy） |
| `sbd.webp` | SBD 无畏投弹（约 1942） | `File:Douglas SBD Dauntless dropping a bomb, circa in 1942.jpg` | 公有领域（U.S. Navy） |
| `b26-midway.webp` | 默里中尉的 B-26 机组与座机（中途岛，1942-06） | `File:Crew of Lt. James Muri with Martin B-26 Marauder at Midway in June 1942.jpg` | 公有领域（U.S. Army Air Forces） |

### 许可文本链接

- CC BY 4.0：<https://creativecommons.org/licenses/by/4.0/>
- CC0 1.0：<https://creativecommons.org/publicdomain/zero/1.0/>
- 3D Warehouse General Model License：<https://www.sketchup.com/license/c/3d-warehouse-general-model-license>

## 既有素材与依赖

- 原项目（openspace-explorer）的航天模型、贴图与音频署名见 `web/src/assets/ATTRIBUTION.txt`。
- 运行时依赖 Three.js（MIT License，<https://threejs.org/>）。
- 模型优化工具 glTF-Transform（MIT License，<https://gltf-transform.dev/>），仅在构建前处理素材，不进入运行时。
- 旧的阿耳忒弥斯备用场景包及其素材未导入本项目。
