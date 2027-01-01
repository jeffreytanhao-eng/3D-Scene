# 开发指南 · 3D名场面（3D Moments）

> 面向接手开发的工程师 / AI IDE。先读 [README.md](../README.md) 了解项目全貌，再按本文操作；架构原理见 [DESIGN.md](DESIGN.md)，中途岛逐幕细节见 [MIDWAY_SCENE.md](MIDWAY_SCENE.md)。

## 1. 环境与常用命令

- **Node.js 18+ / npm**（建议 20 LTS）；**Chrome**（仅自动化验收脚本需要，位于 `C:\Program Files\Google\Chrome\Application\chrome.exe`）。
- 依赖仅 3 个运行时包：`vue@^3.5`、`vue-router@^4.5`、`three@^0.186`；其余为 Vite / TypeScript / Sass / `vite-plugin-static-copy` 开发依赖。**没有 ESLint / Prettier / 单元测试框架**（保持现有风格即可，新代码以 `vue-tsc` 严格模式通过为准）。
- 首次拉取或换机后执行 `npm install`。

| 命令 | 说明 | 何时运行 |
| --- | --- | --- |
| `npm run dev` | Vite 开发服务器 `http://127.0.0.1:1234` | 日常开发 |
| `npm run typecheck` | `vue-tsc --noEmit` | 每次改完 TS/Vue 后 |
| `npm run scene:check` | 通过 Vite SSR 加载 `packs/index.ts`，校验场景包结构、路由解析、内置分镜引用并打印清单/时长 | 改场景包或分镜后 |
| `npm run build` | `vue-tsc --noEmit && vite build` → `dist/`（自动复制 `static/models/*` 到 `dist/assets/models`，静态目录递归复制） | 交付前 |
| `npm run preview` | 预览 `dist/` | 检查构建产物 |

> Windows PowerShell 5 不支持 `&&`；请逐条运行，或用 `; if ($LASTEXITCODE -eq 0) { ... }` 串联。

## 2. 工程约定

- 路径别名 `@` → `web/src`（`vite.config.ts` 与 `tsconfig.json` 同步配置）。
- TypeScript `strict: true`；Vue 单文件组件 `<script setup lang="ts">`；样式优先 `scoped` + `global.scss` 变量 / `.oe-panel` 公共类。
- **所有成品资源必须在项目目录内**：
  - 3D 模型：`static/models/`（根目录航天类）与 `static/models/<packId>/*.glb`（各场景包目录，如 `static/models/midway/`）；
  - 图片/贴图/海报/音频：`web/src/assets/...`、`web/src/audio/`，通过 `import` 引入由 Vite 打包；
  - 构建时 `viteStaticCopy` 只把 `static/models/*` 复制到 `dist/assets/models/`，所以**模型源文件一律放 `static/models`**，不要放 `public/`（项目 `publicDir: false`）。
- 场景包 id 使用 camelCase（`/^[a-z][a-zA-Z0-9]*$/`），目录名与 `id` 一致，如 `spacexMoments`、`midway`。
- 新增/替换第三方素材（模型、贴图、照片、音乐）**必须**同步更新根目录 `THIRD_PARTY_NOTICES.md`（作者/来源 URL/许可/本项目修改）。
- `.tools/` 为本地开发工具目录（已加入 `.gitignore`），不参与 Vite 构建与类型检查，可随机器迁移或重建。

## 3. C 盘占用与临时目录约定

之前制作模型时的原始压缩包、解压目录、转换中间文件曾占用 C 盘约 9 GB，已于清理并全部迁移到项目内。接手后请保持以下习惯：

1. **模型下载/解压/转换中间产物** 放在 `D:\project\3D Scenario\.tools\tmp\...`（或其它 D 盘目录），完成后只把最终 GLB 放进 `static/models`，中间文件定期删除。
2. 运行 Vite / 无头 Chrome / 验收脚本前，把临时目录重定向到项目内（PowerShell）：
   ```powershell
   $env:TEMP='D:\project\3D Scenario\.tools\tmp'; $env:TMP=$env:TEMP; $env:TMPDIR=$env:TEMP
   ```
   这样 Vite 缓存、Playwright 临时配置、截图默认都会落到 `.tools\tmp`，不再增长 C 盘。
3. `.tools/verify` 与 `.tools/gltf-tools` 自带 `node_modules`（约几十 MB），已位于 D 盘；**不要**把它们复制回 `%TEMP%`。
4. 定期清理：`Remove-Item 'D:\project\3D Scenario\.tools\tmp\*' -Recurse -Force`；必要时 `npm cache clean --force` 释放 C 盘 npm 缓存。
5. Playwright 的浏览器二进制默认仍在 `%LOCALAPPDATA%\ms-playwright`（约 1.8 GB，多版本共用）；当前脚本是 `playwright-core` 直接启动系统 Chrome，不依赖这里面的浏览器。若 C 盘紧张，可在确认无其它项目使用后清理旧版本。

## 4. 新增一个场景包（自动接入）

### 4.1 最小目录

```text
web/src/packs/demo/
├─ index.ts      # 默认导出 ScenePack（自动发现入口）
├─ timeline.ts   # MIDWAY_STEPS 等价的分镜数据（建议拆出，便于与 scene 共用时长常量）
├─ card.ts       # 卡片数据（可选）
├─ targets.ts    # 暂停点选目标表（可选）
└─ scene.ts      # SceneRuntime 实现（动态 import）
```

在 `web/src/packs/demo/index.ts` 中默认导出 `ScenePack` 即完成注册；**不需要改** `packs/index.ts`、`registry.ts`、路由或任何中心文件。

### 4.2 最小可用模板

```ts
// web/src/packs/demo/index.ts
import type { ScenePack } from '../types'
import { DEMO_STEPS } from './timeline'

const pack: ScenePack = {
  id: 'demo',
  version: '1.0.0',
  engine: 'space',
  accent: '#6db6ff',
  order: 80,
  title: { zh: '示例场景', en: 'Demo Scene' },
  tag: { zh: '一句副标题', en: 'One-line tagline' },
  enabled: true,
  audio: { track: 'ambient' },
  end: { keepAnimating: true, freeLook: true },
  camera: { freeLook: { minDistance: 2, maxDistance: 80 } },
  steps: DEMO_STEPS,
  runtime: (scene) => import('./scene').then(({ DemoScene }) => new DemoScene(scene)),
  card: {
    layout: 'single',
    side: 'right',
    acts: {
      intro: {
        eyebrow: { zh: '第一幕', en: 'ACT I' },
        title: { zh: '卡片标题', en: 'Card Title' },
        meta: { zh: '说明', en: 'Meta' },
        params: [
          { label: { zh: '参数', en: 'Param' }, value: '42' }
        ],
        quote: { zh: '引用文字', en: 'Quote text' }
      }
    }
  }
}

export default pack
```

