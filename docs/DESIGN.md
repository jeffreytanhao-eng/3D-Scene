# 设计文档 · 3D名场面（3D Moments）

> 面向接手开发的工程师 / AI IDE。本文描述「为什么这样设计」与各层职责、数据契约和运行流程；具体改代码步骤见 [DEVELOPMENT.md](DEVELOPMENT.md)，中途岛场景逐幕细节见 [MIDWAY_SCENE.md](MIDWAY_SCENE.md)。

## 1. 产品定位与体验流程

- **一句话**：把历史/航天上的决定性瞬间做成可自动播放、可暂停细看、可点选读详情的 3D 短片。
- **首页**（`/#/`）：按栏目（航天名场面、二战经典、古代战场…）竖向浏览场景卡片，点击进入对应剧场；Hero 区提供「走进模型展厅」入口。
- **模型展厅**（`/#/showroom`）：常设数字展厅，集中展示全站 46 件 3D 馆藏。左侧馆藏目录（分类/舰种/搜索）、中间 3D 舞台（拖拽旋转、滚轮缩放、自动旋转、线框、重置视角、全屏）、右侧档案面板（简介、参数、实时模型数据、剧场入口），详见第 14 节。
- **剧场**（`/#/theater/:id`）：全屏 3D 画面自动演出，右下/左侧叠加：
  - 顶部场景标题（开场 2.9 秒渐显渐隐）与状态 HUD（暂停/结束时显示标题）；
  - 底部字幕（按 `segments.atMs` 分段切换的 `caption`）；整幕旁白文案保存在 `step.narration`，目前作为内容数据与后续配音预留，画面不单独展示；
  - 右侧资料卡（PHOTO/3D 模型、参数、引文、角色）；中途岛使用左右并排双主角卡；
  - 底部控制栏 `TheaterControls`（返回首页、步骤序号与进度条、播放状态/停止、连续播放、循环、从头开始、下一场景）；暂停时字幕区上方出现「继续播放」胶囊按钮；
  - 右下角音乐开关与全局水印。
- **打断与续播**：播放中任意点击画面/滚轮/空格/触摸都会暂停（`interrupted`），允许自由旋转缩放观察；「继续播放」从当前步骤被打断的毫秒处接着走，不重播本幕。暂停时对声明了 `targets` 的场景包，可点击舰船、飞机或岛屿打开目标详情小窗；继续播放或点空白处关闭。暂停后控制栏提供「回看前一段」：距当前段起点超过 2.5 秒先回到本段开头重看，否则跳到上一段（`chapters`，缺省用字幕分段）或上一步开头并立即继续播放。暂停/自由观察通过场景包 `getPauseLookLimits()` 约束，中途岛设 `minY: 1.4`，拖拽旋转不会让镜头钻入海面或岛屿地面以下。
- **结束**：显示 HUD 标题、控制栏与结束态；可循环、可开启「连续播放」自动切到下一场景（按 `order` 排序），或在 `end.freeLook` 允许时自由观察镜头。

## 2. 信息架构与路由

- 路由使用 `createWebHashHistory`，便于静态托管与 `file://` 之外任意子路径部署（`vite.config.ts` 中 `base: './'`）。

| 路径 | 名称 | 组件 | 说明 |
| --- | --- | --- | --- |
| `/` | `home` | `views/Home.vue` | 首页栏目卡片，数据在 `data/sections.ts` |
| `/theater/:id` | `theater-scene` | `views/TheaterScene.vue` | 剧场页；`id` 来自场景包 `id` 或内置任务 id |
| `/showroom` | `showroom` | `views/Showroom.vue` | 模型展厅；支持 `?model=<exhibitId>` 深链到具体展品 |
| `/theater` | — | 重定向 `/` | |
| 其它 | — | 重定向 `/` | |

- 首页栏目与场景卡片目前**手写维护**在 `web/src/data/sections.ts`（`HOME_SECTIONS`）：海报图 `import` 进来、`meta` 文本（幕数/时长）需与场景包实际数据手动保持一致。场景包注册表不会自动改写首页。

## 3. 技术架构总览

```text
┌──────────────────────────── Views / Components ────────────────────────────┐
│ Home.vue        AppShell.vue        TheaterScene.vue                         │
│   │ sections.ts   │ 顶栏/语言/音乐     │ 挂载 useScene / 创建 DirectorPlayer  │
│   ▼               ▼                   ▼                                      │
│ PackCard.vue / DualPackCard.vue / TargetPopup.vue / ModelPreview.vue        │
└───────────────┬────────────────────────────────────────┬────────────────────┘
                │ 读取定义/文案/模型/目标                  │ 状态机 & 回调
                ▼                                        ▼
┌──────────── packs 场景包体系 ────────────┐   ┌──────────── director ────────────┐
│ packs/index.ts 自动发现 + 注册            │   │ DirectorPlayer                   │
│ registry.ts 校验 / packText / toSceneDef  │   │ idle → playing ⇄ interrupted     │
│ legacy.ts 内置任务适配（apollo/tianwen）   │   │            └→ ended             │
│ midway/*  spacexMoments/*                 │   └──────────────┬───────────────────┘
└───────────────┬──────────────────────────┘                  │ SceneDriver
                │ SceneRuntime (cameraGoal/lookGoal/setPhase/  ▼
                │ update/pickAt/...)              ┌──────────── engine ─────────────┐
                └────────────────────────────────►│ createDriver → ThreeAdapter      │
                                                   │ Three.js 渲染、相机平滑、Orbit、  │
                                                   │ 自适应分辨率、暂停/结束观察        │
                                                   └─────────────────────────────────┘
```

横切模块：`audio/musicPlayer.ts`（背景音乐）、`i18n`（中英切换）、`styles/global.scss`（设计变量与 `.oe-panel` 等公共样式）。

## 4. 场景包体系（`web/src/packs`）

### 4.1 自动发现与注册

- `packs/index.ts`：
  - 总开关 `SCENE_PACKS_ENABLED = true`；
  - 先把 `legacy.ts` 的 `BUILTIN_PACKS`（`apollo11`、`tianwen1` 的只读适配）注册进去；
  - 再用 `import.meta.glob('./*/index.ts', { eager: true })` 扫描所有子目录的默认导出并 `registerScenePack`。**新增 `web/src/packs/<id>/index.ts` 即自动接入，不需要改任何中心文件**。
