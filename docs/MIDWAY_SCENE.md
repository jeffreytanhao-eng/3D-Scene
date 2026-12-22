# 中途岛海战场景专章（`packs/midway`）

> 文案与时间线的**唯一事实来源**是 `web/src/packs/midway/timeline.ts` 与 `card.ts`；模型与目标详情来源是 `models.ts` / `targets.ts`。本文记录设计意图、节奏、3D 实现细节与修改入口。

## 1. 场景概览

- 场景包 id：`midway`；`order: 10`；主题色 `#d9a45b`；背景音 `ambient`（序幕步骤通过 `audio.stepTracks.prologue` 切换为专属曲《The Storm Is Coming》）；`end: { keepAnimating: true, freeLook: true }`；结束自由观察缩放 3–140。
- 共 **6 个分镜步骤**（序幕 + 五幕），总时长 **430.5 秒（7 分 10.5 秒）**；中英双语字幕/旁白/卡片/目标详情。
- 资料卡：`DualCardSpec` 左美（蓝 `tone: 'us'`）右日（红 `tone: 'ijn'`）并排对比；双卡展示双方指挥官 `crew` 肖像或历史名 `photo`，**不再内嵌 3D 模型**；大屏时左右分列屏幕两侧，≤1000px 停靠右上并排面板，≤700px 折叠为底部抽屉。序幕同一幕内再按进度切换五组阶段卡（含基础卡共六组）。
- 3D 模型：31 个 GLB（7 艘航母 + 13 个其他舰艇模型 + 11 种飞机），全部归一为 1 单位≈10 米、舰艏/机头朝 +Z；四件新增岸基飞机（水牛、复仇者、B-17E、B-26）同时收录进模型展厅。
- 暂停点选：58 个目标（7 航母 + 23 其他舰艇 + 16 驱逐舰 + 11 机型 + 中途岛机场），点选后弹出目标小窗（3D 预览 + 简介 + 参数）。

## 2. 分镜节奏总表

| 步骤 id | 幕名（标题） | 时长 | 配色 `PALETTES` | 字幕段数 | 双卡（左 / 右） |
| --- | --- | --- | --- | --- | --- |
| `prologue` | 序幕 · 山雨欲来 | 228s | `prologue` 晨曦 | 19 | 尼米兹 / 山本五十六（基础卡）→ 24/228：美军三艘航母 / 山本主力舰队 → 48/228：美军三艘航母 / 南云机动部队 → 96/228：中途岛岸基航空兵 / 日军第一攻击波 → 144/228：第16·第17特混舰队 / 南云编队 → 192/228：弗莱彻与斯普鲁恩斯 / 南云忠一与山口多闻 |
| `prelude` | 第一幕 · 战前设伏与拂晓发现 | 40s | 暮色 `prelude`（0–10s）→ 拂晓橙 `contact`（10–40s，幕内切换） | 8 | 企业号（`enterprise`） / 赤城（`akagi`）（基础卡）→ 0.4：PBY-5（`pby`） / 零式舰战 A6M2（`zero`） |
| `firstWave` | 第二幕 · 空袭中途岛与换装两难 | 40s | `firstWave` 上午蓝 | 8 | F4F 野猫（`wildcat`） / 九七舰攻 B5N2（`kate`）（基础卡）→ 0.375：野猫 / 赤城·换装两难 → 0.75：B-17E 与 B-26 岸基轰炸机（`b17e`/`b26`） / 赤城·换装两难 |
| `torpedo` | 第三幕 · 鱼雷机悲歌 | 35s | `torpedo` 白天 | 5 | TBD-1 毁灭者（`tbd`） / 零式舰战 A6M2（`zero`） |
| `dive` | 第四幕 · 俯冲五分钟 | 42.5s | `dive` 正午 | 6 | SBD 无畏（`sbd`） / 苍龙（`soryu`） |
| `endgame` | 第五幕 · 飞龙反击与终局 | 45s | `endgame` 午后暖 | 6 | 约克城（`yorktown`） / 飞龙（`hiryu`） |

> 史诗文案（字幕、引文、参数、旁白全文）见 `timeline.ts` 与 `card.ts`，改字直接改这两处；幕内 `p = spent / 时长` 的镜头阈值见第 4 节。

## 3. 序幕五段（228 秒，每条字幕 12 秒，按史实分组）

序幕在一个导演步骤内通过 `updatePrologue(p)` 的**确定性模式比较**切换编队与镜头（不是一次性标记，暂停/续播/重看都能对齐）：

| 时间（p 区间） | 画面 / 镜头 | 编队模式 | 零战直卫 | 双卡 |
| --- | --- | --- | --- | --- |
| 0–48s（`p < 48/228`，4 条字幕） | MI 作战与山本决心；低角度贴近大和号横移，再拉远交代长门、陆奥、凤翔与警戒圈 | `ijnMain`（山本主力） | 隐藏（序幕无空中飞机） | 基础卡（0–24s）：尼米兹 / 山本五十六；24s 起：美军三艘航母 / 山本主力舰队 |
| 48–96s（`48/228 ≤ p < 96/228`，4 条字幕） | 镜头环绕南云机动部队四航母箱形队与 11 驱警戒圈（无空中飞机） | `ijnKido` | 隐藏（序幕无空中飞机） | 48s 起：美军三艘航母 / 南云机动部队 |
| 96–144s（`96/228 ≤ p < 144/228`，4 条字幕） | 放大重建的中途岛东岛机场与环岛林地：高空俯瞰全岛（扩大岛形、成片树林、收缩后的三跑道机场、机库、营房、油库、防空阵地与海岸棕榈）→ 东南机坪 F4F/F2A → 水上飞机坡道 PBY → 东机坪 SBD/TBF → 西机坪 B-17E/B-26；四条字幕均对应停放机群，所有飞机停在机场 | `midway`（东岛机场，舰船全部隐藏） | 隐藏 | 96s 起：中途岛岸基航空兵 / 日军第一攻击波 |
| 144–192s（`144/228 ≤ p < 192/228`，4 条字幕） | 美军第16特混舰队（企业、大黄蜂 + 护航群，舰艇间距拉开约 1.5 倍）→ 横移至第17特混舰队（约克城 + 护航群）；镜头同步拉远以适应新编队 | `usFleet` | 隐藏 | 144s 起：第16·第17特混舰队 / 南云编队 |
| 192–228s（`p ≥ 192/228`，3 条字幕） | 双方指挥官：镜头拉远，把两支各自成队的美军特混舰队同框收束 | `usFleet` | 隐藏 | 192s 起：弗莱彻与斯普鲁恩斯 / 南云忠一与山口多闻 |