```ts
// web/src/packs/demo/timeline.ts
import type { SceneStep } from '@/director/schema'

export const DEMO_ACT_MS = { intro: 20000 } as const

export const DEMO_STEPS: SceneStep[] = [
  {
    id: 'intro',
    durationMs: DEMO_ACT_MS.intro,
    narration: { zh: '整幕旁白文案……', en: 'Full narration for the act…' },
    actions: [],
    segments: [
      { atMs: 0, caption: { zh: '第一句字幕', en: 'First caption' } },
      { atMs: 6000, caption: { zh: '第二句字幕', en: 'Second caption' } }
    ]
  }
]
```

```ts
// web/src/packs/demo/scene.ts
import * as THREE from 'three'
import type { SceneRuntime } from '@/engine/types'
import { DEMO_ACT_MS } from './timeline'

export class DemoScene implements SceneRuntime {
  readonly cameraGoal = new THREE.Vector3(0, 3, 10)
  readonly lookGoal = new THREE.Vector3(0, 1, 0)
  readonly hideBaseEnvironment = true
  readonly ready: Promise<void>
  private spent = 0
  private mesh: THREE.Mesh

  constructor(private scene: THREE.Scene) {
    this.mesh = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshStandardMaterial({ color: 0x4da3ff }))
    this.scene.add(this.mesh)
    this.ready = Promise.resolve()
  }

  setPhase(phase: string): void {
    if (!(phase in DEMO_ACT_MS)) return
    this.spent = 0
    // 重置本幕对象状态 / 相机目标
  }

  update(dt: number): void {
    const step = Math.min(Math.max(dt, 0), 0.05)
    this.spent += step
    const p = Math.min(1, this.spent / (DEMO_ACT_MS.intro / 1000))
    this.mesh.rotation.y = p * Math.PI * 2
    this.cameraGoal.set(Math.cos(p * 0.8) * 10, 3, Math.sin(p * 0.8) * 10)
  }

  dispose(): void {
    this.mesh.geometry.dispose()
    ;(this.mesh.material as THREE.Material).dispose()
    this.scene.remove(this.mesh)
  }
}
```

### 4.3 注册校验规则（`registry.ts` / `npm run scene:check`）

- `id` 匹配 `/^[a-z][a-zA-Z0-9]*$/` 且不重复；`engine` 只能 `'space'`；`accent` 非空；`order` 为数字；`title/tag` 为合法 `Text`。
- `steps` 非空；每步 `id` 非空且唯一、`durationMs > 0`、`narration.zh` 非空。
- `card.acts` 的每个 key 必须是某个 `step.id`；`DualCardSpec` 同理，`stages` 可选。
- `runtime` 若提供必须是函数；`audio.track` 只能 `ambient | mission | moments | mars`。
- `title/tag` 支持字符串、内联 `{zh,en}` 或 `{i18n:'some.key'}`；注册时内联文本写入 `messages` 的 `pack.<id>.title` / `pack.<id>.tag`。

### 4.4 卡片类型与模型

- **单侧卡** `CardSpec`（`layout: 'single'` 或缺省）→ 渲染 `PackCard`（SpaceX 时刻采用，`card.ts` 中 `MOMENTS_CARD` 是范例）。
- **双主角卡** `DualCardSpec`（`layout: 'dual'`）→ 渲染 `DualPackCard`，每幕 `{ left, right, stages? }`；中途岛 `card.ts` 是完整范例。`stages` 的 `at` 为当前步骤进度 0–1，`DualPackCard` 以基础 `left/right` 为底，依次用 `progress >= at` 的 stage 覆盖。
- `CardAct.model.key` 引用 `pack.models` 的 key；工厂必须**每次返回新实例**（卡片卸载时 `ModelPreview` 会释放它）。场景运行时如也使用这些 GLB，请像 `midway/models.ts` 一样做「主副本缓存 + `clone(true)`」，卡片走独立加载。
- 可用 `CardAct.photo` / `crew` / `parts` / `params` / `quote`；文本一律支持内联双语。

### 4.5 接入首页

在 `web/src/data/sections.ts` 对应栏目 `scenes` 中追加（海报 import 到 `web/src/assets/...`）：

```ts
{
  id: 'demo', // 必须与 pack.id 一致，首页链接到 /#/theater/demo
  title: { zh: '示例场景', en: 'Demo Scene' },
  subtitle: { zh: '副标题', en: 'Subtitle' },
  meta: { zh: '2026 · 1 幕 · 20 秒', en: '2026 · 1 act · 20s' },
  blurb: { zh: '简介……', en: 'Blurb…' },
  accent: '#6db6ff',
  poster: demoPoster,
  acts: 1
}
```

> `meta` / `acts` / `blurb` 需手动与实际时间线保持一致；`scene:check` 不会校验首页。

## 5. 修改分镜 / 字幕 / 卡片 / 目标

### 5.1 增加或调整一幕

1. `timeline.ts`：在 `MIDWAY_ACT_MS`（或各包时长常量）与 `MIDWAY_STEPS` 同步增加 `id`、`durationMs`、`narration`、`segments`；`segments` 的 `atMs` 升序且小于 `durationMs`。
2. `scene.ts`：`MidwayActId` 联合类型加入新 id；`setupAct` / `updateAct` 分派新分支；准备 `setupXxx()` 重置本幕舰机与视觉状态、`updateXxx(dt, p)` 推进动画与镜头（`p = spent / 时长`）。如果共用池对象，确保每幕开始重置可见性/位置/旋转（参考 `setPhase` 通用重置）。换幕或幕内分段需硬切镜头时，把 `this.cameraCut = true`（适配器下一帧直接对齐 `cameraGoal/lookGoal` 并自动清零）。
3. `card.ts`：为新 `step.id` 增加 `left/right`（缺 card 时对应幕不显示卡片，但建议补齐）；同一幕内需要换卡时用 `stages: [{ at, left, right }]`，`at` 必须与 `scene.ts` 的分段阈值、字幕节点对齐。
4. 若时长变化：检查所有依赖固定秒数的阈值与文案编号。中途岛当前为 **6 步 / 400.5 秒**（`prologue 198s → prelude 40s → firstWave 40s → torpedo 35s → dive 42.5s → endgame 45s`）：
   - `prologue`：21 条字幕、五段不等长（54/46/32/36/30 秒），双卡 `stages.at=54/198（hidden）、168/198`（第 2–4 段无卡片，仅第 1、5 段有卡），`updatePrologue` 的编队模式阈值 54/100/132/184s（ijnMain → ijnKido → midway → usFleet → ijnKido；184s 硬切南云四航母，双方相隔数百海里、不同框）；山本主力与机动部队不显示空中飞机；中途岛段所有岸基飞机停放机场；`timeline.ts` 的字幕 `atMs` 为 0/12000/24000/34000/44000/54000/66000/78000/88000/100000/108000/116000/124000/132000/141000/150000/159000/168000/176000/184000/191000；
   - `prelude`（第一幕，合并原战前设伏与拂晓发现）：8 条字幕，`p` 阈值 0.25（美军编队→日军机动部队）、0.375（暮色→拂晓，同时 `stage.applyPalette('prelude'|'contact')` 切换配色）；基础卡→0.4 切 PBY/零战；
   - `firstWave`（第二幕，空袭中途岛与换装两难 + 陆航反击）：8 条字幕，`p` 阈值 0.375（0–15s 空袭段→15–30s 换装段）、0.75（30–40s 陆航反击段）；空袭段内部按 `pa = p / 0.375` 归一化沿用 `bombTimes`、野猫 0.54–0.975 区间；基础卡（野猫/九七舰攻）→0.375（右侧换赤城·换装两难）→0.75（左侧换 B-17E/B-26 岸基轰炸机）；
   - 标题/幕号（第三至第五幕）、`sections.ts` 的 `meta`/`acts`（`序幕 + 五幕 · 400.5 秒`，`acts: 6`）同步修改；`npm run scene:check` 只校验卡片 key 是否对应步骤，不会校验幕号文案与首页。