- `registry.ts`：
  - `validatePack(pack)` 做纯静态校验（不加载资源）：`id` 必须匹配 `/^[a-z][a-zA-Z0-9]*$/`、`engine === 'space'`、`accent`、数字 `order`、`title/tag` 为合法 `Text`、`steps` 非空、步骤 `id` 唯一且 `durationMs > 0`、`narration.zh` 必填、`card.acts` 的每个 key 必须在 `steps` 中存在、`runtime` 为函数、`audio.track` 只能取 `ambient|mission|moments|mars`。
  - 校验失败只写入 `packDiagnostics` 并返回 `false`，不影响其它包。
  - `toSceneDefinition(pack)` 把包转换为导演机使用的 `SceneDef`：`titleKey = pack.<id>.title`、`tagKey = pack.<id>.tag`，并在注册时把内联双语 `title/tag` 注入全局 `messages`。
  - `packText(text)`：按当前 `locale` 解析 `Text`（字符串 / `{zh,en}` / `{i18n:key}`），卡片与目标详情直接用它渲染，不走 `messages` 注入。
  - `listPacks()` 默认按 `order` 升序（同级按 id），默认过滤 `enabled === false`。

### 4.2 核心数据契约（`packs/types.ts`、`director/schema.ts`）

**`ScenePack`**

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | `string` | 路由参数与注册 key，camelCase |
| `version` | `string` | 包版本（展示用） |
| `engine` | `'space'` | 目前唯一引擎类型，统一走 `ThreeAdapter` |
| `accent` | `string` | 主题色，剧场与首页用 |
| `order` | `number` | 连续播放/入口排序；中途岛 10、SpaceX 60 |
| `title` / `tag` | `Text` | 场景标题与副标题，注册时注入 i18n |
| `steps` | `SceneStep[]` | 分镜时间线（见下） |
| `enabled?` | `boolean` | 默认 `true`；`false` 时不会出现在列表/剧场 |
| `end?` | `{ keepAnimating?: boolean; freeLook?: boolean }` | 播完后的收尾行为 |
| `camera?` | `{ position?, lookAt?, freeLook?: { minDistance, maxDistance } }` | 预留取景；`freeLook` 会传给 OrbitControls 作为结束自由观察的缩放范围 |
| `runtime?` | `(scene) => Promise<SceneRuntime>` | 自定义动画与镜头调度；**动态 import**，避免拖大首屏 |
| `card?` | `CardSpec \| DualCardSpec` | 单侧卡或双主角卡 |
| `audio?` | `{ track?: MusicTrack }` | 未声明时回落 `ambient` |
| `models?` | `Record<string, () => Object3D \| Promise<Object3D>>` | 卡片模型/目标预览模型工厂；**每次调用必须返回新实例** |
| `targets?` | `Record<string, TargetInfo>` | 暂停点选目标详情表，key 对应 `runtime.pickAt` 返回的目标 id |

**`SceneStep` / `SceneSegment`**（导演机契约，内置场景与场景包共用）

- `id`、`durationMs`、`narration: { zh, en, audio? }`、`actions: SceneStepAction[]`、`caption?`、`segments?: { atMs, caption: { zh, en? } }[]`。
  - `SceneStepAction` = `{ type: 'camera'; target: CameraTarget; atMs?; durationMs? }`（向导演机下发相机目标）或 `{ type: 'fade'; to: number; atMs?; durationMs? }`（淡入淡出）；`atMs` 为相对步骤开始的延迟。内置航天场景大量使用 `actions`，场景包通常留空数组并自行驱动镜头。
- 场景包通常把 `segments` 作为主要字幕来源（中途岛每幕 5–12 段），`narration` 为整幕旁白文案。
- `actions` 对场景包多数为空数组——镜头与节奏由 `runtime.update` 内的场景时间线自行驱动，保证同一份 `durationMs` 同步（中途岛在 `timeline.ts` 的 `MIDWAY_ACT_MS` 与步骤 `durationMs` 共用常量）。

**`CardAct` / `CardSpec` / `DualCardSpec` / `DualCardStage`**

- `Text = string | { zh, en } | { i18n: key }`。
- `CardAct` 字段：`sideTag`、`tone: 'us'|'ijn'`、`eyebrow`、`title`、`meta`、`parts`、`params[]`、`model?: { key, hint?, scale?, motion?: 'rotate'|'scan'|'zoom' }`、`photo?`、`crew?`、`quote?`。
- `CardSpec`：`layout?: 'single'`、`side`、`acts: Record<stepId, CardAct>`（SpaceX 时刻使用）。
- `DualCardSpec`：`layout: 'dual'`、`side`、`acts: Record<stepId, { left: CardAct; right: CardAct; stages?: DualCardStage[] }>`。
- `DualCardStage`：`{ at: number; hidden?: boolean; left?: CardAct; right?: CardAct }`。`DualPackCard` 以基础 `left/right` 为底，对 `progress >= at` 的 stage 依次覆盖当前卡片；`hidden: true` 时隐藏整组双卡（纯画面段落），后续 stage 未再声明 hidden 则恢复显示，并通过 `visibility` 事件通知剧场页放宽字幕宽度。中途岛序幕按五段边界设置：基础卡（尼米兹 / 山本五十六，0–54s）→ `54/198 hidden`（第 2–4 段南云机动部队、中途岛与美军舰队不显示卡片）→ `168/198`（弗莱彻与斯普鲁恩斯 / 南云忠一与山口多闻），与 21 条不等长字幕（54/46/32/36/30 秒）的段落边界对齐。
- 卡片文案全部经 `packText` 解析；单侧 `PackCard` 仍可用 `model.key` 在 `pack.models` 中查找并交给 `ModelPreview`。中途岛 `DualPackCard` 已改为只展示 `crew` 指挥官肖像或 `photo` 历史名照片，不内嵌 3D 模型；大屏左右分列（左美右日），≤1000px 停靠右上并排面板，≤700px 折叠为底部抽屉。

**`TargetInfo`（暂停点选）**

- `name`、`type`、`meta?`、`faction: 'us'|'ijn'|'neutral'`、`sideTag?`、`modelKey?`（引用 `pack.models`）、`summary`、`specs?: { label, value }[]`。
- 引擎层不认识该类型：`ThreeAdapter.pick` 只把 `runtime.pickAt` 返回的字符串 id 交回页面，`TheaterScene` 用 `pack.targets[id]` 取详情。

### 4.3 内置航天场景（`packs/legacy.ts` + `scenes/scripts.ts`）