**编队坐标**（`applyFleetLayout(mode)`，单位≈10m，坐标为 `(x, z)`；序幕所有舰艇统一 `PROLOGUE_SHIP_YAW = 1.48` 弧度横向展开以便镜头看到侧面。间距按真实编队关系示意压缩，舰卡/字幕注明「画面间距为示意压缩」）：

- `ijnMain`（山本主力部队，第一战队大和、长门、陆奥 + 轻母凤翔 + 第三驱逐舰战队川内与警戒舰；场景中只展示 4 艘代表性驱逐舰，史实为 9 艘）：
  - 大和 `(0, -6)`（旗舰，复用武藏模型）、长门 `(42, 16)`、陆奥 `(-40, 18)`（复用长门模型）、凤翔 `(-56, -18)`（程序化精细模型，前移便于开场广角看见）、川内 `(78, -26)`（复用五十铃模型）；
  - 警戒驱逐舰：绫波 `(-102, 44)`、矶波 `(-38, 62)`、敷波 `(32, 66)`、浦波 `(96, 34)`（第十九驱逐队，复用阳炎级模型）。
- `ijnKido`（南云机动部队，19 艘 = 4 航母 + 2 战列舰 + 2 重巡 + 1 轻巡 + 11 驱逐舰；全部四艘舰队航母均在此）：
  - 航母箱形队（相距约 60–70 单位≈600–700 m）：赤城 `(-35, -28)`、加贺 `(37, -26)`、苍龙 `(-36, 32)`、飞龙 `(36, 36)`；
  - 第三战队第二小队：榛名 `(-80, -62)`、雾岛 `(82, -60)`（雾岛复用榛名模型 `haruna`）；第八战队：利根 `(-104, 6)`、筑摩 `(106, 2)`；
  - 第十驱逐舰战队旗舰长良 `(-5, -92)`（五十铃模型）＋ 11 艘阳炎级驱逐舰外圈：岚 `(-22, -112)`、萩风 `(22, -114)`、野分 `(-100, -52)`、舞风 `(103, -49)`、风云 `(-118, 22)`、卷云 `(120, 27)`、夕云 `(-102, 78)`、矶风 `(105, 84)`、浦风 `(-58, 106)`、谷风 `(61, 110)`、滨风 `(0, 124)`。
- `midway`：仅显示 `buildAirfield()` 重建的东岛机场与环礁（`scale 1`；沙滩约 228×148 单位≈2.3×1.5 km，草地约 208×128，礁盘约 308×212 单位≈3.1×2.1 km；`y=0.55`，`userData.surfaceY` 供飞机落地计算）与 22 架停放待命的岸基飞机；`updatePrologue` 隐藏第二幕环礁，`setPhase` 会重置可见性，`pickAt` 把可见机场作为 `targetId='midway'` 的拾取根。
  - **岛屿与设施**：不规则沙岛/草地/林下地被/礁盘分层（程序化 Canvas 沙地、草地与跑道贴图），岛屿面积约为旧版的 2 倍；三条相交跑道已收缩（主跑道 96×5.2，两条斜跑道 80×4.0 / 72×3.4）、停机坪收缩（36×38、30×26、26×16、16×14）、滑行道/道路、4 座机库、成排营房与附属建筑、塔台与桅杆、5 座油罐及围堰/泵房、5 处高射炮阵地、6 处环形机堡；东南岸水上飞机坡道外移至 `(66, 58)/(66, 68)`。
  - **树林**：8 片林地共 192 棵热带乔木（西北/正西/西南/北岸/东北/正东/南岸/东南，避开机场与道路），树干、主树冠与副树冠分别用 3 个 `InstancedMesh` 绘制（`canopyB` 约覆盖 72% 的树），逐实例颜色/高度/尺度随机；另有 19 棵海岸与道路棕榈、20 丛林缘灌木。
  - **全部停放，不安排起飞/滑跑/盘旋/通场**：`setupMidwayAir()` 从机群池取 3×B-17E、3×B-26、2×TBF-1、4×F4F-3、7×SBD、2×F2A-3、1×PBY，按 `Box3` 最低点落到停机坪/坡道面；`driveMidwayAir()` 只在 `midway` 模式显示并保持静止位置/朝向（B-17E/B-26 在西侧机坪，F4F/SBD/TBF 在东侧机坪，F4F/F2A/SBD 在东南机坪，PBY 在新坡道 `(66, 57)` 旁）。