5. 首页 `sections.ts` 的 `meta`/`acts` 手动同步；跑 `npm run typecheck && npm run scene:check && npm run build`。

### 5.2 字幕 / 旁白 / 文案规范

- 字幕 `caption`、旁白 `narration`、卡片文本、目标详情均建议内联双语 `{ zh, en }`，中英都要写；英文保持简洁自然，避免直译腔。
- `caption` 是画面底部唯一展示的文本，按 `atMs` 切换；`narration` 不应包含与画面无关的冗余内容（目前不直接显示，作为完整旁白稿与未来配音文案）。
- 修改 `segments` 时注意导演机 `caption()` 的截断逻辑：取最后一个 `atMs <= elapsed`；第一段建议 `atMs: 0`。

### 5.3 增加暂停点选目标

1. 场景中给可点选根对象设置 `root.userData.targetId = 'xxx'`（注意：同一个 GLB 复用的多个实例可用不同 id，参考 `FLEET_TARGET`）。
2. 在 `targets.ts` 增加 `'xxx': TargetInfo`（`name/type/faction/summary/specs/modelKey?`）。
3. 若 `modelKey` 指向的模型不在 `pack.models`，在 `index.ts` 的 `models` 注册（如 `val`、`nagato` 等中途岛补充项）。
4. 确认 `runtime.pickAt` 能把该对象纳入可见根列表并能沿父链找到 `targetId`；避免把大尺寸透明片（尾迹、光晕）加入普通网格拾取（中途岛对 wake 关闭了 `raycast`）。
5. 修改后按第 9 节做浏览器点选验证。

## 6. 3D 模型管线（新增 / 替换模型）

> 现有模型全部为免费/开放许可来源，管线脚本在 `.tools/gltf-tools` 与 `.tools/verify`，均为临时工具（非运行时依赖）。更换机器后先确认脚本中的绝对路径（Chrome 路径、模型工作目录、端口等）。

### 6.1 来源与合规

- 优先 Sketchfab **CC BY** 模型或 3D Warehouse 免费模型；下载时保存作者、来源 URL、许可信息。
- **禁止**使用来源不明的提取模型（版权风险）。
- 在 `THIRD_PARTY_NOTICES.md` 登记：素材名、作者、来源 URL、许可、本项目修改（减面、贴图转 WebP、材质重着色、去除水面底座、同名模型代表等）。
- 场景/卡片若使用「同级舰模型代表某舰」，需在 `targets.ts` 的 `meta/summary` 或卡片中如实注明。

### 6.2 常用流程

1. **Sketchfab 下载**（`.tools/verify`）：
   - `fetch-sketchfab.cjs` / `fetch-fleet.cjs` / `fetch-fleet-fast.cjs` 按模型 uid 获取下载地址并下载 zip（CDN 慢时用 `fetch-fleet-fast.cjs` 的 8 线程 Range 分段 curl）；
   - 中途岛高清飞机替换用 `fetch-midway-hd.cjs`（读取 `~/.sketchfab-token`，下载 helijah 的 B-17 与九七舰攻 OBJ 包、mgg8 的 B-26G GLB 到 `.tools/tmp/midway-air/`）；
   - 解压外层 zip 后可能还有内层 zip；工作目录建议放 `.tools/tmp/...`，不要长期放 C 盘 `%TEMP%`。
2. **3D Warehouse**：`get-3dw.cjs <entityId>` 调 `https://3dwarehouse.sketchup.com/warehouse/v1.0/entities/<id>?lang=en`，取 `binaries.glb.contentUrl` 下载 GLB。若模型自带水面/泳池等底座网格，用 `gltf-tools/strip-mats.cjs` 按材质名正则（如 `water|pool`）剔除对应 primitive。
3. **OBJ/MTL → GLB（带贴图，如 helijah 的 B-17 / 九七舰攻）**：
   - `obj-convert-server.cjs`（端口 4333）提供 `obj-convert.html` 与 OBJ/MTL/贴图目录；`run-obj-convert.cjs <job> <outName> [optsJson]` 用无头 Chrome + `MTLLoader`/`OBJLoader`/`GLTFExporter` 转换，结果保存到 `.tools/tmp/midway-air/out/`；`JOBS` 在服务脚本中登记，`MTL_FILES`/`MAT_DEFAULTS` 在转换页脚本中登记；
   - 转换产物可能仍有十余万面、上百个 primitive，进入 `optimize-midway-air.cjs` 优化；
   - 转换页/服务需与模型文件一并准备，完成后关闭 4333 端口进程。
4. **减面与飞机优化**：
   - 舰船通用：`gltf-tools/decimate.cjs <in.glb> <out.glb> <ratio> <error>`（先按位置焊接顶点，再用 meshoptimizer 简化并保留代表性顶点属性）；目标：舰船单模型 **0.2–1.8 MB / 约 2.6–8.4 万面**；先用 `viewer-server.cjs`（端口 4321）或 `gltf-tools/stats.cjs` 检查轮廓/贴图/朝向；
   - 飞机专用：`node .tools/verify/optimize-midway-air.cjs <job>`，在脚本 `JOBS` 中配置 `src/out/mode/ratio/error/texSize/webpQuality`：
     - `mode: 'wt'`：按位置焊接 → `simplify` → 重算法线 → 贴图 WebP（仅当 `texSize > 0` 时等比缩放，避免把非正方形贴图拉伸）→ Meshopt；B-17E（ratio 0.14）与九七舰攻（ratio 0.28）走此模式；
     - `mode: 'glb-tex'`：保留原 GLB 几何与 UV，仅做 `simplify` + 贴图 WebP + Meshopt；B-26G（ratio 0.55）走此模式；
     - 统计脚本需注册 `meshopt.decoder`（`io.registerDependencies({ 'meshopt.decoder': MeshoptDecoder })`），否则读取压缩 GLB 会报扩展依赖缺失。