- `apollo11`（4 幕 15+18+12+17=62s）与 `tianwen1`（3 幕 16+16+26=58s）来自早期硬编码实现：
  - 分镜定义在 `web/src/scenes/scripts.ts`，每幕时长常量在 `scenes/apollo.ts` / `scenes/mars.ts`；
  - 3D 由 `engine/ApolloScene.ts` / `MarsScene.ts` 通过 `SceneOptions.missionId` 在 `ThreeAdapter.mount` 中直接实例化（不走 `runtime` 回调）；
  - 资料卡是专用组件 `components/ApolloCard.vue` / `MarsCard.vue`；
  - 注册为 `builtin: true` 的只读 `ScenePack`，仅用于统计/排序/路由解析；`resolveSceneDefinition` 对内置 id 永远返回 `scripts.ts` 原对象（`scene:check` 会检查引用相等）。
  - 音乐：`apollo11 → mission`、`tianwen1 → mars`；阿波罗结尾在导演机 `advance()` 中特判保留动画（`definition.id !== 'apollo11'`），其它场景进入 `ended` 后默认暂停动画，再由页面按 `end.keepAnimating` 决定恢复。

## 5. 导演播放器（`director/player.ts`）

- 状态：`idle → playing ⇄ interrupted → ended`；响应式 `state = reactive({ status, stepIndex, progress })`。
- 关键方法：
  - `start()`：清空调度，`stepIndex=0`，关闭暂停/自由观察，恢复动画，`runCurrentStep(0)`。
  - `interrupt()`：仅在 `playing` 时生效；记录 `pausedAt = min(duration, now - stepStartedAt)`，清空计时器，暂停场景动画并开启暂停观察（`driver.setPauseLook(true)`），状态置 `interrupted`。
  - `resume()`：状态回 `playing`，关闭暂停观察、恢复动画，`runCurrentStep(pausedAt)`——**`fromMs > 0` 时不会调用 `driver.setMissionPhase`**，3D 画面从原时间线继续，步骤计时器只跑剩余时长。
  - `replayPrevious()` / `canReplayPrevious()`：仅 `interrupted` 状态可用；按步骤的 `chapters`（缺省用 `segments.atMs`，再缺省 `[0]`）定位当前段——距段起点超过 2.5 秒则回到本段开头，否则回到上一段或上一步开头，随后恢复播放（`runCurrentStep(target)`）。
  - `caption()`：按 `status` 计算步骤内 elapsed——`playing` 用实时时钟、`interrupted` 用冻结的 `pausedAt`、`ended` 用 `durationMs`，再在 `segments` 中取最后一个 `atMs <= elapsed` 的 caption，回退 `caption`/`narration`。读取 `state.progress` 触发每帧重算；**暂停时字幕冻结**，不会因点选/切卡引发重绘而漂移。
  - `tickProgress()`：每帧更新 `progress`（0–1）；`runCurrentStep` 负责按 `atMs` 调度 `actions`（`camera` / `fade`）以及步骤结束定时器 `advance()`。
  - `advance()`：还有下一幕则 `stepIndex += 1; runCurrentStep(0)`；否则 `progress=1, status='ended'`。
- 场景包不使用 `actions` 时，镜头与模型动画完全由 `runtime.update(dt)` 内的 `spent` 时间线推进（中途岛 `spent` 累加 `dt`，`dt` 上限 0.05s）。
- 页面层（`TheaterScene.vue`）在 `status === 'ended'` 时处理：连续播放优先（淡出 250ms + 切路由），否则循环则 `player.start()`，否则若支持结束自由观察则 `driver.setFreeLook(true)`。

## 6. 3D 引擎层（`web/src/engine`）

### 6.1 契约

**`SceneRuntime`（由场景包提供）**

| 成员 | 说明 |
| --- | --- |
| `cameraGoal` / `lookGoal` / `upGoal?` | 每帧由适配器读取并平滑逼近的相机位置、注视点、上方向 |
| `cameraCut?` | 置 `true` 时适配器下一帧直接硬切到 `cameraGoal/lookGoal` 并自动清零，用于换幕/幕内分段切镜 |
| `ready?` | 资源就绪 Promise；加载遮罩在此期间显示 |
| `setPhase(phase)` | 切幕（phase = 步骤 id），清空并初始化该幕场景状态 |
| `update(dt)` | 推进动画与内部相机目标 |
| `dispose()` | 释放几何/材质/纹理/渲染目标 |
| `attachRenderer?` | 注入 Renderer（如生成 PMREM 环境贴图） |
| `hideBaseEnvironment?` | 自带天空光照时隐藏适配器默认的星空/环境光/平行光 |
| `getPauseLookLimits?` | 暂停观察碰撞球与距离限制（Midway 未实现，使用默认） |
| `pickAt?(camera, ndc)` | 暂停时射线检测可见目标，返回目标 id 或 `null` |

**`SceneDriver`（适配器统一接口）**：`mount / setCamera / fade / setAnimationPaused / setMissionPhase / setFreeLook? / setPauseLook? / pick? / resize / dispose`。

### 6.2 ThreeAdapter 渲染流程（`engine/drivers/ThreeAdapter.ts`）

- **mount**：
  - `WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })`，`basePixelRatio = min(devicePixelRatio, 2)`，sRGB 输出、ACESFilmic 色调映射、曝光 0.9、清屏色 `#05070d`；
  - `PerspectiveCamera(50°, w/h, 0.001, 2000)`；
  - 自带 `baseEnv`（环境光 + 4000 点星空 + 平行光），当 `runtime.hideBaseEnvironment` 为真时隐藏；
  - 选择运行分支：`options.missionId`（阿波罗 / 天问）或 `options.runtime(scene)`（场景包）；执行 `attachRenderer` → 等待 `ready` → 初始化注视点；
  - 创建 `OrbitControls`（关闭状态，阻尼 0.08）用于结束/暂停观察；创建挂在相机前的全屏黑色 fade 平面；
  - 启动 `requestAnimationFrame` 循环。