- `usFleet`（两支特混舰队分列左右，中心相距约 172 单位≈1.7 km，最内侧护航舰之间留出约 0.7 km 开阔水域；舰艇相对距离较旧版整体拉开约 1.5 倍）：
  - 第16特混舰队（中心约 `(-82, 30)`）：企业 `(-121, -9)`（主舰 `ships`）、大黄蜂 `(-42, 57)`（模型在 `fleet`，两艘航母相距约 103 单位≈1.0 km）、新奥尔良 `(-151, 6)`、明尼阿波利斯 `(-136, 123)`、彭萨科拉 `(-76, -54)`、亚特兰大 `(-13, 30)`、菲尔普斯 `(-147, 75)`、沃登 `(-52, -75)`、巴尔奇 `(-12, 105)`、波特 `(-97, 144)`；
  - 第17特混舰队（中心约 `(90, 40)`）：约克城 `(90, 40)`、波特兰 `(30, -23)`、阿斯托利亚 `(144, -23)`、哈曼 `(45, 103)`、休斯 `(138, 109)`（护航舰距约克城约 77–87 单位≈0.8 km）。
- 近藤攻略部队与细萱北方部队按史实不在机动部队内，场景中不与南云编队混放；相关舰艇留在 `FLEET_EXTRAS` 供模型/目标数据与展厅使用。

**零战直卫**：`spawnGuards()` 仍会从对象池取 3 架零式并生成 `setupKidoCap()` 的 4 组三机编队（每组 1 架长机 + 2 架左右僚机，共 12 架，位于东南 `(36, 48)`、西南 `(-38, 46)`、东北 `(34, -16)`、西北 `(-36, -20)` 四个方位）；但 **序幕全程将其隐藏**（`g.obj.visible = false`、`driveKidoCap(..., false)`），序幕不出现任何空中飞机。正片各幕沿用同一对象池渲染零战直卫/护航编队（需要时调用 `driveGuards` / `driveKidoCap(..., true)`）。镜头用 `rangeCam(p, a, b, keys)` 按 0–1 子区间插值。

**序幕镜头编排**：四段编队模式切换点（0/48/96/144/192s）与换幕通过 `cameraCut` 硬切；前 144 秒以 `Yamato`/航母箱形队/扩大后的东岛机场与树林为中心分别取景，东岛段按字幕节点推进（全岛俯瞰 `pos [154, 88, 206]` → 东南机坪战斗机 → PBY 新坡道（约 `[78, 7.5, 80]` 看向 `[65, 1.2, 57]`）→ 东机坪舰载机 → 西机坪陆航轰炸机 → 拉远 `[-106, 50, 160]`）；`usFleet` 段（144–192s）为容纳拉开后的编队，镜头同步拉远（`[ -48, 58, 188]` → `[0, 150, 365]` → `[158, 54, 200]`），先贴近 TF16、拉高俯瞰两队之间洋面并推向约克城；192–228s 低位拉远至 `[-8, 112, 422]` 使两支舰队同框；序幕全程播放专属曲《The Storm Is Coming》，进入第一幕时切换回 `ambient`。

## 4. 各幕画面与实现要点（`scene.ts`）

所有幕通用的每帧流程：优先用导演机通过 `setProgress(progress)` 注入的真实进度反算 `spent = progress × 时长`（无注入时退回 `spent += min(dt, 0.25)`）→ `p = clamp01(spent / 时长)` → `stage.update` / `fx.update` → `updateShips`（侧倾/下沉/起火粒子）→ `updateIsland` → `updateAct`。双卡改到大屏左右两缘后，已移除旧版单侧卡的 `shiftFraming()`，画面主体直接构图中置。

| 步骤 | `p` 驱动的画面要点（`updateXxx`） |
| --- | --- |
| `prologue` | 见第 3 节：`ijnMain`（0–48s）/ `ijnKido`（48–96s）/ `midway`（96–144s）/ `usFleet`（144–228s）四种模式与镜头，`setShipDamage` 无；`driveMidwayAir` 只显示/隐藏停放在东岛机场的岸基机群（无起飞、滑跑、盘旋或通场）；序幕中 `spawnGuards()` 直卫与 `driveKidoCap()` 护航零战均隐藏，不显示任何空中飞机。 |
| `prelude` | 40s 幕内三段（按 `p` 阈值硬切镜头）：0–10s（`p < 0.25`）暮色中镜头环绕三艘美军航母会合设伏；10–15s（`0.25 ≤ p < 0.375`）切至日军机动部队，零战直卫盘旋，南云尚不知美军航母在附近；15–40s（`p ≥ 0.375`）切到 `contact` 拂晓配色，PBY 贴海面搜索并飞越舰队（PBY 同时是点选目标），05:34 发现敌舰，零战拦截机升空；末段镜头拉高俯瞰机动部队与直卫。日军侦察机未先发现美航母由字幕说明，此幕不出现换装情节。 |
| `firstWave` | 40s 幕内三段：0–15s（`p < 0.375`）九七舰攻、九九舰爆、零战从机动部队起飞、空袭中途岛，VMF-221 野猫拦截（按段内进度 `pa` 0.54–0.975），`bombTimes` 依次爆炸并点亮环礁油库/机库火光与持续冒烟；15–30s（`0.375 ≤ p < 0.75`）镜头绕赤城/加贺等航母横移，零战直卫盘旋，对应友永 07:00 请求再攻、南云下令换装、07:28 利根 4 号机报告与两难；30–40s（`p ≥ 0.75`）陆航反击：3 架 B-26 低空突击、3 架 B-17E 高空轰炸依次掠过舰队，高射炮火与近失弹水柱，未直接命中。 |
| `torpedo` | 多支 TBD 中队分波低空进入（机群池 8 架循环/多批），零式从高空俯冲扫射；高射炮火与近失弹水柱（`splash`）；幸存 TBD 投雷留下两条鱼雷航迹直扑日舰；旁白/字幕交代 41 架出击、6 架返航、未中一雷；镜头贴着主角 TBD 低空飞行，末段拉高俯瞰舰队与水柱。 |
| `dive` | SBD 编队从高空（约 70°）俯冲：10:22 赤城起火、加贺连中数弹、苍龙甲板被贯穿（`setShipDamage` 触发 roll/sink/burn 平滑过渡与持续黑烟/火焰粒子）；五分钟三艘航母失去战斗力；末段 SBD 拉起脱离，舰队上空浓烟滚滚。 |
| `endgame` | 飞龙号的九九舰爆起飞俯冲重创约克城号；企业号 SBD 编队随后俯冲击中飞龙号；赤城、飞龙被己方自沉（下沉加重、烟雾持续）；约克城号倾覆下沉；最终镜头拉远收束，配合「太平洋战争的转折点」字幕。 |