5. **贴图与容器优化**（`.tools/gltf-tools` 内 `node_modules/.bin/gltf-transform.cmd`）：
   ```powershell
   & 'D:\project\3D Scenario\.tools\gltf-tools\node_modules\.bin\gltf-transform.cmd' optimize in.glb out.glb --texture-compress webp --texture-size 512 --compress meshopt --palette false
   ```
   运行时用 `GLTFLoader` + `MeshoptDecoder` 加载（见 `midway/models.ts` 的 `loadRaw`）。
6. **放入项目并登记**：
   - 复制最终 GLB 到 `static/models/<packId>/<file>.glb`（展厅高清版放同目录 `hd/<file>.glb`，见 6.2.1）；
   - 更新 `packName/models.ts`：`MODEL_FILES`、`MidwayModelKey`、`CARRIERS`（`length`＝真实舰长/10，单位≈10m；`kind` 重着色类型）或 `CRAFT`（`length`＝真实机长/10，`rotateY` 修正轴向）；有高清版的 key 同时登记到 `HD_MODEL_FILES`；
   - **替换同名文件时必须递增 `MODEL_VERSION`**（当前为 `'6'`），否则浏览器可能命中旧缓存；
   - 需要卡片/点选预览时，在 `index.ts` 的 `models` 与 `targets.ts` 的 `modelKey` 加上对应 key。
7. **朝向与归一**（`models.ts`）：
   - 舰船：自动将长轴对齐 Z；采样世界点判断窄端为舰艏 → 旋转使舰艏朝 `+Z`；按 `length` 缩放；`y` 位置使约 22% 高度沉入水面（吃水线 y≈0）。若自动判定受甲板外飘干扰，用 `BOW_FLIP` 固定翻转；
   - 飞机：机头 +Z、按机长缩放、包围盒居中；`CRAFT.rotateY` 可预旋转；野猫模型已移除异常放大的螺旋桨网格 `Helice_MAT` 与 `Helice_CTRL` 旋转控制圆环（Line），`noFlip` 固定机头 +Z，并在归一化后补一副静止的三叶螺旋桨；
   - `CarrierKind` 重着色：`us`（3DW 约克城，白壳→蓝灰）、`kaga`（3DW 加贺）、`wt`（War Thunder 与全斗焕 PBR 模型，如企业/赤城/大黄蜂/苍龙/飞龙/龙骧，保留原贴图仅统一粗糙度/环境反射）；**凤翔号**在 `buildPrepared` 中直接走 `hosho.ts` 的程序化精细模型（`createHoshoModel()`：全通木甲板与甲板贴图、舰体侧板贴图、右舷舰桥/三脚桅、折叠烟囱、炮廓/高炮、救生艇、吊车、旭日旗与 B4Y 舰攻），不再加载旧 `hosho.glb`。
8. **海面法线贴图**：`verify/make-water-normals.py` 生成 512×512 可无缝平铺的正弦波法线图（`strength 5.5`、42 个波），输出到 `web/src/assets/ww2/waternormals.jpg`。这是本项目自生成素材，不是第三方贴图。

### 6.2.1 双画质：展厅高清版（HD）与场景简化版（LOD）

赤城、大黄蜂等原本低模的军舰已换成高清源模型，并拆成两档：

| 模型 | 展厅 HD（`midway/hd/`） | 场景 / 卡片 LOD（`midway/`） | 说明 |
| --- | --- | --- | --- |
| 赤城 `akagi` | 200,425 网格面（实例化绘制 247,577 面）/ 2048 WebP（6.2 MB） | 132,584 面（53.6%）/ 1024 WebP（1.66 MB） | 全斗焕 `AKAGI3.fbx`；CC BY-NC-SA 4.0（非商业，见 `THIRD_PARTY_NOTICES.md`）；展厅「模型数据」按网格统计显示 200,425 |
| 大黄蜂 `hornet` | 347,401 面 / 2048 WebP（6.58 MB） | 170,909 面（49.2%）/ 1024 WebP（2.42 MB） | 全斗焕 `Hornet.fbx`；CC BY 4.0；转换时移除 9 个重复 `wing_l*` 节点 |

- **加载路径**：`models.ts` 的 `buildPrepared(key, hd)` 在 `hd` 为真或 `key === 'akagi'` 时读取 `hd/` 高清版（赤城是序幕第二段近景主角，场景/卡片也直接用高清版）；其余场景主副本与卡片只读标准 LOD 文件；`ShowroomStage` 通过 `createMidwayShowroomModel` 读 `HD_MODEL_FILES` 中登记的 `hd/<file>.glb`，未登记则回退标准文件。两档都走同一套归一、重着色与释放流程。
- **FBX → GLB（全斗焕 / Sketchfab 原始包）**：
  1. `verify/fbx-convert-server.cjs`（127.0.0.1:4333）提供 `fbx-convert.html`、本地 three 模块与贴图按文件名重映射（Sketchfab 的 FBX 常把 `.jpeg` 写成 `.jpg`、大小写/目录不一致，服务器按去扩展名的 basename 匹配 `textures/` 实际文件）；
  2. `node verify/run-fbx-convert.cjs <job> <raw.glb> '{"maxTextureSize":2048,"dropRegex":["^wing_l\\d+$"]}'`：无头 Chrome 用 `FBXLoader` 解析 → 材质统一转 `MeshStandardMaterial` → `GLTFExporter` 二进制导出（`maxTextureSize` 限制贴图边长）；`job` 在服务器 `JOBS` 中登记 FBX 与贴图目录；
  3. 用 `gltf-transform prune` 清理未引用节点/贴图，再进优化流程。
- **优化命令（`.tools/gltf-tools`）**：
  - HD：`gltf-transform optimize raw.glb hd.glb --simplify false --texture-compress webp --texture-size 2048 --palette false --compress meshopt --join true`；
  - LOD：先 `gltf-transform prune raw.glb pruned.glb` → `node decimate.cjs pruned.glb lod_dec.glb 0.5 0.05` → `gltf-transform optimize lod_dec.glb lod.glb --simplify false --texture-compress webp --texture-size 1024 --palette false --compress meshopt --join true`；
  - `decimate.cjs` 已兼容 GLTFExporter 导出模型中「多个 primitive 共享同一 POSITION accessor」的情况（不释放原属性 accessor）；减面比例建议 0.45–0.55，保证场景仍清晰。
- **新增/替换高清模型**：重新生成 `static/models/midway/hd/<key>.glb` 与 `static/models/midway/<key>.glb`，更新 `HD_MODEL_FILES`、`MODEL_VERSION`、`data/showroom.ts` 的 `file/modelNote` 与 `THIRD_PARTY_NOTICES.md`；若模型材质风格变化，调整 `CARRIERS[key].kind` 与 `recolorCarrier`。
- **近景模型质量增强（运行时，不改 GLB 源文件）**：
  - `applyShipDetail`：统一给舰体贴图开启各向异性过滤（8x），叠加程序生成的 256×256 可平铺钢板接缝/铆钉细节法线图与粗糙度变化图（repeat 3），并按材质分支设置漆面 `roughness/metalness/envMapIntensity`；`wt` 舰艇与 `us` 舰体不再默认粗糙度 1.0 的哑光塑料感；
  - `sharpenShipTexture`：仅对近景主角（`yamato`、`enterprise`、`yorktown`）做底色贴图锐化 + 轻微对比/颗粒 + 低饱和度钢面叠板缝/铆钉，其中大和做 2x 重采样（512→1024），控制首次加载耗时；
  - `stripFloatingBits`：对表面舰艇按连通分量清理减面后残留在桅顶/上层建筑上方的细碎悬空线状网格（顶点数 ≤ 80 且整体位于舰体高度 80% 以上的孤立分量），避免模型上方出现异常线条；