- **每帧 `animate()`**：
  1. `rawDt = clock.getDelta()`，`dt = min(rawDt, 0.1)`；
  2. 若 `freeLook` 为真 → `updateFreeLook()`；若 `animationPaused` → 若 `pauseLook` 则 `updatePauseLook()`，仍然渲染一帧（保证暂停时旋转视角即时响应），然后直接返回（不调用 `runtime.update`、不推进动画）；
  3. 否则推进 `runtime.update(dt)`；若未处于自由/暂停观察：若 `mission.cameraCut` 为真则直接复制目标相机位置/注视点并把 `camera.up` 归位、清零标记；否则按帧率无关指数平滑 `1 - exp(-dt·k)` 逼近（`camera.up` 与位置 k=4.8，注视点 k=6.3，60fps 下约等于旧版 0.08/0.10 插值）；从暂停恢复播放时继续做防穿模回位，直到回到目标附近或超过 2.5 秒；
  4. `syncTheaterClipPlanes()`（竖屏拉远后动态扩展远裁面）、`adaptResolution(rawDt)`（持续掉帧时降低像素比，下限 0.75，3 秒冷却，不回升）、`renderer.render`。
- **自由/暂停观察**：`setFreeLook(true)` 把当前相机到 lookGoal 的距离作为基准开启 OrbitControls；`setPauseLook(true)` 同步暂停观察并应用 `getPauseLookLimits`（若提供）的防穿模限制；继续播放时关闭并平滑回到 `cameraGoal/lookGoal`。
- **相机自适应**：`fitPortraitGoal` 在竖屏/窄屏时按 FOV 把相机与注视点沿视线拉远，避免横屏构图在手机竖屏被裁切；`cameraGoal` 经此函数修正后再 lerp。
- **暂停点选入口**：
  ```ts
  pick(clientX, clientY): string | null {
    // renderer.domElement 的 getBoundingClientRect → NDC
    // camera.updateMatrixWorld() → runtime.pickAt(camera, ndc)
  }
  ```
  未实现 `pickAt` 的场景包返回 `null`。
- **fade / resize / dispose**：`fade(to)` 设置 fade 平面透明度；`resize` 更新尺寸、像素比、宽高比；`dispose` 取消 rAF、移除监听、释放 OrbitControls / 渲染器 / 场景包资源（`runtime.dispose`）/ 环境贴图等。

### 6.3 暂停点选交互时序（`TheaterScene.vue` + `TargetPopup.vue`）

1. `pickEnabled = isPackScene && pack.targets && pack.runtime && player.state.status === 'interrupted'`。
2. 页面根节点在捕获阶段监听 `pointerdown / touchstart / wheel` 触发 `interrupt()`；当 `playing → interrupted` 时记录 `lastInterruptAt`。
3. 画布容器 `.oe-canvas` 上的监听：
   - `pointerdown`：仅暂停态、主键、且距 `lastInterruptAt` ≥ 80ms（用于暂停的那一下点击不选中目标）时记录按下点与 `pointerId`；
   - `pointerup`：位移 ≤ 8px 才视为点击 → `getDriver().pick(clientX, clientY)` → 命中则设置 `pickedId`，未命中（点空白海面）清空；拖拽旋转不触发；
   - `pointermove`：非触摸且未按下时，90ms 节流做 hover 检测，命中时 canvas 光标变 `pointer`，否则 `grab`；`pointerleave` 恢复 `grab`。
4. `pickedId → pickedInfo（pack.targets[id]）→ pickedModel（pack.models[modelKey]）`，传给 `TargetPopup`：
   - 无选中时显示提示胶囊「已暂停 · 点击画面中的舰船、飞机或岛屿查看详情」；
   - 选中时显示浮层：阵营标签 + 类型、3D 预览（有 `modelKey` 时渲染 `ModelPreview`）、名称、meta、简介、参数网格、关闭按钮；
   - 点关闭 → `closeTarget()`；当 `status !== 'interrupted'`（继续播放/结束/切换）→ `watch` 自动 `resetPick()` 清空并恢复光标。
5. 小窗为 `position: absolute`，不拦截画布事件之外的区域；`z-index: 26`，在双主角卡与字幕之上、控制栏之下；移动端（≤700px）改为顶部通栏浮层并限制 `max-height: 46vh`。

### 6.4 中途岛的点选实现（`packs/midway/scene.ts`）

- 每个可点选根节点写 `root.userData.targetId`：航母 6 艘（`enterprise/yorktown/akagi/kaga/soryu/hiryu`）、序幕补充舰 39 个实例（`FLEET_EXTRAS`，通过 `FLEET_TARGET` 映射到具体历史舰名 id，如 `mutsu → mutsu`、`kirishima → kirishima`、`sendai → sendai`、`tone2 → chikuma`、`kagero1..11 → arashi/hagikaze/nowaki/maikaze/kazagumo/makigumo/yugumo/isokaze/urakaze/tanikaze/hamakaze`、`mainDd1..4 → ayanami/isonami/shikinami/uranami`、`porter5/6 → hammann/hughes`）、机群实例（`pby/zero/kate/wildcat/tbd/sbd/val` 与 `buffalo/avenger/b17e/b26`）、中途岛沙盘机场（`midway`）。
- 尾迹（wake）网格设置 `wake.raycast = () => {}`，避免点击海面尾迹误选舰船；不可见实例不加入拾取根列表（raycaster 本身不检查 `visible`，必须由运行时筛选）。
- `pickAt(camera, ndc)`：
  1. 收集当前可见的船根、补充舰根、机群实例与环礁，`Raycaster.setFromCamera` 后 `intersectObjects(roots, true)`，沿父链向上找到 `userData.targetId`；
  2. 未命中时对可见飞机会做一次屏幕投影兜底：把飞机世界坐标投影到 NDC，按宽高比修正后取阈值 0.07 内最近者，解决远距离小飞机难以点中的问题。

## 7. UI 组件层