**镜头关键帧工具**：`CamKey { t, pos, look }`、`applyCameraKeys(p, keys)`（平滑插值）、`rangeCam(p, a, b, keys)` 用于序幕子区间；`flyCurve(obj, curve, u, roll)`、`aim(obj, target, roll)` 驱动飞机沿曲线飞行与机身朝向；`takePlane(key)` 从对象池取用飞机，用完隐藏归还。

**舰船状态与尾迹**：`setShipDamage(key, roll, sink, burn, instant?)` 设置目标侧倾角、下沉深度与起火强度，`updateShips` 每帧平滑逼近；`seedBurn(key, count)` 用于立即冒烟；`burnPoints` 为舰上三个起火采样点。所有舰艇（`SHIP_KEYS` 与序幕 `FLEET_EXTRAS`）在舰尾挂一片贴海半透明尾迹平面（共享 `wakeMat`，`opacity 0.58`、`color 0xdcebfa`、`depthWrite: false`），按舰长分别定尺寸：主舰尾迹长 `len×1.45`、宽 `len×0.85`，序幕补充舰长 `len×1.4`、宽 `len×0.75`，近端略微探入舰尾下方并设置 `raycast = () => {}` 以免点选误触。

**岛屿**：`buildIsland()` 用程序化几何构建中途岛环礁（沙环、泻湖、草地、跑道、机库盒体、3 处火光），位置 `(-46, 0, 34)`、`rotation.y = 0.35`；`userData.targetId='midway'`；远景在各幕作为氛围，第二幕按炸弹时间点点亮火光。

## 5. 舞台与海面（`stage.ts`）

- **天空**：半径 1400 的 BackSide 球 + 自定义 Shader（天顶/地平线渐变 + 太阳三段光晕 + 地平线以下混合），`renderOrder: -10`，不受雾影响；顶点着色器把球心平移到 `cameraPosition`，防止广角/拉远时远半球超出相机远裁面出现黑块。
- **海面**：`three/addons/objects/Water.js`（MIT），`PlaneGeometry(3600, 3600)`，`textureWidth/Height = 512`，`waterNormals` 使用项目自生成 512 无缝法线图 `web/src/assets/ww2/waternormals.jpg`，`uSize = 5.5`，`fog: true`，初始 `waterColor = 0x082a55`，`applyPalette` 时 `waterColor = deep.lerp(shallow, 0.32)`，`time = stage.time * 0.55`；`distortionScale`：白天三幕（`firstWave/torpedo/dive`）为 `1.9`，其余幕与序幕为 `0.85`。
- **深蓝海色（shader 注入）**：在构造 `Water` 后对 `fragmentShader` 做两处替换：① 环境反射乘 `vec3(0.2, 0.42, 0.95)` 并把反射占比 `reflectance` 压到 `0.42`，高光轻微偏蓝；② 最终输出 `mix(outgoingLight, vec3(0.003, 0.03, 0.09), 0.66)`（线性空间深海蓝），避免晨昏暖色天空把海面染成橙紫或偏亮宝蓝。调整水色深/浅时优先改这两个常量与 `PALETTES` 的 `deep/shallow`。
- **雾**：`THREE.Fog(horizon.lerp(deep, 0.25), near, far)`，`applyPalette` 中改为 `fog.color = horizon.lerp(deep, prologue ? 0.78 : 0.62)`；常规幕 `170 / 860`，序幕因编队拉远使用 `520 / 3000`，让远海融入天际又不遮住舰船。
- **光照**：半球光（`hemiSky/hemiGround`，强度 0.95）+ 平行光（`sunDir * 120`，强度 `dirIntensity`）；`MidwayScene.attachRenderer` 另用 `PMREMGenerator` 从程序化天空球生成环境贴图（`scene.environment`，`environmentIntensity = 0.55`）提供柔和反射。
- **云**：12 片 Sprite 共享 CanvasTexture 云图，按 `dt` 向东漂移并在 x>420 时回绕到 -420；颜色/透明度随配色变化。
- **配色表**（`PALETTES`）：

| id | 时段意图 | 天顶 / 地平线 | 海深 / 海浅 | 直射光强 | 云 |
| --- | --- | --- | --- | --- | --- |
| `prologue` | 5 月末晨曦 | `#28568f` / `#e8bd98` | `#041f45` / `#0a3a70` | 2.5 | 暖白 40% |
| `prelude` | 暮色设伏 | `#0a1630` / `#4a4a6a` | `#051c3c` / `#0a315f` | 1.15 | 灰蓝 32% |
| `contact` | 6 月 4 日拂晓（第一幕后 20s） | `#1d3a6b` / `#ff9a66` | `#07244a` / `#0d3b6e` | 1.75 | 暖粉 40% |
| `firstWave` | 上午空袭 | `#235a9e` / `#a9cdea` | `#062850` / `#0c437c` | 2.0 | 白 42% |
| `torpedo` | 白天低空 | `#235ca8` / `#a9cfe8` | `#072b57` / `#0d4680` | 2.15 | 白 38% |
| `dive` | 正午俯冲 | `#21589f` / `#b4d8ee` | `#072d5a` / `#0d4a84` | 2.3 | 白 40% |
| `endgame` | 午后暖光 | `#274a86` / `#ffb07a` | `#08284f` / `#0d3e72` | 1.85 | 暖白 42% |