- **飞机高清重制（无单独 `hd/` 目录）**：B-17E、B-26、九七舰攻已直接以带完整原始贴图的高清版替换标准 GLB，展厅与剧场共用同一份文件（详见 `THIRD_PARTY_NOTICES.md`）：
  - B-17E：helijah 早期型 B-17，135,241 面 / 26 张 WebP 贴图（主贴图 1024）/ 约 1.97 MB；模型为无下颌炮塔的早期型，作为中途岛 B-17E/F 代表；
  - B-26：mgg8 B-26G 43-34581（CC0），106,332 面 / 13 材质 / 18 张贴图（2048 宽彩色与法线）/ 约 1.28 MB；以 B-26G 代表中途岛的 B-26/B-26B；
  - 九七舰攻：helijah B5N2 重新转换，90,752 面 / 23 张贴图（主贴图 1024）/ 约 1.25 MB；
  - 三者统一走 `optimize-midway-air.cjs` 的 `wt` / `glb-tex` 流程与 Meshopt；替换时递增 `MODEL_VERSION`（当前 `'6'`）。

### 6.3 性能预算建议

- 单场景全部 GLB 控制在 **40 MB 内**（中途岛 31 个；展厅 `hd/` 另有 2 个约 12.8 MB，仅展厅按件加载）；
- 单模型 2.5 MB 内（大黄蜂场景 LOD 2.42 MB、赤城 1.66 MB 为高细节例外；新增前先评估）；展厅 HD 单件 6–7 MB 可接受，切换时完整释放；
- 同一帧可见的高面数舰船不超过 4–6 艘；飞机使用对象池（中途岛总量 70 架；序幕的零战直卫/护航编队现已隐藏，不显示空中飞机）；第一幕的 PBY + 零战直卫/拦截机、第二幕的 3 架 B-26 + 3 架 B-17E 也取自对象池，新增同屏机群前先核对池上限与主要副本数量；
- 贴图常规 512–1024 WebP（展厅 HD 与 B-26 允许 2048 宽）；新增纹理贴图前先确认显存占用；多 primitive 的 OBJ 机体（如 B-17 上百个 primitive）避免整机反复实例化无上限；
- 大量重复对象不要逐个加载 GLB：先在 `build()` 用 `createMidwayInstance` 克隆共享几何/材质。
- 成片植被用 `InstancedMesh`：中途岛东岛 8 片林地共 192 棵乔木，树干/主树冠/副树冠各 1 个实例网格（逐实例颜色/尺度随机），另有 19 棵海岸与道路棕榈、20 丛林缘灌木；增加树林时优先扩充 `groveDefs`，不要把每棵树做成独立 `Mesh`。
- 舰艇尾迹共享一个 `wakeMat` 与一张尾迹贴图，按舰长计算平面尺寸（航母约 `len×1.25` × `len×0.82`、补充舰 `len×1.25` × `len×0.78`，`wakeMat` 透明度 0.42），近端贴舰尾；保持 `wake.raycast = () => {}`，避免大透明片挡住点选。

## 7. 运行时开发要点（给新场景的提醒）

- `SceneRuntime` 必须有 `cameraGoal`、`lookGoal`、`setPhase`、`update`、`dispose`；`hideBaseEnvironment = true` 时需自带天空/光照（否则模型可能因缺少光照而过暗/全黑——因为适配器默认环境被隐藏）。
- 资源异步加载：`ready` 返回 Promise；加载期间 `StatusPanel` 显示「正在搭建场景」。`setPhase` 可能在 `build()` 完成前被调用，需要像 `MidwayScene` 一样用 `pendingAct` 缓存。
- `attachRenderer(renderer)` 适合生成 PMREM 环境贴图/提前编译着色器；用完的 `PMREMGenerator` 与临时场景要 `dispose`。
- 时钟：`update(dt)` 的 `dt` 已被适配器限制 ≤0.1s；场景内部建议再限制到 0.05s 并累加 `spent`，不要直接用 `performance.now()` 驱动 3D 时间线（暂停时 `update` 不会被调用）。
- `update` 中只设置 `cameraGoal/lookGoal`，不要直接改相机；相机平滑与竖屏防裁切由适配器处理。ThreeAdapter 使用帧率无关的指数平滑 `1 - exp(-dt · k)`（位置 k=4.8、注视 k=6.3，60fps 下约等于旧版 0.08/0.10 插值）；`SceneRuntime.cameraCut?: boolean` 置 `true` 时适配器下一帧直接对齐目标机位并清零该标记。MidwayScene 在 `setPhase`、换幕及幕内分段边界（序幕、合并第一幕、第二幕）使用硬切，避免镜头横跨海面。
- 幕内需要切换舞台配色（如第一幕 0–10s 暮色 → 10–40s 拂晓）时，在 `updateXxx` 里检测阶段变化后调用 `stage.applyPalette(...)` 并记录当前配色，避免每帧重复设置材质；`setPhase(id)` 仍按步骤 id 设置初始配色。
- `dispose()` 是硬性要求：几何、材质、贴图、渲染目标、事件监听、Sprite 池全部释放，避免连续播放切场景泄漏。
- 桌面卡片遮挡主体：中途岛双卡固定在大屏左右两缘（中间约 50% 为安全区），取景时把编队中心与关键舰机控制在画面中部；平板（≤1000px）双卡停靠右上，移动端（≤700px）折叠为底部抽屉。新场景若沿用双卡，请按当前断点检查安全区。
- `pickAt(camera, ndc)`：返回 `targetId` 前确保只检查当前可见对象；`Raycaster` 不判断 `visible`。

## 8. 样式、组件与国际化