| 组件 | 职责 |
| --- | --- |
| `layouts/AppShell.vue` | 非沉浸页顶栏（品牌、首页 / 模型展厅导航、语言切换）；`MusicToggle` 与 `Watermark` 常驻；挂载时挂起首次用户手势自动开启背景音乐；`RouterView` 以 `route.path` 为 key（`?model=` 切换不重建展厅） |
| `views/Home.vue` | 渲染 `HOME_SECTIONS`：Hero（含模型展厅入口 `hall-entry`）、栏目头（序号/标题/标签）、3 列（≤960px 2 列、≤700px 1 列）场景卡网格、敬请期待条、页脚 |
| `views/Showroom.vue` | 模型展厅页：三栏布局（馆藏目录 / 舞台 / 档案面板），分类与舰种筛选、搜索、键盘 ← →、URL `?model=` 同步、全屏切换；≤1080px 单列滚动（舞台 → 档案 → 目录） |
| `components/ShowroomStage.vue` | 展厅独立 Three.js 舞台：WebGLRenderer + PMREM 摄影棚环境光 + 圆形展台/接触阴影 + OrbitControls、按包围盒角点投影二分求取最佳相机距离、自动旋转/线框/重置视角、模型数据统计、加载/失败重试与完整资源释放 |
| `views/TheaterScene.vue` | 剧场总控：解析定义/包、`useScene` 挂载、`DirectorPlayer`、字幕分段、卡片分派、暂停点选、双指/滚轮打断、键盘空格暂停、结束/循环/连续播放、音乐切换、转场淡入、场景标题 |
| `components/PackCard.vue` | 单侧场景包卡：`acts[stepId]` 取 `CardAct`，可选 3D 模型/照片/角色/参数/引文、左右侧停靠、暂停与结束时可翻页（`CardArrows` / `useCardPager`） |
| `components/DualPackCard.vue` | 双主角并排卡：`spec.acts[stepId]` 的 `left/right` + `stages`（按 `progress` 阈值覆盖）；移动端可折叠为抽屉，展开/收起受 `browsable` 控制 |
| `components/ModelPreview.vue` | 独立小渲染器展示 GLB/程序化模型；`builder` 每次返回新对象；支持 `motion`、`interactive`、滚轮/拖拽；卸载时释放资源 |
| `components/TargetPopup.vue` | 暂停点选小窗 / 提示胶囊；中英文本按当前 locale 解析；响应式桌面/移动端布局 |
| `components/TheaterControls.vue` | 底部播放控制条（返回首页、步骤进度、停止、连续播放、循环、重新开始、下一场景）；`controls` 类区域内的 pointerdown 不触发打断 |
| `components/StatusPanel.vue` | 加载中 / 加载失败与重试面板 |
| `components/MusicToggle.vue`、`Watermark.vue`、`CardArrows.vue` | 音乐开关、水印、卡片翻页箭头 |
| `engine/ApolloScene.ts`、`MarsScene.ts` | 内置航天场景实现（保留历史实现，新增内容建议走场景包） |

公共样式变量与 `.oe-panel` 深色玻璃面板在 `web/src/styles/global.scss`；剧场各组件使用 scoped SCSS/CSS。

## 8. 音频系统（`web/src/audio/musicPlayer.ts`）

- 4 条音轨单例 `HTMLAudioElement`，循环播放，仅在需要播放时设置 `src`（`preload='none'` 避免预下载）：

| `MusicTrack` | 文件 | 默认音量 | 使用场景 |
| --- | --- | --- | --- |
| `ambient` | `Weightless Void.mp3` | 0.18 | 首页、离开剧场、场景包默认 |
| `mission` | `Departure Point.mp3` | 0.26 | `apollo11` |
| `moments` | `Beyond the Event Horizon.mp3` | 0.24 | `spacexMoments` |
| `mars` | `Beyond the Event Horizon - Mars.mp3` | 0.24 | `tianwen1` |

- `playTrack(track, fadeMs)`：目标轨淡入，其它已创建音轨一律淡出并停播（同一音轨只允许一个渐变定时器，避免切场时两首同时响）；`fadeOutMusic()` 用于连续播放切换；`setMusicEnabled(true/false)` 合并并发任务，被浏览器自动播放策略拦截时返回 `false` 由 `AppShell` 在首次手势重试。
- 场景音乐映射在 `TheaterScene.vue` 的 `sceneMusicTrack()`；新增曲目需改 `MusicTrack` 联合类型、`SOURCES`、`VOLUMES`、`TRACKS`，并同步 `registry.ts` 的 `TRACKS` 白名单与 `packs/types.ts` 的 `audio.track` 类型。

## 9. 国际化（`web/src/i18n`）

- `locale = ref<'zh' | 'en'>('zh')`，`initLocale()` 从 `localStorage['scenario3d-locale']` 读取；`toggleLocale()` 切换并持久化。
- `t(key)` 查找顺序：`appMessages[locale] → messages[locale] → appMessages.zh → messages.zh → key`。
- `messages.ts` 为界面固定文案表（`theater.*`、`director.*` 等，沿用自原项目并持续扩充，按 zh/en 两套维护）；`appMessages.ts` 存放本应用自有文案（`app.*`、`status.*`、`hall.*`）。场景包的 `title/tag` 在注册时通过 `injectText` 写入 `messages.zh/en['pack.<id>.title' / '.tag']`。
- 场景包内可自由使用内联 `{ zh, en }`（推荐，随包自包含），卡片/目标/字幕/旁白都通过 `packText` 或 `locale.value` 取值，不在 `messages.ts` 里维护长文案。

## 10. 首页数据流

- `data/sections.ts` 导出 `HOME_SECTIONS: HomeSection[]` 与 `TOTAL_SCENES`：
  - 每个 section：`id/index/title/tagline/accent/scenes/comingSoon`；
  - 每个 scene：`id`（路由参数）、`title/subtitle/meta/blurb`、`accent`、`poster`（import 后的图片 URL）、`acts` 数量。
  - 现有栏目：01 航天名场面（3 个场景）、02 二战经典（`midway`）、03 古代战场 / 04 工程奇迹 / 05 未来世界（占位 `comingSoon: true`）。
- 新增场景时在对应栏目 `scenes` 数组追加一项，`id` 必须与场景包 `id` 一致；海报放到 `web/src/assets/<栏目>/` 并 `import`。

## 11. 中途岛场景设计摘要

> 详细节奏表、参数与模型清单见 [MIDWAY_SCENE.md](MIDWAY_SCENE.md)；文案唯一事实来源是 `packs/midway/timeline.ts` 与 `card.ts`。

- **模块划分**：