- **特效与尾迹贴图（`fx.ts`）**：`MidwayFx` 提供 Sprite 粒子池（`fire` 火焰、`smoke` 烟、`flak` 高炮炸点、`splash` 水柱、`spark` 火花），全部贴图用 Canvas 程序生成，`update(dt)` 推进生命周期，`dispose()` 释放资源。`makeWakeTexture()` 生成 256×1024 尾迹贴图：画布下沿对应近舰尾（翻腾白沫 + 中心搅拌尾流带），上沿对应远端；两侧绘制 V 形开尔文尾迹臂（3 层描边 + 50 个断续泡沫椭圆），中后段散布 130 个细碎浪花，最后用 `destination-in` 纵向渐隐（近端实、远端完全透明）；画布方向与尾迹平面朝向已对齐（近端贴舰尾，不再反向）。

## 6. 模型清单（`models.ts` + `static/models/midway/`）

单位为归一化后的目标长度（≈真实长度/10，1 世界单位≈10m）；`kind` 为舰船重着色分支。全部文件位于 `static/models/midway/`（31 个 GLB；另有 `hd/akagi.glb`、`hd/hornet.glb` 两个展厅高清版），`MODEL_VERSION = '5'`。

### 6.1 航空母舰（7）

| key | 文件 | length | kind | 说明 / 预览出处 |
| --- | --- | --- | --- | --- |
| `enterprise` | `enterprise.glb` | 24.6 | `us` | 企业号 CV-6；卡片 + 场景 + 点选 |
| `yorktown` | `yorktown.glb` | 25.1 | `us` | 约克城号 CV-5；卡片 + 场景 + 点选 |
| `hornet` | `hornet.glb` | 25.1 | `us` | 大黄蜂号 CV-8（3DW 模型，已剔除自带水面/泳池网格）；序幕 `FLEET_EXTRAS` 实例 + 卡片/点选 |
| `akagi` | `akagi.glb` | 26.0 | `akagi` | 赤城（3DW，重着色：白壳→涂装灰、淡红甲板→木甲板、红圆→日之丸）；卡片 + 场景 + 点选 |
| `kaga` | `kaga.glb` | 24.7 | `kaga` | 加贺（3DW，白壳压暗为日军灰）；卡片 + 场景 + 点选 |
| `soryu` | `soryu.glb` | 22.7 | `wt` | 苍龙（War Thunder 来源）；卡片 + 场景 + 点选 |
| `hiryu` | `hiryu.glb` | 22.8 | `wt` | 飞龙（War Thunder 来源）；卡片 + 场景 + 点选 |

### 6.2 其他舰艇模型（13 个模型 / 39 个场景实例）

| key | 文件 | length | kind | 场景实例 id → 点选目标 id | 代表说明（已写入点选小窗） |
| --- | --- | --- | --- | --- | --- |
| `yamato` | `yamato.glb` | 26.3 | `wt` | `yamato → yamato` | 模型取自同级武藏号，代表大和号（山本主力部队旗舰，序幕第一段主角） |
| `nagato` | `nagato.glb` | 22.5 | `wt` | `nagato → nagato`、`mutsu → mutsu` | 长门号战列舰；`mutsu` 复用同模型代表陆奥号，两者同属第一战队随山本主力行动 |
| `haruna` | `haruna.glb` | 22.2 | `wt` | `haruna → haruna`、`kirishima → kirishima` | 榛名号高速战列舰；`kirishima` 复用同模型代表雾岛号（第三战队第二小队） |
| `hosho` | `hosho.ts`（程序化重建） | 16.8 | `hosho` | — | 本项目程序化精细模型：全通木制飞行甲板（木纹/白色虚线中线/艏部日之丸/两部升降机/艉部 6 道拦阻索）、流线舰体（灰漆钢板/两排舷窗/黑色水线条/舰底红）、甲板下机库壁与立柱、右舷前部小型舰桥与三脚桅、右舷折叠放倒双烟囱、舷侧 14cm 炮 4 门、25mm 机炮与 8cm 高炮、救生艇、艉部吊车、旭日旗与两架 B4Y 舰攻；替代原 kriss50 无贴图简模 |
| `tone` | `tone.glb` | 20.2 | `wt` | `tone1 → tone`、`tone2 → chikuma` | 模型用于利根号；`tone2` 代表筑摩号 |
| `isuzu` | `isuzu.glb` | 16.2 | `wt` | `isuzu → nagara`、`sendai → sendai` | 五十铃号模型同时代表长良号（第十驱逐舰战队旗舰）与川内号（第三驱逐舰战队旗舰，山本主力警戒） |
| `kagero` | `kagero.glb` | 11.85 | `wt` | `kagero1 → arashi`、`kagero2 → hagikaze`、`kagero3 → nowaki`、`kagero4 → maikaze`、`kagero5 → kazagumo`、`kagero6 → makigumo`、`kagero7 → yugumo`、`kagero8 → isokaze`、`kagero9 → urakaze`、`kagero10 → tanikaze`、`kagero11 → hamakaze`、`mainDd1 → ayanami`、`mainDd2 → isonami`、`mainDd3 → shikinami`、`mainDd4 → uranami` | 阳炎级模型 15 次实例化：机动部队第4/第10/第17驱逐队 11 艘，以及山本主力第十九驱逐队绫波/矶波/敷波/浦波（吹雪级，以阳炎级模型代表） |
| `ryujo` | `ryujo.glb` | 18.0 | `wt` | `ryujo → ryujo` | 龙骧号轻型航母（AL 作战，文本/展厅用途） |
| `portland` | `portland.glb` | 18.6 | `wt` | `portland → portland` | 波特兰号重巡洋舰（第17特混舰队） |
| `pensacola` | `pensacola.glb` | 17.85 | `wt` | `pensacola → pensacola` | 彭萨科拉号重巡洋舰（第16特混舰队） |
| `neworleans` | `neworleans.glb` | 17.9 | `wt` | `neworleans1 → neworleans`、`neworleans2 → minneapolis`、`neworleans3 → astoria` | 新奥尔良级模型分别代表新奥尔良/明尼阿波利斯（TF16）/阿斯托利亚（TF17） |
| `atlanta` | `atlanta.glb` | 16.5 | `wt` | `atlanta → atlanta` | 亚特兰大号防空轻巡洋舰（TF16） |
| `porter` | `porter.glb` | 11.5 | `wt` | `porter1 → phelps`、`porter2 → worden`、`porter3 → balch`、`porter4 → porter`、`porter5 → hammann`、`porter6 → hughes` | 波特级驱逐舰分别代表菲尔普斯/沃登/巴尔奇/波特（TF16）与哈曼/休斯（TF17） |