- 新增页面文案：固定 UI 文本加在 `web/src/i18n/messages.ts`（zh/en 都加，key 用点分命名）或 `appMessages.ts`（应用级文案）；组件内 `t('key')`。
- 场景包内容文案：优先内联 `{ zh, en }`，用 `packText()` 解析，locale 变化时在 `computed` 中 `void locale.value` 触发更新（参考 `TargetPopup.vue` / `DualPackCard.vue`）。
- 现有公共类：`.oe-panel` 玻璃面板、`.controls` 控制栏、`.caption` 字幕区；布局断点主要用 `700px`（移动端）与 `1150px`（双卡宽度）。
- 卡片移动端：`DualPackCard` ≤700px 默认折叠为底部抽屉，通过按钮展开；`TargetPopup` ≤700px 变为顶部浮层；改响应式时两者都要检查。
- 模型展厅：固定 UI 文案在 `appMessages.ts` 的 `hall.*`（zh/en 同步）；展品数据集中在 `web/src/data/showroom.ts`。新增展品时写一条 `ShowroomExhibit`（含 `load` 工厂，每次返回新对象；有对应剧场则填 `theaterId`），并确认 `collectKeywords` 能搜到中英文名称；无需改路由或页面。新增 GLB 仍放 `static/models/` 并登记 `THIRD_PARTY_NOTICES.md`。`ShowroomStage` 负责居中贴地、自动取景、展台与资源释放；若某 GLB 在场景中有特殊裁剪/总装（如火星基地地形、土星五号总装），在 `showroom.ts` 的 `load` 里复用场景处理逻辑或写专用加载函数。「线框」按钮由舞台遍历当前模型材质切换 `wireframe`，不作用于展台。

## 9. 自动化验证

`.tools/verify` 已安装 `playwright-core`，脚本直接启动本机 Chrome（headless + D3D11 ANGLE）。**运行前先按第 3 节设置 `TEMP/TMP` 指向 `.tools/tmp`**，并确保开发服务器已启动（1234 端口）。脚本输出（截图等）默认写入 `%TEMP%\scenario3d-pw\...`，重定向后即落在 `.tools\tmp\scenario3d-pw\...`。

```powershell
# 终端 1：启动开发服务器（临时目录重定向到项目）
$env:TEMP='D:\project\3D Scenario\.tools\tmp'; $env:TMP=$env:TEMP
cd 'D:\project\3D Scenario'; npm run dev -- --port 1234 --strictPort

# 终端 2：运行验收
$env:TEMP='D:\project\3D Scenario\.tools\tmp'; $env:TMP=$env:TEMP
cd 'D:\project\3D Scenario\.tools\verify'
node verify-ui.cjs                  # 首页桌面/移动端 + 点击进入中途岛 + 阿波罗回归，检查控制台报错
node showroom-check.cjs             # 模型展厅逐件加载 46 件展品并巡检筛选/搜索/键盘/深链/移动端/全屏
node prologue-by-caption.cjs        # 中途岛序幕按字幕关键词截图（检查双卡/编队/字体）
node full-by-caption.cjs            # 中途岛全片 400.5s 关键字幕帧截图
node midway-prologue-v2.cjs         # 序幕 198s 定时截图（大和近景、赤城近景、东岛机场与停放机群、美军双舰队、南云四航母收束）
node midway-responsive.cjs tablet   # 指定断点（desktop/tablet/mobile）截取序幕 8.5s 与 52s 双卡布局
```

已有脚本一览（均可能含绝对路径，迁移环境后需按需修改）：

| 脚本 | 用途 |
| --- | --- |
| `verify-ui.cjs` | UI 回归：首页布局、卡片入口、移动端 390px 抽屉、进入中途岛加载、内置场景回归 |
| `showroom-check.cjs` | 模型展厅回归：46 件展品全部加载与统计、拖拽/缩放、线框/全屏、筛选/搜索/空状态、键盘与 URL 同步、深链、剧场往返、中英切换、首页入口、移动端舞台尺寸与无横向溢出；输出截图与 report.json 到 `%TEMP%\showroom-verify` |
| `midway-showroom-air.cjs` | 展厅新增 4 件岸基飞机（水牛/复仇者/B-17E/B-26）定点加载与展品总数（46）巡检，截图到 `%TEMP%\showroom-air` |
| `ship-audit.cjs` | 指定展品逐件截取展厅舞台与统计（如 `node ship-audit.cjs akagi hornet kaga`），用于核对高清/简化模型观感与面数 |
| `midway-lod2.cjs` | 中途岛剧场自动播放并按字幕关键词截图（序幕双方编队、赤城中弹、加贺/苍龙、飞龙/约克城），检查场景 LOD 模型在海上/材质/朝向是否正常 |
| `prologue-by-caption.cjs` | 按字幕关键词截取序幕关键帧（含序幕卡片/编队） |
| `midway-prologue-v2.cjs` | 当前序幕定时截图（山本主力舰队大和号近景、南云编队与赤城近景、东岛机场与停放机群、美军双舰队、184s 硬切的南云四航母收束与双卡显隐；按 198s 序幕时间轴（五段 54/46/32/36/30 秒）维护） |
| `midway-responsive.cjs` | 指定视口（`desktop`/`tablet`/`mobile`）验证双卡响应式布局与序幕画面 |
| `full-by-caption.cjs` | 全片 14 个关键字幕帧，验证五幕画面与模型加载（当前字幕以 `timeline.ts` 为准，关键词需随文案更新） |
| `prologue-shots.cjs` / `midway-shots.cjs` / `act-jump-shots.cjs` | 早期截图脚本（依赖时序，可能不稳定，仅供参考） |
| `run-convert-robust.cjs` / `convert-server.cjs` | War Thunder OBJ → GLB 无头转换服务 |
| `fetch-midway-hd.cjs` | 下载中途岛高清飞机源模型（B-17 / 九七舰攻 OBJ 包、B-26G GLB）到 `.tools/tmp/midway-air/` |
| `obj-convert-server.cjs` + `obj-convert.html` + `run-obj-convert.cjs` | 带 MTL/贴图 OBJ → GLB 无头转换（4333 端口，产物在 `.tools/tmp/midway-air/out/`） |
| `optimize-midway-air.cjs` | 飞机 GLB 批处理优化：`wt`（焊接减面+重算法线+WebP+Meshopt）与 `glb-tex`（保留结构，减面+WebP+Meshopt） |
| `viewer-server.cjs` | 4321 端口 GLB 预览/浏览器查看 |
| `.tools/gltf-tools/strip-mats.cjs` | 按材质名正则剔除 GLB 中不需要的 primitive（如 3DW 模型自带水面/泳池） |
| `get-3dw.cjs` / `fetch-fleet-fast.cjs` / `make-water-normals.py` | 3DW 实体解析下载、Sketchfab 分段下载、海面法线图生成（均在 `.tools/verify`） |

**无头环境注意**：

- 首帧着色器/资源编译可能造成数秒长帧：中途岛通过 `SceneRuntime.setProgress(progress)` 接收导演机每帧的真实进度（`ThreeAdapter.setProgress` 转发），`spent` 由进度反算，因此即使掉帧或首帧卡顿，舞台镜头、字幕与双卡也保持同步；自定义场景包若按帧累计 `dt` 而非实现 `setProgress`，仍需注意慢 GPU 下的漂移。写自动化断言时按字幕/进度判断阶段，不要只依赖固定等待秒数。
- 检查合并后的第一幕/第二幕时，可从「从头播放」后按绝对墙钟时间截图（序幕 198s → 第一幕 198–238s → 第二幕 238–278s），或按当前字幕关键词等待；因 `cameraCut` 与帧率无关插值，低帧率下镜头已能与时间线对齐，但截图操作本身较慢，尽量每张图核对日志中的实际时间与字幕。
- 脚本启动的 Chrome 需允许 GPU（`--use-angle=d3d11`）否则帧率很低；本机实测约 40–60 fps。
- 验证结束后关闭 1234/4321/4322 端口上的 node 进程，并清理 `.tools\tmp` 下截图与浏览器临时目录。