| 文件 | 职责 |
| --- | --- |
| `timeline.ts` | `MidwayActId`（prologue/prelude/firstWave/torpedo/dive/endgame）、`MIDWAY_ACT_MS`（198/40/40/35/42.5/45 秒=400.5s）、`MIDWAY_STEPS`（segments 字幕、narration 旁白、空 actions） |
| `card.ts` | `MIDWAY_CARD: DualCardSpec`（`layout:'dual'`）：7 个 step 的 `left/right` 与序幕 2 个 `stages`（54/198 `hidden`、168/198 双方指挥官；仅第 1、5 段有卡）；卡片以指挥官 `crew` 肖像或历史 `photo` 为主，不内嵌 3D 模型；所有引文与参数中英双语 |
| `targets.ts` | `MIDWAY_TARGETS: Record<string, TargetInfo>`，58 个暂停点选目标（7 航母 + 23 其他舰艇 + 16 驱逐舰 + 11 机型 + 中途岛机场） |
| `models.ts` | 31 个 GLB 的加载、归一（1 单位≈10m、舰艏/机头朝 +Z、吃水线/包围盒居中）、材质重着色、主副本缓存与卡片模型工厂 `createMidwayCardModel`；`createMidwayShowroomModel` 对赤城/大黄蜂优先加载 `midway/hd/` 高清版，否则回退标准模型 |
| `stage.ts` | `MidwayStage`：渐变天空着色器球（顶点着色器跟随相机避免远景裁切）、three.js `Water` 海面（512 反射目标、程序化法线贴图、`uSize=5.5`、`distortionScale` 0.85/1.9）、地平线雾、半球光+平行光、12 片云；7 套深蓝海色 `PALETTES`。构造后向 `Water` 注入深蓝海色：反射染色 `vec3(0.2,0.42,0.95)` 且 `reflectance*0.42`，最终 `mix(outgoingLight, vec3(0.003,0.03,0.09), 0.66)`；`fog.color = horizon.lerp(deep, prologue ? 0.78 : 0.62)` |
| `fx.ts` | `MidwayFx`：Sprite 粒子池（`fire/smoke/flak/splash/spark`）；`makeWakeTexture()` 生成 256×1024 舰尾航迹（画布下沿=近舰尾白沫，上沿=远端渐隐，V 形开尔文尾迹臂 + 横向波纹 + 细碎浪花，`destination-in` 纵向渐隐；`scene.ts` 中 `wakeMat` 透明度 0.42、尾迹平面约 `len×1.25`） |
| `scene.ts` | `MidwayScene implements SceneRuntime`：舰队与 70 架机群池、序幕四种编队（`ijnMain`/`ijnKido`/`midway`/`usFleet`）与扩大后的东岛沙盘（192 棵多叶团+分枝 InstancedMesh 树林 + 19 棕榈；夯土跑道/停机坪；`getPauseLookLimits()` 限高 minY 1.4）、各幕动画/镜头/伤害状态、按舰长定尺寸的尾迹平面、`setProgress` 时间轴同步、三维点选 `pickAt` |
| `index.ts` | 组装 `ScenePack`（`order:10`、`audio:'ambient'`、`end.keepAnimating+freeLook`、`camera.freeLook 3–420`、`models` 31 项、`targets`） |

- **镜头/时间线特点**：每幕在 `scene.ts` 内有独立 `setupXxx()/updateXxx(p)`，真实进度由导演机经 `driver.setProgress(progress)` 注入（`SceneRuntime.setProgress?`），`spent = progress × 时长`，首帧编译卡顿或低帧率时舞台、字幕与双卡仍严格同步；无播放器注入时退回按帧累计。镜头通过关键帧（`CamKey[]` + 平滑/CatmullRom 曲线）或跟随编队生成 `cameraGoal/lookGoal`，适配器做帧率无关的指数平滑（`1 - exp(-dt·k)`，60fps 下约等于旧版 0.08/0.1 插值）；`SceneRuntime.cameraCut` 置真时直接硬切到目标机位。中途岛在换幕与序幕编队模式切换（54/100/132/184s）时使用硬切，避免镜头横跨海面；大屏双卡固定在左右两缘，取景直接把编队保持在画面中部安全区，不再使用旧版单侧卡的 `shiftFraming()`。
- **序幕五段**：不切导演步骤，在 198 秒内（21 条字幕，五段不等长 54/46/32/36/30 秒）按 `p` 阈值确定性切换：`ijnMain`（0–54s 山本主力舰队：大和、长门、陆奥、凤翔（前移至 `(-56, -18)`）、川内 + 4 艘警戒驱逐舰；先高位全景推进，34–54s 镜头从舰首沿大和号左舷缓慢掠过主炮、副炮与舰桥特写，最后在舰尾收束）→ `ijnKido`（54–100s 南云四航母箱形队（航母间距约 960 m）+ 榛名/雾岛、利根/筑摩、长良、11 驱逐外圈（半径约 1.7 km）；不显示空中飞机；66–78s 贴近赤城号左舷（甲板/舰岛）特写，随后拉高绕至外侧展示四航母与警戒圈；密电破译与四对三对比仅以字幕交代，不与美军同框；本段不显示双卡）→ `midway`（100–132s 扩大后的东岛：沙滩约 228×148 单位、草地约 208×128、礁盘约 308×212，8 片林地共 192 棵 InstancedMesh 乔木 + 19 棵棕榈 + 20 丛林缘灌木；机场较旧版收缩，主跑道 96×5.2、斜跑道 80×4.0/72×3.4，停机坪 36×38/30×26/26×16/16×14，保留机库/营房/油库/塔台/防空阵地，水上飞机坡道外移至 `(66,58)`；22 架岸基飞机全部停放机场——西机坪 B-17E/B-26、东机坪 F4F/SBD/TBF、东南机坪 F4F/F2A/SBD、坡道旁 PBY，不安排起飞、滑跑、盘旋或通场；镜头改为四个贴近机坪/泥土跑道的近景（100–108s 沿夯土跑道推进、108–116s 东南机坪 F4F/F2A、116–124s 东机坪 SBD/TBF 与 PBY、124–132s 西机坪 B-17E/B-26），108/116/124s 硬切，不展示全岛俯瞰；跑道/停机坪为泥土与珊瑚土贴图（无混凝土白线），机坪旁树林为多叶团树冠 + 分枝；本段不显示双卡）→ `usFleet`（132–168s 第16特混舰队企业/大黄蜂与第17特混舰队约克城各自成队：企业号舰岛近景开场，再拉高俯瞰两队相隔的洋面，最后贴近约克城号右舷；舰艇相对距离较旧版拉开约 1.5 倍；本段不显示双卡）→ 指挥官收束（168–184s 仍在 `usFleet`，从约克城拉高俯瞰美军两支特混舰队；184s 硬切 `ijnKido` 南云四艘航母与护航圈，双方相隔数百海里、不同框）。序幕空中飞机全部隐藏（山本主力与机动部队零战直卫/护航编队不显示）；序幕与五幕海水统一为深蓝海色（`stage.ts` 注入深蓝 `deepSea` 混合）；序幕舰艇统一航向 `PROLOGUE_SHIP_YAW = 1.48`，让镜头看到舰体侧面；编队间距按真实编队关系示意压缩（日军航母箱形队约 600–700 m、护航外圈约 1 km；第16特混舰队企业/大黄蜂相距约 1.0 km、编队跨度约 1.4×2.2 km；第17特混舰队护航舰距约克城约 0.8 km；两支特混舰队中心相距约 1.7 km、最内侧护航舰间约 0.7 km 水域，「相距数百海里」为史实距离），舰卡/字幕注明「画面间距为示意压缩」；所有舰艇尾迹为近舰尾白沫 + 破碎湍流 + 弱 V 形开尔文渐隐贴图，尺寸随舰长缩放；序幕舰队以 0.55 单位/秒随镜头缓慢航行，并叠加轻微升沉/纵摇/横摇，各幕舰艇也有轻微涌浪晃动。
- **模型与贴图策略**：场景实例通过 `getMidwayMaster` 缓存主副本并 `clone(true)` 共享几何/材质；卡片/小窗预览走 `createMidwayCardModel` 每次独立加载，便于 `ModelPreview` 卸载时安全释放；展厅走 `createMidwayShowroomModel`，对有高清版的模型（`HD_MODEL_FILES`: `akagi`、`hornet`）加载 `static/models/midway/hd/<file>.glb`，否则回退标准模型。`MODEL_VERSION` 查询参数（当前 `'5'`）用于替换 GLB 后破除浏览器长期缓存。场景 LOD 与展厅 HD 的取舍：赤城 HD 247,577 面/场景 LOD 132,584 面（53.6%）；大黄蜂 HD 347,401 面/场景 LOD 170,909 面（49.2%）；HD 贴图 ≤2048 WebP，LOD 贴图 ≤1024 WebP，均 Meshopt 压缩。B-17E、B-26、九七舰攻无独立 `hd/` 目录，直接以高清重制版替换标准 GLB（B-17E 约 13.5 万面/26 贴图、B-26 约 10.6 万面/18 贴图 2048 宽、九七舰攻约 9.1 万面/23 贴图），剧场与展厅共用。
- **点选目标 id 映射**（同名模型复用）：`mutsu→mutsu`、`kirishima→kirishima`、`sendai→sendai`、`tone1→tone`、`tone2→chikuma`、`isuzu→nagara`、`kagero1..11→arashi/hagikaze/nowaki/maikaze/kazagumo/makigumo/yugumo/isokaze/urakaze/tanikaze/hamakaze`、`mainDd1..4→ayanami/isonami/shikinami/uranami`、`neworleans1..3→neworleans/minneapolis/astoria`、`porter1..6→phelps/worden/balch/porter/hammann/hughes`；详见 `scene.ts` 的 `FLEET_TARGET` 与 `targets.ts`。