### 6.3 舰载机 / 岸基机（11）

| key | 文件 | length | rotateY | 点选 id | 说明 |
| --- | --- | --- | --- | --- | --- |
| `pby` | `pby5.glb` | 1.95 | — | `pby` | PBY-5 卡特琳娜（降低钴蓝饱和度贴近 1942 蓝灰涂装） |
| `zero` | `zero.glb` | 0.9 | — | `zero` | 零式舰战 A6M2 |
| `wildcat` | `wildcat.glb` | 0.88 | — | `wildcat` | F4F 野猫（移除异常放大的 `Helice_MAT` 螺旋桨网格，压低金属度/环境反射） |
| `sbd` | `sbd.glb` | 1.0 | — | `sbd` | SBD 无畏 |
| `kate` | `kate.glb` | 1.0 | `-π/2` | `kate` | 九七舰攻 B5N2（高清重制：helijah 源模型保留约 30% 面数，90,752 三角面 + 23 张原始贴图，主贴图 1024 WebP） |
| `val` | `val.glb` | 1.0 | `-π/2` | `val` | 九九舰爆 D3A1（无对应卡片，仅场景与点选） |
| `tbd` | `tbd.glb` | 1.07 | `-π/2` | `tbd` | TBD-1 毁灭者 |
| `buffalo` | `buffalo.glb` | 0.81 | — | `buffalo` | F2A-3 水牛（VMF-221 岸基战斗机，高清 GLB 约 4.55 万面） |
| `avenger` | `avenger.glb` | 1.22 | — | `avenger` | TBF 复仇者（模型为 TBF-1C，代表海军 TBF-1 分队，约 4.64 万面、透明座舱） |
| `b17e` | `b17e.glb` | 2.27 | `+π/2` | `b17e` | B-17E/F 空中堡垒（高清重制：helijah 早期型 B-17，26 张原始贴图、约 13.5 万面；`noFlip` 固定机头） |
| `b26` | `b26.glb` | 1.78 | —（源模型机身沿 Z） | `b26` | B-26 掠夺者（高清重制：mgg8 B-26G 43-34581，2048 宽彩色/法线贴图共 18 张、约 10.6 万面；自动判定机头） |

- **机群对象池**：`PLANE_POOL = { pby: 1, zero: 20, kate: 8, wildcat: 4, tbd: 8, sbd: 10, val: 8, buffalo: 3, avenger: 2, b17e: 3, b26: 3 }`（共 70 架）；每架为 `createMidwayInstance(key)` 克隆，`userData.targetId = key`，幕开始时全部隐藏重置。其中南云机动部队段除 3 架盘旋直卫外，另有 4 组三机编队零战（12 架）在不同方位与高度护航。
- **卡片/小窗模型**：`pack.models` 注册了全部 31 个 key（`cardModel(key) = () => createMidwayCardModel(key)`，每次独立加载）；双卡不再渲染模型，暂停点选小窗与模型相关组件仍可使用 `ModelPreview`。

## 7. 暂停点选目标一览（`MIDWAY_TARGETS`，58 个）

| 组 | 目标 id | 名称（中文） | modelKey |
| --- | --- | --- | --- |
| 美军航母 | `enterprise` / `hornet` / `yorktown` | 企业号 / 大黄蜂号 / 约克城号 | 同名 |
| 日军航母 | `akagi` / `kaga` / `soryu` / `hiryu` | 赤城 / 加贺 / 苍龙 / 飞龙 | 同名 |
| 日军其他舰艇 | `yamato` / `nagato` / `mutsu` / `haruna` / `kirishima` / `hosho` | 大和 / 长门 / 陆奥 / 榛名 / 雾岛 / 凤翔 | 同名（`mutsu` 用 `nagato` 模型、`kirishima` 用 `haruna` 模型） |
| 日军其他舰艇 | `nagara` / `tone` / `chikuma` / `sendai` / `ryujo` | 长良 / 利根 / 筑摩 / 川内 / 龙骧 | `isuzu` / `tone` / `tone` / `isuzu` / `ryujo` |
| 日军驱逐舰 | `arashi` / `hagikaze` / `nowaki` / `akigumo` / `maikaze` / `kazagumo` / `makigumo` / `yugumo` / `isokaze` / `urakaze` / `tanikaze` / `hamakaze` / `ayanami` / `isonami` / `shikinami` / `uranami` | 岚 / 萩风 / 野分 / 秋云 / 舞风 / 风云 / 卷云 / 夕云 / 矶风 / 浦风 / 谷风 / 滨风；绫波 / 矶波 / 敷波 / 浦波（山本主力） | `kagero` |
| 美军舰艇 | `portland` / `pensacola` / `neworleans` / `minneapolis` / `astoria` / `atlanta` | 波特兰 / 彭萨科拉 / 新奥尔良 / 明尼阿波利斯 / 阿斯托利亚 / 亚特兰大 | 同名（minneapolis/astoria 用 `neworleans`） |
| 美军驱逐舰 | `phelps` / `worden` / `balch` / `porter` / `hammann` / `hughes` | 菲尔普斯 / 沃登 / 巴尔奇 / 波特 / 哈曼 / 休斯 | `porter` |
| 飞机 | `pby` / `zero` / `wildcat` / `buffalo` / `avenger` / `b17e` / `b26` / `kate` / `tbd` / `sbd` / `val` | 卡特琳娜 / 零战 / 野猫 / 水牛 / 复仇者 / B-17E / B-26 / 九七舰攻 / TBD / SBD / 九九舰爆 | 同名 |
| 地标 | `midway` | 中途岛东岛机场（沙盘场景；无独立模型预览，紧凑文字卡） | — |