**手动验收清单（改场景后逐项过）**：

- [ ] `npm run typecheck`、`npm run scene:check`、`npm run build` 全部通过；
- [ ] 首页卡片的幕数/时长/海报与场景一致，点击进入正常；
- [ ] 剧场加载无黑屏/控制台报错；「从头开始」、空格/点击/滚轮暂停、继续播放续播位置正确；
- [ ] 字幕分段按时切换；暂停时字幕冻结；中文/English 切换后标题、字幕、卡片、目标小窗均无缺失或串行；
- [ ] 双卡/单卡在桌面与 ≤700px 移动端可展开/收起、翻页正常；
- [ ] 暂停后可拖拽旋转/缩放；点击舰船、飞机（含远处小目标）、地标弹出正确小窗，点击空白/关闭/继续播放能关闭；拖拽不误选；
- [ ] 播放到结尾：循环、连续播放下一个场景、结束自由观察（`end.freeLook`）符合预期；
- [ ] 背景音乐按场景切换且无叠音；刷新/连续播放无旧分片 404 白屏；
- [ ] 模型展厅：46 件展品均可加载且画面居中完整；筛选/搜索/清除筛选、键盘 ← →、自动旋转/线框/重置视角/全屏正常；`?model=` 深链与剧场入口往返正常；移动端舞台比例正确、无横向滚动；
- [ ] 新增/替换的素材已登记到 `THIRD_PARTY_NOTICES.md`。

## 10. 常见问题（FAQ）

**Q1：新场景包没出现在剧场/连续播放里？**
检查目录是否为 `web/src/packs/<id>/index.ts` 且有 `export default`；`enabled !== false`；`id` 为 camelCase；`SCENE_PACKS_ENABLED` 为 `true`；跑 `npm run scene:check` 看诊断。首页卡片还需手动加到 `data/sections.ts`。

**Q2：`scene:check` 报「卡片幕次 xxx 在分镜里不存在」「缺少中文解说」「engine 必须是 space」？**
对照第 4.3 节逐项修复；`card.acts` 的 key 必须与 steps 的 id 一一对应；`narration.zh` 必填（英文可同时写）。

**Q3：卡片/小窗的 3D 模型不显示？**
确认 `CardAct.model.key` / `TargetInfo.modelKey` 在 `pack.models` 中存在；工厂返回新 `Object3D`；`ModelPreview` 容器有明确高度；模型文件已放在 `static/models` 并成功复制到 `dist/assets/models`；`base: './'` 下运行时路径基于 `document.baseURI`。

**Q4：暂停点选没反应或点不到飞机/船？**
依次检查：`pack.targets` 是否声明；`runtime.pickAt` 是否实现；目标根节点 `userData.targetId` 是否设置且 `targets` 中有对应 key；对象当前是否 `visible`（隐藏对象不会被运行时收集）；`wake` 等大透明片是否误挡射线；飞机是否在可接受的屏幕兜底阈值内；`TheaterScene` 是否在 `interrupted` 状态。

**Q5：模型替换后浏览器还是旧模型？**
递增 `packs/midway/models.ts` 的 `MODEL_VERSION`（URL 带 `?v=`），并确认构建产物 `dist/assets/models/midway` 中文件已更新。

**Q6：TypeScript 报错但运行正常？**
`npm run build` 会先跑 `vue-tsc --noEmit`；不要跳过类型错误。常见：`import type` 未加 `type`、`THREE.Object3D` 类型与 `Group` 混用、`Text` 字段未按 `{zh,en}` 写全。

**Q7：新增背景音乐/音轨？**
改 `audio/musicPlayer.ts` 的 `MusicTrack`、`SOURCES`、`VOLUMES`、`TRACKS`；同步改 `packs/registry.ts` 的 `TRACKS` 白名单与 `packs/types.ts` 中 `audio.track` 类型；把 mp3 放 `web/src/audio/` 并登记到 `THIRD_PARTY_NOTICES.md`。若场景需要指定曲目，在 `ScenePack.audio.track` 填写并在 `TheaterScene.vue` 的 `sceneMusicTrack()` 中确认映射。

**Q8：构建后某些路由/静态资源 404？**
项目使用 hash 路由，不需要服务端重写；静态模型由 `viteStaticCopy` 从 `static/models/*` 复制。检查 `dist/assets/models` 是否含全部 GLB，以及部署路径是否为相对路径（`base: './'`）。`main.ts` 已有旧分片 404 自动刷新一次的自愈逻辑。

**Q9：如何安全清理 `.tools`？**
`.tools` 不参与构建，可在交付时整体删除以减小仓库体积；需要再次转换模型或跑自动化验证时再恢复。注意其中 `verify/node_modules`（playwright-core）与 `gltf-tools/node_modules`（gltf-transform / meshoptimizer 等）需要联网重装。

**Q10：合并/调整分幕后字幕、卡片或总时长对不上？**
按四处逐一核对：`timeline.ts`（`MIDWAY_ACT_MS` 与 `MIDWAY_STEPS` 的 id/时长/字幕）↔ `card.ts`（`acts` 的 key 与步骤 id 对应；幕内换卡 `stages.at` 与 `scene.ts` 分段阈值对齐）↔ `scene.ts`（`MidwayActId`、`setupAct`/`updateAct` 分支、`setPhase` 初始配色、幕内阈值与 `cameraCut`）↔ `sections.ts` / README / 文档中的幕数、总秒数与幕号文案。`scene:check` 会校验卡片 key 与步骤匹配并打印各包时长，但不会校验幕号/首页/文档文案。

**Q11：切换镜头时出现“镜头飞过海面”或舰船瞬移错位？**
在场景换幕（`setPhase`）或幕内分段边界设置 `cameraCut = true`（见 `MidwayScene` 的序幕、第一幕 `phase` 切换、第二幕 `phase` 切换）；不要依赖默认平滑插值跨大场景追赶。`cameraCut` 只影响位置/注视/上方向，下一帧会被适配器自动清零。

## 11. 建议的接手阅读顺序

1. [README.md](../README.md) → 2. [DESIGN.md](DESIGN.md) → 3. [MIDWAY_SCENE.md](MIDWAY_SCENE.md) → 4. 本文第 12 节「交接基线」
2. 代码：`packs/types.ts` → `director/schema.ts` → `director/player.ts` → `engine/types.ts` → `engine/drivers/ThreeAdapter.ts` → `views/TheaterScene.vue`；展厅：`data/showroom.ts` → `components/ShowroomStage.vue` → `views/Showroom.vue`
3. 范例：`packs/spacexMoments/index.ts`（单侧卡 + 自定义运行时）→ `packs/midway/index.ts` 及其 `timeline.ts` / `card.ts` / `targets.ts` / `models.ts` / `stage.ts` / `scene.ts`
4. 改动前先跑通基础校验与开发服务器，再按第 9 节验收（PowerShell 5 不支持 `&&`，逐条运行）：

   ```powershell
   npm run typecheck
   if ($LASTEXITCODE -eq 0) { npm run scene:check }
   if ($LASTEXITCODE -eq 0) { npm run build }
   npm run dev -- --port 1234 --strictPort
   ```