## 12. 性能、兼容与健壮性设计

- **首屏分包**：路由懒加载 `Home`/`TheaterScene`；`createDriver` 动态 `import('./drivers/ThreeAdapter')`；场景包 `runtime` 动态 `import('./scene')`；卡片模型/场景模型按需加载，音频 `preload='none'`。
- **加载体验**：`useScene` 负责 loading/error 状态；运行时 `ready` 完成后才淡入；`attachRenderer` 允许运行时提前创建 PMREM 等 GPU 资源。
- **渲染性能**：像素比上限 2；持续低于约 33fps 时降分辨率（步进 0.1/0.15，下限 0.75，3 秒冷却，不回升）；中途岛飞机以对象池复用（总计 70 架），爆炸/烟雾用 Sprite 池；海面反射目标 512×512；场景雾裁远 170–860（序幕 520–3000）使远处水天融合；中途岛树林的 192 棵树合并为树干/分枝/叶团 3 个 `InstancedMesh`（约 1152 个不规则叶团实例），尾迹共享同一材质与贴图，避免成片树木与尾迹增加绘制调用。
- **主线程卡顿保护与时间同步**：中途岛舞台优先采用导演机每帧注入的 `setProgress(progress)`（真实墙钟进度）驱动 `spent`，不受帧率影响；独立的按帧累计模式 `dt` 上限 0.25s。ThreeAdapter 普通 `dt` 上限 0.1s，避免切回标签页时大跳导致穿模/瞬移。
- **旧分片自愈**：`main.ts` 监听 `vite:preloadError` 与路由动态加载失败，使用 `sessionStorage['scenario3d-stale-chunk-reload']`（15 秒内只刷新一次）自动刷新，解决发布新版后旧页面持有旧入口导致分包 404。
- **连续播放过渡**：`director/sceneTransition.ts` 用 session 标记（`markSceneFadeIn` / `consumeSceneFadeIn`）让下一个场景淡入，切换前 250ms 渐隐并淡出音乐。
- **响应式**：首页 3 列→2 列→1 列；剧场卡片在移动端折叠为底部抽屉；目标小窗、HUD、控制栏均有 ≤700px 适配；竖屏相机自动拉远并在适配器内动态扩展远裁面。

## 13. 质量保障与已知限制