每个目标包含 `name / type / meta / faction / sideTag / summary / specs(4–5 项)`，全部中英双语。新增目标步骤见 [DEVELOPMENT.md 5.3](DEVELOPMENT.md#53-增加暂停点选目标)。

## 8. 史实口径与简化说明

- **时间与数字**：1942-05-28 第16特混舰队离港、6 月 2 日三航母会合、6 月 4 日 04:30 拂晓搜索、05:34 PBY 报告「发现许多敌舰」、06:30 第一波 108 架空袭中途岛、07:00–10:20 鱼雷机攻击（41 架出击 6 架返航）、10:22–10:26 SBD 重创赤城/加贺/苍龙、飞龙反击重创约克城、6 月 5 日自沉、6 月 7 日伊-168 击沉约克城；舰载机数字采用约 248 架（日）/约 230 架（美）与约 119 架岸基飞机，与卡片/旁白一致。
- **序幕兵力口径**：山本主力部队（第一舰队主力）= 第一战队大和（旗舰）、长门、陆奥＋轻母凤翔＋第三驱逐舰战队川内与 9 艘警戒驱逐舰（场景选入第十九驱逐队绫波、矶波、敷波、浦波 4 艘代表）；南云机动部队 = 第一航空战队赤城/加贺、第二航空战队苍龙/飞龙（全部四艘舰队航母都在机动部队内）＋第三战队第二小队榛名/雾岛＋第八战队利根/筑摩＋第十驱逐舰战队长良＋第4/第10/第17驱逐队 11 艘驱逐舰；近藤攻略部队与细萱北方部队按史实分头行动，不与上述两队混编。中途岛岸基航空兵包括陆战队 VMF-221（F4F-3、F2A-3）、VMSB-241（SBD-2、SB2U-3）、海军 TBF-1 分队与 PBY，以及陆航 B-17E、B-26。美军第16特混舰队（企业、大黄蜂）与第17特混舰队（约克城）各自保持环形护航、相距数百海里协同机动。
- **画面间距为示意压缩**：1 单位=10 m；为兼顾双卡安全区与观感，日军航母箱形队间距约 600–700 m、护航舰外圈约 1 km；美军编队已较早期版本整体拉开约 1.5 倍——第16特混舰队两艘航母相距约 1.0 km、编队跨度约 1.4×2.2 km，第17特混舰队护航舰距约克城约 0.8 km，两支特混舰队中心相隔约 1.7 km、最内侧护航舰之间约 0.7 km 开阔水域；舰卡引文与旁白注明画面为示意压缩，文字中的「数百海里」「325 海里」等为史实距离。舰队均横向展开（`PROLOGUE_SHIP_YAW`）以便看清舰型而非只看到舰艏。
- **未建模对象**：隼鹰、加古、千代田、日进等只在文字/参数中出现，没有独立 3D 模型；陆奥复用长门模型、雾岛复用榛名模型；美军巡洋舰/驱逐舰以代表性实例出现，详见上表。
- **同名模型代表**：大和（武藏模型）、陆奥（长门模型）、雾岛（榛名模型）、长良/川内（五十铃）、筑摩（利根）、明尼阿波利斯/阿斯托利亚（新奥尔良）、15 艘驱逐舰（`kagero`）、菲尔普斯/沃登/巴尔奇/波特/哈曼/休斯（波特级模型）、TBF-1 分队（TBF-1C 模型）、B-26（B-26G 43-34581 模型）——点选小窗 `meta/summary` 已注明，`THIRD_PARTY_NOTICES.md` 有完整来源与修改记录。
- **飞龙号舰载机机型**：`dive` 幕的 SBD 战果以画面+卡片呈现；`endgame` 幕中飞龙舰爆队在场景与点选小窗中使用九九舰爆 D3A1（`val`），但第五幕右侧卡片主角是飞龙号航母（`hiryu`），未单列 Val 卡片。
- **卡片参数口径**：赤城/加贺满载排水量分别为 42,750 t / 42,541 t，苍龙/飞龙为 15,900 t / 17,300 t（卡片写「排水量」），约克城级三舰满载 25,500 t、舰长约 246.6–251.4 m。

## 9. 修改入口与同步清单

| 想改什么 | 改哪里 | 注意同步 |
| --- | --- | --- |
| 改变某幕时长 | `timeline.ts` 的 `MIDWAY_ACT_MS` 与 `MIDWAY_STEPS[].durationMs`（共用同一常量），并更新 `index.ts`/`sections.ts` 的 430.5 秒文案 | 序幕 `stages.at = 24/228, 48/228, 96/228, 144/228, 192/228`、`updatePrologue` 的 `p` 阈值（48/228, 96/228, 144/228, 192/228）与 19 条字幕 `atMs`（每 12 秒）；`prelude` 的 `p` 阈值（0.25, 0.375）与阶段卡 `0.4`；`firstWave` 的段界（0.375, 0.75）、`bombTimes` 与野猫 0.54–0.975（按 `pa`）区间、阶段卡 `0.375 / 0.75`；其他幕镜头关键帧按 `p` 归一，改时长后需目检节奏 |
| 改字幕/旁白 | `timeline.ts` 的 `segments` / `narration` | `atMs` 升序、首段 `atMs: 0`、`atMs < durationMs` |
| 改卡片文案/参数/引文 | `card.ts` 对应 `acts[stepId]`（或序幕 `stages`） | 中英都改；模型 key 必须在 `index.ts` 的 `models` 中 |
| 改序幕编队/位置 | `scene.ts` 的 `applyFleetLayout`（坐标表见第 3 节） | 新实例需先在 `FLEET_EXTRAS` 添加并在 `FLEET_LENGTH`、`FLEET_TARGET` 登记 |
| 改镜头 | 各 `updateXxx` 中的 `CamKey[]` / `rangeCam` / 轨道；大屏双卡分列左右，主体保持在画面中部安全区 | 镜头目标只是 `cameraGoal/lookGoal`，不要直接改相机 |
| 改海面/配色 | `stage.ts` 的 `PALETTES`、构造时注入的 `Water` 片元着色器深蓝常量（`deepSea` / 反射染色 / `reflectance * 0.42`）、`applyPalette` 的 `fog` 混合系数；新配色要加入 `applyPalette` 的 `distortionScale` 判断 | 法线贴图更换后同步 `web/src/assets/ww2/waternormals.jpg`；改深蓝色调需同时检查序幕与五幕（晨昏与正午反射差异大） |
| 改中途岛岛形/机场/树林 | `scene.ts` 的 `buildAirfield()`：`shapeOf`/`flatShape` 半径（沙 114/74、草 104/64、浅滩 136/92、礁盘 154/106）、跑道与停机坪 `strip()` 尺寸、`groveDefs` 林地参数与 `InstancedMesh` 树冠/树干、坡道坐标 | 飞机停机位在 `setupMidwayAir()`，改停机坪或坡道需同步坐标；`driveMidwayAir` 落地高度依赖 `userData.surfaceY`；岛形外扩后需同步海岸棕榈/灌木/相机取景 |
| 改美军编队间距 | `scene.ts` 的 `applyFleetLayout('usFleet')` | 同步 `updatePrologue` 的 `usFleet` 与指挥官段镜头关键帧（当前已按拉开的编队拉远），并更新本文第 3、8 节与首页/开发文档中的间距口径 |
| 改尾迹样式 | `fx.ts` 的 `makeWakeTexture()`（画布下沿=近舰尾）与 `scene.ts` 中舰尾平面的 `wakeLen/width` 比例、`wakeMat` 透明度/颜色 | 不要改反近端/远端方向；保持 `wake.raycast = () => {}`，否则会挡住点选；`dispose()` 会统一释放共享材质 |
| 加模型/替换模型 | `static/models/midway/<file>.glb` + `models.ts`（`MODEL_FILES`、`MidwayModelKey`、`CARRIERS/CRAFT`、`kind`/`recolorCarrier`）；替换同名文件时递增 `MODEL_VERSION` | 在 `THIRD_PARTY_NOTICES.md` 登记；若用于卡片/点选，补 `index.ts` 的 `models` 与 `targets.ts` 的 `modelKey` |
| 加暂停点选目标 | `targets.ts` 新增条目；`scene.ts` 根节点 `userData.targetId`（复用模型时写入 `FLEET_TARGET`） | `modelKey` 必须存在于 `pack.models`；大透明尾迹保持 `raycast = () => {}` |
| 改首页介绍 | `data/sections.ts` 的 `midway` 项（meta/blurb/tagline/poster） | 与实际幕数/时长/文案保持一致 |

## 10. 验证现状（接手基线）

- `npm run typecheck`、`npm run scene:check`（`midway` 6 步 / 430.5 秒）、`npm run build` 均通过；构建产物含 `dist/assets/models/midway` 31 个 GLB（另有 `hd/` 2 个高清版）与 `waternormals` 资源。
- 浏览器实测（当前版本）：序幕五段（山本主力舰队大和号近景、南云四航母与护航圈及深蓝海面、扩大后带成片树林的东岛与停放机群及外移后的 PBY 坡道、拉开间距的美军两支特混舰队、双方指挥官全景）及 228s 双卡切换、序幕专属音乐切换均正常，控制台 0 报错；尾迹已改为近舰尾白沫 + V 形开尔文尾迹臂并验证方向与渐隐正常；卡片以指挥官肖像与历史名照片展示，无模型预览；舞台通过 `setProgress` 与字幕/卡片严格同步。
- 暂停点选此前已验证：大和/长门/凤翔/筑摩/龙骧/长良/野分/雾岛/赤城/加贺/利根/企业/新奥尔良/波特兰/大黄蜂/亚特兰大/明尼阿波利斯/约克城/哈曼/休斯/PBY/零战/水牛/复仇者/B-17E/B-26/九七舰攻/中途岛机场 等，弹窗、3D 预览、移动端布局正常；拖拽不误选、关闭/继续播放清除小窗。改岛形/编队后若动过坐标，建议按 DEVELOPMENT 第 9 节重跑一次点选与响应式回归。
- 详细验证脚本与无头环境注意事项见 [DEVELOPMENT.md 第 9 节](DEVELOPMENT.md#9-自动化验证)，交接基线见 [DEVELOPMENT.md 第 12 节](DEVELOPMENT.md#12-交接基线2026-12-22)。