## 12. 交接基线（2026-12-22）

**交付与验证状态**

- `npm run typecheck`、`npm run scene:check`（`midway` 6 步 / 400.5 秒）、`npm run build` 均通过，`dist/` 为当前最新构建。
- 浏览器无头实测（1280×760，定向关键帧）：序幕 100s 全岛与树林、121s 外移后的 PBY 坡道、136s 西机坪停放机群、158s 第16特混舰队、182s 第17特混舰队、204s 双方指挥官全景均正常，字幕/双卡对齐，控制台 0 报错；海水为深蓝海色、序幕无空中飞机、尾迹为近舰尾白沫 + 破碎湍流 + 弱 V 形开尔文尾迹；段 2–4 不显示双卡，大和/赤城/企业/约克城近景贴近舰体。详见 [MIDWAY_SCENE.md 第 10 节](MIDWAY_SCENE.md#10-验证现状接手基线)。
- 尚未执行 Git 提交/推送（按约定不自动提交）；提交前用 `git status` 确认只包含源码与文档，`.tools/` 已被 `.gitignore` 忽略，勿把其临时截图/转换产物纳入版本库。
- 未在本轮重跑完整 400.5 秒连续播放、移动端全流程与点选回归；正式交付前可按第 9 节手动验收清单跑一遍。

**本轮已落地改动（便于接手追溯）**

1. **序幕节奏**：序幕 198 秒（五段 54/46/32/36/30 秒、21 条字幕，按情节不等长），正片五幕维持 40/40/35/42.5/45 秒，总 400.5 秒；双卡阶段 `54/198（hidden）、168/198`（第 2–4 段无卡片，仅第 1、5 段有卡），编队模式阈值 `54/100/132/184s`（184s 硬切南云四航母，双方相隔数百海里、不同框）；第一段 34–54s 大和号从舰首贴近掠过主炮/副炮/舰桥特写，第二段 66–78s 赤城号甲板/舰岛近景，第四段企业号舰岛与约克城号右舷近景（相机距舰体约 60–100m）；序幕全程隐藏空中飞机（山本主力与机动部队直卫/护航编队），岸基飞机仍全部停放。
2. **深蓝海面**：`web/src/packs/midway/stage.ts` 更新全部 `PALETTES` 的 `deep/shallow`，并在 `Water` 片元着色器中注入反射染色、`reflectance*0.42` 与 `deepSea`（线性 `0.003/0.03/0.09`，混合 0.66）；雾色按幕向深海蓝混合（序幕 0.78、其余 0.62）。
3. **中途岛东岛**：`web/src/packs/midway/scene.ts` 扩大岛形（沙 114/74、草 104/64、浅滩 136/92、礁盘 154/106，单位=半轴/10m），收缩跑道（96×5.2、80×4.0、72×3.4）与停机坪，外移水上飞机坡道至 `(66,58)`、PBY 至 `(66,57)`；新增 8 片林地 192 棵 InstancedMesh 乔木 + 19 棕榈 + 20 灌木，全岛俯瞰镜头与 PBY 镜头同步调整。
4. **美军编队**：`applyFleetLayout('usFleet')` 中第16/第17特混舰队相对距离整体拉开约 1.5 倍（TF16 双航母相距约 1.0 km，两舰队中心约 1.7 km，最内侧护航舰间约 0.7 km），`usFleet` 与指挥官段相机同步拉远。
5. **舰船尾迹**：`web/src/packs/midway/fx.ts` 的 `makeWakeTexture()` 重做为近舰尾短促白沫 + 破碎中心湍流 + 弱双侧 V 形开尔文尾迹臂 + 横向波纹 + 细碎浪花 + 快速纵向渐隐（贴图色调偏冷、透明度降低）；`web/src/packs/midway/scene.ts` 将尾迹平面缩短为 `len×1.25`、`wakeMat` 透明度 0.42，消除原先过亮过直的长条亮带。
6. **暂停回看**：`DirectorPlayer` 新增 `replayPrevious()/canReplayPrevious()`，`SceneStep.chapters` 为序幕提供 5 段边界（0/54000/100000/132000/168000）；暂停时控制栏显示「回看前一段」按钮，距当前段起点 >2.5s 回到本段开头，否则跳到上一段或上一步开头并继续播放。
7. **东岛机场/树林/航行/暂停镜头**：段三去掉全岛俯瞰，改为 4 个机坪/跑道近景镜头（108/116/124s 硬切）；跑道与停机坪改为夯土/珊瑚土贴图（无混凝土白线）；树林升级为 192 棵多叶团（不规则球面）+ 分枝 InstancedMesh；`MidwayScene.getPauseLookLimits()` 返回 `minY: 1.4`，暂停拖拽不再入水；序幕舰队以 0.55 单位/秒随镜头缓慢航行，所有舰艇叠加升沉/纵摇/横摇；南云编队航母间距约 960m、护航圈半径约 1.7km，山本/美军护航同步拉开。
8. **前序已落地**：凤翔号程序化精细模型（`hosho.ts`，不再加载旧 GLB）；`ThreeAdapter.syncTheaterClipPlanes()` 对场景包采用自适应近裁面并抬高东岛各层地面，修复模型/地面闪动；双卡中心 VS 图标已移除。

**交接注意与可选后续**

- 无阻断性问题；剩下均为可选优化：`models.ts` 里旧的 kriss50 凤翔常量/代码虽已不可达（`buildPrepared` 对 `hosho` 直接走 `hosho.ts`），后续可清理；也可视观感再微调树林密度、尾迹透明度与美军镜头距离。
- 东岛礁盘现约 3.1×2.1 km；若继续扩岛，需同步检查序幕雾距（520–3000）、全岛/收束镜头关键帧与 `buildAirfield` 的 `userData.surfaceY` 落地高度。
- 海色深浅由 `PALETTES` 与 `stage.ts` 构造里的 `deepSea`/反射系数共同决定，改任一处都会影响全片七套配色；调整后建议同时截取序幕晨昏与正午幕对比。
- `.tools/` 不在仓库内：换机后若无 `.tools/verify/node_modules`，需重新安装 `playwright-core` 才能跑自动化脚本；运行前按第 3 节把 `TEMP/TMP` 指向 `.tools/tmp`，并确认本机 Chrome 路径与脚本一致。
- 本轮临时验证脚本与截图在 `.tools/tmp/`（如 `jump10.cjs`、`midway-jump10/`），交接前可清理：`Remove-Item 'D:\project\3D Scenario\.tools\tmp\*' -Recurse -Force`。