**检查手段**：`npm run typecheck`、`npm run scene:check`、`npm run build`；浏览器验收脚本位于 `.tools/verify`（见 [DEVELOPMENT.md](DEVELOPMENT.md#9-自动化验证)）。模型展厅使用 `.tools/verify/showroom-check.cjs` 逐件加载全部 46 件展品并覆盖筛选、搜索、键盘、深链、移动端与全屏。

**已知限制 / 后续可演进点**：

1. **无单元测试框架**：目前以类型检查 + `scene:check` 静态校验 + Playwright 无头脚本为主；若长期迭代建议引入 Vitest 覆盖 `validatePack`、`packText`、`DirectorPlayer` 与 `MidwayScene.pickAt` 的纯逻辑部分。
2. **内置航天场景耦合在适配器**：`apollo11/tianwen1` 仍通过 `missionId` 在 `ThreeAdapter` 中特判，未迁移到 `SceneRuntime` 契约；新场景请优先使用场景包。
3. **无头/低性能环境下场景时钟与墙钟可能短暂错位**：场景包 `spent` 按 `dt` 上限累加，而导演机步骤计时用 `performance.now()`；当首帧着色器编译或读盘极慢造成长帧时，画面可能落后字幕数秒（正常桌面 GPU 上不明显）。暂停后字幕已冻结在对应分段，不会漂移。
4. **旁白暂无语音**：`NarrationText.audio` 字段预留但未使用，目前为字幕呈现。
5. **首页数据手写**：`sections.ts` 的幕数/时长/简介与场景包需手动同步；`scene:check` 不校验首页。
6. **场景包 `targets` 仅暂停时可用**：结束自由观察阶段没有点选（如需支持可在 `pickEnabled` 与 `ThreeAdapter` 处放开，但需单独设计避免与 OrbitControls 冲突）。
7. **中途岛模型替代**：大和＝武藏模型、长良＝五十铃、筑摩＝利根、明尼阿波利斯/阿斯托利亚＝新奥尔良、部分驱逐舰用阳炎级同名模型；均已在 `targets.ts` 的 `meta/summary` 标注并在 `THIRD_PARTY_NOTICES.md` 记录。
8. **发布前合规**：SpaceX 部分照片/概念图版权归 SpaceX 或经媒体转载，`THIRD_PARTY_NOTICES.md` 中标注为「对外发布前请确认使用许可」；上线前需复核或替换。

## 14. 模型展厅（`/#/showroom`）

- **定位**：面向正式上线的常设「展厅环节」，既可直接对外展示馆藏，也可作为各剧场场景的模型索引页。
- **数据模块 `web/src/data/showroom.ts`**：
  - `SHOWROOM_SECTIONS`：两大分类 `midway`（中途岛海战，强调色 `#d9a45b`，舰种分组 carrier/battleship/lightCarrier/cruiser/destroyer/aircraft）与 `space`（航天探索，`#6db6ff`，apollo/spacex/tianwen）。
  - `SHOWROOM_EXHIBITS: ShowroomExhibit[]`（46 件）：`id / section / group / tone / sideTag / name / type / meta / summary / modelNote / specs / file / theaterId / keywords / load`，所有文本为双语 `Text`，`keywords` 汇总中英文名称、型号、文件与小传用于搜索。
  - **中途岛 27 件**由 `MIDWAY_TARGETS` 生成（复用史实简介与参数），`load: () => createMidwayShowroomModel(key)` 每次返回全新实例（赤城、大黄蜂为 `hd/` 高清版，`file` 与 `modelNote` 标注高清/简化档位）；同名/替代模型标注（大和＝武藏、长良＝五十铃、利根＝筑摩、阳炎级/波特级代表舰等）通过 `override` 与 `modelNote` 保持透明。
  - **航天 15 件**：阿波罗 5 件（土星五号用 `loadApolloShowcaseModel()` 把分级箭体 + CM/SM/LES 总装为完整火箭；CM/SM/LM/LES 为根目录 GLB）、SpaceX 6 件（猎鹰 9 号一级用 `loadFalconFirstStage()`、Starman+Roadster 用 `loadStarmanCard()`、Starmind 为 `buildStarmind()` 程序化几何、火星基地用 `loadMarsBaseCamp()` 隐藏自带方形地形后居中归一化）、天问一号 4 件（长征五号、祝融号为根目录 GLB；天问一号环绕器用 `buildTianwenOrbiter(1)`、天问一号着陆平台用 `buildTianwenLander(1)`，与剧场场景同源的程序化几何）。
  - 40 个 GLB 全部收录，另有 3 个程序化模型（Starmind、天问一号环绕器、天问一号着陆平台）；`DEFAULT_EXHIBIT_ID = 'enterprise'`。
- **`ShowroomStage.vue` 渲染要点**：
  - 独立 `WebGLRenderer`（antialias、alpha、ACESFilmic、sRGB，像素比上限 2），`RoomEnvironment` + `PMREMGenerator` 生成环境反射（`environmentIntensity ≈ 0.58`），半球光 + 主/辅/轮廓三向平行光；展台为程序化圆盘、同心环与径向渐变接触阴影，随分类强调色变化；canvas CSS 尺寸固定为 100% 宿主尺寸（高 DPR 下仍与舞台对齐）。
  - 模型加载后按包围盒水平居中、底面贴地（`y=0`），相机以球面方向（方位 0.68、俯仰 1.2）用 8 个包围盒角点投影做二分求最小距离（NDC 上限 0.84，为顶部工具栏/底部 HUD 留白）；`controls.minDistance/maxDistance = fit×0.35 / fit×3.2`，`enablePan=false`，拖动期间暂停自动旋转；尺寸变化时保持当前观察方向与相对缩放。
  - 统计 `triangles / meshes / materials / textures` 经 `stats` 事件交给右侧档案；线框遍历模型材质切换 `wireframe`；`resetView()` 暴露给页面「重置视角」；切换/卸载时完整释放几何、材质、贴图、环境贴图、PMREM 与渲染器；异步加载带 token 防止竞态。
- **`Showroom.vue` 交互**：
  - 桌面三栏：`collection`（272px，可滚动分组目录）| `stage`（自适应）| `info`（340px，可滚动档案）；≤1360px 收窄侧栏，≤1080px 单列滚动且顺序变为舞台 → 档案 → 目录（移动端目录限高滚动，舞台 54vh/≥290px）。
  - 顶部：分类 chips（全部 42 / 中途岛 27 / 航天 15）、选中分类后的舰种 chips、搜索框；筛选后若当前展品不在结果中自动切到首个匹配；无结果展示空状态与「清除筛选」。
  - 舞台工具条：自动旋转 / 线框 / 重置视角 / 全屏（`stage-shell.requestFullscreen()`，`document.fullscreenEnabled` 才显示）；底部 HUD 显示序号/总数、名称、类型与操作提示；两侧上一件/下一件；键盘 ← → 切换（输入框聚焦时忽略）。
  - 选中展品写入 `?model=<id>`（`router.replace`），`route.query.model` 变化（浏览器前进/后退）同步选中并滚动目录；`AppShell` 的 `RouterView` key 使用 `route.path` 避免 query 变化重建 WebGL。
  - 右侧档案：阵营/类型标签、名称、元信息、简介、模型说明（如有）、档案参数、模型数据（未加载完成显示 `—`）、源文件、同名 `theaterId` 的「在剧场中查看」入口与许可提示。
- **接入位置**：路由 `router/index.ts`；顶栏 `AppShell.vue`（`hall.nav`，移动端保留）；首页 Hero 入口 `Home.vue`（`.hall-entry`）；文案 `i18n/appMessages.ts` 的 `hall.*`（zh/en）。
