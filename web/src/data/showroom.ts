import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import type { Text } from '@/packs'
import { MIDWAY_TARGETS } from '@/packs/midway/targets'
import { createMidwayShowroomModel, type MidwayModelKey } from '@/packs/midway/models'
import { buildStarmind } from '@/packs/spacexMoments/models'
import { loadFalconFirstStage, loadStarmanCard } from '@/packs/spacexMoments/index'
import { loadApolloShowcaseModel } from '@/engine/apolloModelLoader'
import { buildTianwenOrbiter } from '@/engine/tianwenModels'
import { buildTianwenLander } from '@/engine/marsLander'

/**
 * 模型展厅数据：全站 46 件 3D 馆藏（中途岛 31 件 + 航天 15 件）。
 * 中途岛条目复用 targets.ts 的史实简介与参数；航天条目按各场景资料整理。
 * `load` 每次返回全新模型实例，展厅卸载/切换展品时会释放几何、材质与贴图。
 */

export type ShowroomSectionId = 'midway' | 'space'
export type ShowroomTone = 'us' | 'ijn' | 'aero' | 'concept'

export interface ShowroomGroupDef {
  id: string
  label: Text
}

export interface ShowroomSectionDef {
  id: ShowroomSectionId
  label: Text
  tagline: Text
  accent: string
  groups: ShowroomGroupDef[]
}

export interface ShowroomSpec {
  label: Text
  value: Text
}

export interface ShowroomModelStats {
  triangles: number
  meshes: number
  materials: number
  textures: number
}

export interface ShowroomExhibit {
  id: string
  section: ShowroomSectionId
  group: string
  tone: ShowroomTone
  sideTag: Text
  name: Text
  type: Text
  meta?: Text
  summary: Text
  modelNote?: Text
  specs: ShowroomSpec[]
  file: Text
  theaterId?: string
  keywords: string
  load: () => Promise<THREE.Object3D>
}

const bi = (zh: string, en: string) => ({ zh, en })
const spec = (zh: string, en: string, value: Text): ShowroomSpec => ({
  label: bi(zh, en),
  value
})

export const SHOWROOM_SECTIONS: ShowroomSectionDef[] = [
  {
    id: 'midway',
    label: bi('中途岛海战', 'Battle of Midway'),
    tagline: bi('1942 · 舰船与舰载机', '1942 · Ships & aircraft'),
    accent: '#d9a45b',
    groups: [
      { id: 'carrier', label: bi('航空母舰', 'Carriers') },
      { id: 'battleship', label: bi('战列舰', 'Battleships') },
      { id: 'lightCarrier', label: bi('轻型航母', 'Light carriers') },
      { id: 'cruiser', label: bi('巡洋舰', 'Cruisers') },
      { id: 'destroyer', label: bi('驱逐舰', 'Destroyers') },
      { id: 'aircraft', label: bi('舰载机与岸基机', 'Aircraft') }
    ]
  },
  {
    id: 'space',
    label: bi('航天探索', 'Space Exploration'),
    tagline: bi('阿波罗 · SpaceX · 天问', 'Apollo · SpaceX · Tianwen'),
    accent: '#6db6ff',
    groups: [
      { id: 'apollo', label: bi('阿波罗计划', 'Apollo Program') },
      { id: 'spacex', label: bi('SpaceX 时刻', 'SpaceX Moments') },
      { id: 'tianwen', label: bi('天问一号', 'Tianwen-1') }
    ]
  }
]

const SPACE_FILE_VERSION = '3'

/** 根目录航天 GLB：与场景加载器一致带 ?v=3 版本号 */
async function loadSpaceGlb(file: string): Promise<THREE.Object3D> {
  const loader = new GLTFLoader()
  loader.setMeshoptDecoder(MeshoptDecoder)
  const url = new URL(`${import.meta.env.BASE_URL}assets/models/${file}?v=${SPACE_FILE_VERSION}`, document.baseURI).href
  const gltf = await loader.loadAsync(url)
  return gltf.scene
}

/**
 * 火星基地：与 SpaceX 时刻场景一致，隐藏模型自带的大块方形地形，
 * 只保留居住舱、通信塔与太阳能阵列，按建筑可见包围盒居中归一化。
 */
async function loadMarsBaseCamp(): Promise<THREE.Object3D> {
  const gltf = await loadSpaceGlb('mars-base-camp.glb')
  gltf.updateMatrixWorld(true)
  const removed: THREE.Mesh[] = []
  gltf.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material]
    if (obj.name === 'Object_4' || mats.some((m) => m?.name?.startsWith('earth_low'))) removed.push(obj)
  })
  for (const mesh of removed) mesh.removeFromParent()
  if (removed.length) {
    const keptMaterials = new Set<THREE.Material>()
    gltf.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material]
      for (const material of mats) if (material) keptMaterials.add(material)
    })
    for (const mesh of removed) {
      mesh.geometry.dispose()
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
      for (const material of mats) {
        if (material && !keptMaterials.has(material)) material.dispose()
      }
    }
    gltf.updateMatrixWorld(true)
  }
  const box = new THREE.Box3()
  const tmp = new THREE.Box3()
  gltf.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return
    const geometry = obj.geometry
    if (!geometry.boundingBox) geometry.computeBoundingBox()
    if (!geometry.boundingBox) return
    tmp.copy(geometry.boundingBox).applyMatrix4(obj.matrixWorld)
    box.union(tmp)
  })
  if (box.isEmpty()) return gltf
  const size = box.getSize(new THREE.Vector3())
  const center = box.getCenter(new THREE.Vector3())
  const scale = 2.4 / Math.max(size.x, size.z, 1e-4)
  const inner = new THREE.Group()
  inner.add(gltf)
  inner.position.set(-center.x, -box.min.y, -center.z)
  const frame = new THREE.Group()
  frame.scale.setScalar(scale)
  frame.add(inner)
  return frame
}

function flattenText(value?: Text): string {
  if (!value) return ''
  if (typeof value === 'string') return value
  if ('zh' in value) return `${value.zh} ${value.en ?? ''}`
  return value.i18n
}

function collectKeywords(input: Omit<ShowroomExhibit, 'keywords'>): string {
  const parts: string[] = [input.id, input.group, flattenText(input.sideTag), flattenText(input.name), flattenText(input.type), flattenText(input.file)]
  for (const value of [input.meta, input.summary, input.modelNote]) {
    if (value) parts.push(flattenText(value))
  }
  for (const item of input.specs) {
    parts.push(flattenText(item.label), flattenText(item.value))
  }
  return parts.join(' ').toLowerCase()
}

type MidwayOverride = Pick<Partial<ShowroomExhibit>, 'name' | 'type' | 'meta' | 'summary' | 'modelNote' | 'specs' | 'file'>

function midwayExhibit(key: MidwayModelKey, targetId: string, group: string, override: MidwayOverride = {}): ShowroomExhibit {
  const target = MIDWAY_TARGETS[targetId]
  if (!target) throw new Error(`showroom: missing midway target ${targetId}`)
  const base: Omit<ShowroomExhibit, 'keywords'> = {
    id: key,
    section: 'midway',
    group,
    tone: target.faction === 'ijn' ? 'ijn' : 'us',
    sideTag: target.sideTag ?? (target.faction === 'ijn' ? 'IJN' : 'U.S. NAVY'),
    name: override.name ?? target.name,
    type: override.type ?? target.type,
    meta: override.meta ?? target.meta,
    summary: override.summary ?? target.summary,
    modelNote: override.modelNote,
    specs: override.specs ?? target.specs ?? [],
    file: override.file ?? `${key}.glb`,
    theaterId: 'midway',
    load: () => createMidwayShowroomModel(key)
  }
  return { ...base, keywords: collectKeywords(base) }
}

const MIDWAY_EXHIBITS: ShowroomExhibit[] = [
  // 航空母舰
  midwayExhibit('enterprise', 'enterprise', 'carrier'),
  midwayExhibit('yorktown', 'yorktown', 'carrier'),
  midwayExhibit('hornet', 'hornet', 'carrier', {
    file: 'hd/hornet.glb',
    modelNote: bi(
      '模型为 1942 年大黄蜂号（CV-8）。展厅加载高清版（完整舰体细节、2048 贴图）；场景与卡片使用同源简化版（约减面一半、1024 贴图）以兼顾流畅度。',
      'Depicts USS Hornet (CV-8) in 1942. The hall loads the HD build (full hull detail, 2048 px textures); scenes and cards use a lighter LOD of the same model (about half the triangles, 1024 px textures) to stay smooth.'
    )
  }),
  midwayExhibit('akagi', 'akagi', 'carrier', {
    file: 'hd/akagi.glb',
    modelNote: bi(
      '模型为 1942 年中途岛海战时期的赤城号。展厅加载高清版（完整舰体细节、2048 贴图）；场景与卡片使用同源简化版（约减面一半、1024 贴图）以兼顾流畅度。',
      'Depicts Akagi as configured at Midway in 1942. The hall loads the HD build (full hull detail, 2048 px textures); scenes and cards use a lighter LOD of the same model (about half the triangles, 1024 px textures) to stay smooth.'
    )
  }),
  midwayExhibit('kaga', 'kaga', 'carrier'),
  midwayExhibit('soryu', 'soryu', 'carrier'),
  midwayExhibit('hiryu', 'hiryu', 'carrier'),
  // 战列舰
  midwayExhibit('yamato', 'yamato', 'battleship', {
    modelNote: bi(
      '场景中以同级二号舰「武藏」模型代表大和号（联合舰队旗舰）。',
      'The asset is her sister ship Musashi, used to represent Yamato, flagship of the Combined Fleet.'
    )
  }),
  midwayExhibit('nagato', 'nagato', 'battleship'),
  midwayExhibit('haruna', 'haruna', 'battleship'),
  // 轻型航母
  midwayExhibit('hosho', 'hosho', 'lightCarrier', {
    modelNote: bi(
      '程序化精细重建：全通木制飞行甲板（木纹、白色虚线中线、艏部日之丸、两部升降机与艉部拦阻索）、灰漆舰体与舷窗、右舷前部小型舰桥与三脚桅、折叠双烟囱、舷侧炮廓与高炮、救生艇、吊车及两架 B4Y 舰攻（场景中舰底位于海面以下）。',
      'Rebuilt as a detailed procedural model: full-length wooden flight deck (planks, dashed centerline, bow hinomaru, two elevators and stern arresting wires), grey hull with portholes, small forward starboard bridge and tripod mast, folded twin funnels, casemate guns and AA mounts, boats, crane and two B4Y attack aircraft (the bottom sits below the waterline in scenes).'
    )
  }),
  midwayExhibit('ryujo', 'ryujo', 'lightCarrier'),
  // 巡洋舰
  midwayExhibit('tone', 'tone', 'cruiser', {
    name: bi('利根 / 筑摩 Tone & Chikuma', 'IJN Tone & Chikuma'),
    modelNote: bi(
      '模型为利根级首舰「利根」；场景中同时用于代表二号舰「筑摩」。',
      'The model portrays lead ship Tone and is also used in the scenes for her sister Chikuma.'
    )
  }),
  midwayExhibit('isuzu', 'nagara', 'cruiser', {
    name: bi('长良 Nagara（五十铃模型）', 'IJN Nagara (Isuzu model)'),
    modelNote: bi(
      '3D 资产为长良级轻巡洋舰「五十铃」，场景中代表第十驱逐舰战队旗舰「长良」。',
      'The 3D asset is the Nagara-class cruiser Isuzu, used in the scenes for DesRon 10 flagship Nagara.'
    )
  }),
  midwayExhibit('portland', 'portland', 'cruiser'),
  midwayExhibit('pensacola', 'pensacola', 'cruiser'),
  midwayExhibit('neworleans', 'neworleans', 'cruiser', {
    modelNote: bi(
      '同型模型在场景中也用于代表同级舰「明尼阿波利斯」与「阿斯托利亚」。',
      'The same class model is also used in the scenes for sister ships Minneapolis and Astoria.'
    )
  }),
  midwayExhibit('atlanta', 'atlanta', 'cruiser'),
  // 驱逐舰
  midwayExhibit('kagero', 'arashi', 'destroyer', {
    name: bi('阳炎级驱逐舰', 'Kagero-class Destroyer'),
    type: bi('驱逐舰 · 阳炎级', 'Destroyer · Kagero-class'),
    meta: bi(
      '模型取自阳炎号 · 场景中代表机动部队 11 艘与山本主力部队 4 艘驱逐舰',
      'Model based on Kagero · represents 11 Kido Butai destroyers and 4 Main Body destroyers'
    ),
    modelNote: bi(
      '同一模型在场景中复用于 15 艘驱逐舰：机动部队的岚、萩风、野分、舞风、风云、卷云、夕云、矶风、浦风、谷风、滨风，以及山本主力部队的绫波、矶波、敷波、浦波（简介为岚号战史）。',
      'One asset serves 15 destroyers in the scenes: Arashi, Hagikaze, Nowaki, Maikaze, Kazagumo, Makigumo, Yugumo, Isokaze, Urakaze, Tanikaze and Hamakaze of the Kido Butai, plus Ayanami, Isonami, Shikinami and Uranami of the Main Body (description reflects Arashi).'
    )
  }),
  midwayExhibit('porter', 'phelps', 'destroyer', {
    name: bi('波特级驱逐舰', 'Porter-class Destroyer'),
    type: bi('驱逐舰 · 波特级', 'Destroyer · Porter-class'),
    meta: bi(
      '模型取自菲尔普斯号 · 场景中代表菲尔普斯 / 沃登 / 巴尔奇 / 波特 / 哈曼 / 休斯',
      'Model based on Phelps · represents Phelps, Worden, Balch, Porter, Hammann & Hughes'
    ),
    modelNote: bi(
      '同一模型在场景中复用于六艘波特级驱逐舰：菲尔普斯、沃登、巴尔奇、波特（第16特混舰队）与哈曼、休斯（第17特混舰队）（简介为菲尔普斯号）。',
      'One asset serves six Porter-class destroyers: Phelps, Worden, Balch and Porter of TF 16, plus Hammann and Hughes of TF 17 (description reflects Phelps).'
    )
  }),
  // 飞机
  midwayExhibit('pby', 'pby', 'aircraft'),
  midwayExhibit('zero', 'zero', 'aircraft'),
  midwayExhibit('wildcat', 'wildcat', 'aircraft'),
  midwayExhibit('buffalo', 'buffalo', 'aircraft', {
    modelNote: bi(
      '高清 GLB（约 4.55 万三角面，1024 贴图 WebP，Meshopt 压缩），机头与机长归一（0.81 单位≈8.1 米）；序幕中停放在东岛机场机坪待命。',
      'HD GLB (about 45.5k triangles, 1024 px WebP textures, Meshopt compression), nose and length normalized (0.81 units ≈ 8.1 m); parked at Eastern Island airfield in the Midway prologue.'
    )
  }),
  midwayExhibit('avenger', 'avenger', 'aircraft', {
    modelNote: bi(
      '模型为 TBF-1C（同族后续型），约 4.64 万三角面、1024 贴图 WebP 与透明座舱，Meshopt 压缩；作为 VT-8 中途岛分队 TBF-1 的代表。',
      'Model is a TBF-1C (later variant of the same family), about 46.4k triangles with 1024 px WebP textures and a transparent canopy, Meshopt compression; represents VT-8’s TBF-1 detachment at Midway.'
    )
  }),
  midwayExhibit('b17e', 'b17e', 'aircraft', {
    modelNote: bi(
      '高清重制：保留 26 张原始蒙皮/仪表贴图（主贴图 1024、WebP 压缩），约 13.5 万三角面与 135 万面源模型减面而来，Meshopt 压缩；机头/机长归一（2.27 单位≈22.7 米），序幕中停放在东岛机场西侧机坪。',
      'HD rework: keeps 26 original skin/instrument textures (main map 1024, WebP), about 135k triangles simplified from a 765k-triangle source, Meshopt compression; nose/length normalized (2.27 units ≈ 22.7 m), parked on the west apron of Eastern Island in the prologue.'
    )
  }),
  midwayExhibit('b26', 'b26', 'aircraft', {
    modelNote: bi(
      '高清重制：模型取自 B-26G 43-34581，保留 2048 宽彩色/法线贴图并转 WebP，约 10.6 万三角面、18 张贴图，Meshopt 压缩；作为陆航 B-26 掠夺者代表（与中途岛 B-26/B-26B 同族）。',
      'HD rework: based on B-26G 43-34581, keeping its 2048-wide color/normal maps converted to WebP, about 106k triangles with 18 textures, Meshopt compression; represents the USAAF B-26 Marauder (same family as Midway’s B-26/B-26B).'
    )
  }),
  midwayExhibit('kate', 'kate', 'aircraft', {
    modelNote: bi(
      '高清重制：保留 23 张原始贴图（主贴图 1024、WebP 压缩）与 90,752 三角面（原 30 万面源模型），比旧版清晰度大幅提升，Meshopt 压缩。',
      'HD rework: keeps 23 original textures (main map 1024, WebP) and 90,752 triangles from a 301k-triangle source — a major clarity upgrade over the earlier LOD, Meshopt compression.'
    )
  }),
  midwayExhibit('tbd', 'tbd', 'aircraft'),
  midwayExhibit('sbd', 'sbd', 'aircraft'),
  midwayExhibit('val', 'val', 'aircraft')
]

interface SpaceSeed extends Omit<ShowroomExhibit, 'section' | 'tone' | 'keywords' | 'theaterId'> {
  theaterId: string
  tone?: ShowroomTone
  load: () => Promise<THREE.Object3D>
}

function spaceExhibit(seed: SpaceSeed): ShowroomExhibit {
  const base: Omit<ShowroomExhibit, 'keywords'> = {
    ...seed,
    section: 'space',
    tone: seed.tone ?? 'aero'
  }
  return { ...base, keywords: collectKeywords(base) }
}

const APOLLO = bi('NASA', 'NASA')

const SPACE_EXHIBITS: ShowroomExhibit[] = [
  // ---------------- 阿波罗计划
  spaceExhibit({
    id: 'apollo-saturn-v',
    group: 'apollo',
    sideTag: APOLLO,
    name: bi('土星五号 Saturn V', 'Saturn V'),
    type: bi('三级重型运载火箭', 'Three-stage heavy-lift launch vehicle'),
    meta: bi('1967–1973 · 阿波罗计划 · 总装展示模型', '1967–1973 · Apollo Program · assembled display model'),
    summary: bi(
      '人类历史上最强大的运载火箭之一，总高约 110.6 米。1969 年 7 月 16 日，土星五号将阿波罗 11 号送入地月转移轨道。',
      'One of the most powerful launch vehicles ever built, standing about 110.6 m tall. On July 16, 1969, a Saturn V sent Apollo 11 toward the Moon.'
    ),
    modelNote: bi(
      '由分级土星五号、指令舱、服务舱与逃逸塔按真实比例总装而成，SLA 适配段为程序化弧面。',
      'Assembled to scale from the staged Saturn V plus the CM, SM and launch escape tower; the SLA fairing panels are procedural.'
    ),
    specs: [
      spec('高度', 'Height', '110.6 m'),
      spec('起飞质量', 'Liftoff mass', bi('约 2,970 t', '≈ 2,970 t')),
      spec('起飞推力', 'Thrust', bi('约 35,100 kN', '≈ 35,100 kN')),
      spec('级数', 'Stages', bi('3 级', '3'))
    ],
    file: bi('saturn-v-staged.glb（总装）', 'saturn-v-staged.glb (assembled)'),
    theaterId: 'apollo11',
    load: () => loadApolloShowcaseModel()
  }),
  spaceExhibit({
    id: 'apollo-cm',
    group: 'apollo',
    sideTag: APOLLO,
    name: bi('阿波罗指令舱 Command Module', 'Apollo Command Module (CM)'),
    type: bi('载人飞船指令舱', 'Crew command module'),
    meta: bi('北美航空 · 三名航天员座舱', 'North American Aviation · three-seat crew cabin'),
    summary: bi(
      '圆锥形指令舱是航天员往返月球轨道与再入地球的唯一舱段。阿波罗 11 号指令舱「哥伦比亚号」由迈克尔·柯林斯驾驶留在月球轨道，等待登月舱返回。',
      'The conical command module was the crew’s only cabin for lunar orbit and Earth reentry. Apollo 11’s “Columbia” stayed in lunar orbit with Michael Collins while the lunar module landed.'
    ),
    specs: [
      spec('高度', 'Height', '3.47 m'),
      spec('底部直径', 'Base diameter', '3.9 m'),
      spec('质量', 'Mass', bi('约 5.9 t', '≈ 5.9 t')),
      spec('乘员', 'Crew', bi('3 人', '3'))
    ],
    file: 'apollo-cm.glb',
    theaterId: 'apollo11',
    load: () => loadSpaceGlb('apollo-cm.glb')
  }),
  spaceExhibit({
    id: 'apollo-sm',
    group: 'apollo',
    sideTag: APOLLO,
    name: bi('阿波罗服务舱 Service Module', 'Apollo Service Module (SM)'),
    type: bi('推进与服务舱', 'Propulsion and service module'),
    meta: bi('北美航空 · 与指令舱合称 CSM', 'North American Aviation · paired with the CM as the CSM'),
    summary: bi(
      '为指令舱提供推进、电力、氧气、水与姿态控制。阿波罗 13 号途中服务舱氧气罐爆炸，航天员被迫放弃登月、绕月返回。',
      'Provided propulsion, power, oxygen, water and attitude control for the command module. During Apollo 13 an oxygen tank exploded; the crew had to abort the landing and swing around the Moon to return.'
    ),
    specs: [
      spec('长度', 'Length', bi('约 7.5 m', '≈ 7.5 m')),
      spec('直径', 'Diameter', '3.9 m'),
      spec('主发动机', 'Main engine', bi('约 91 kN', '≈ 91 kN')),
      spec('质量', 'Mass', bi('约 24.5 t', '≈ 24.5 t'))
    ],
    file: 'apollo-sm.glb',
    theaterId: 'apollo11',
    load: () => loadSpaceGlb('apollo-sm.glb')
  }),
  spaceExhibit({
    id: 'apollo-lunar-module',
    group: 'apollo',
    sideTag: APOLLO,
    name: bi('阿波罗登月舱 Lunar Module', 'Apollo Lunar Module (LM)'),
    type: bi('登月 / 上升两级飞船', 'Two-stage lunar lander'),
    meta: bi('格鲁曼 · 阿波罗 11 号「鹰号」', 'Grumman · Apollo 11 “Eagle”'),
    summary: bi(
      '由下降级与上升级组成，负责月面软着陆和月面起飞。1969 年 7 月 20 日，「鹰号」载着阿姆斯特朗与奥尔德林降落在静海基地。',
      'Composed of descent and ascent stages for powered lunar landing and liftoff. On July 20, 1969, “Eagle” landed Armstrong and Aldrin at Tranquility Base.'
    ),
    specs: [
      spec('高度', 'Height', bi('约 7.0 m', '≈ 7.0 m')),
      spec('着陆腿跨度', 'Landing gear span', '9.4 m'),
      spec('质量', 'Mass', bi('约 15.1 t', '≈ 15.1 t')),
      spec('乘员', 'Crew', bi('2 人', '2'))
    ],
    file: 'apollo-lunar-module.glb',
    theaterId: 'apollo11',
    load: () => loadSpaceGlb('apollo-lunar-module.glb')
  }),
  spaceExhibit({
    id: 'apollo-les',
    group: 'apollo',
    sideTag: APOLLO,
    name: bi('发射逃逸塔 Launch Escape System', 'Launch Escape System (LES)'),
    type: bi('发射逃逸系统', 'Launch abort tower'),
    meta: bi('阿波罗计划 · 发射应急逃逸', 'Apollo Program · launch abort system'),
    summary: bi(
      '安装在指令舱顶部的固体火箭塔，若发射初期发生故障，可在数秒内将指令舱拽离火箭，为航天员保留最后的逃生手段；正常入轨后被抛弃。',
      'A solid-rocket tower mounted atop the command module. If a launch emergency occurred, it could pull the crew cabin clear of the rocket within seconds; it was jettisoned once in orbit.'
    ),
    specs: [
      spec('高度', 'Height', bi('约 10 m', '≈ 10 m')),
      spec('推进', 'Propulsion', bi('固体火箭', 'Solid rocket')),
      spec('功能', 'Function', bi('紧急拉离指令舱', 'Abort crew module escape')),
      spec('状态', 'Status', bi('入轨前抛弃', 'Jettisoned before orbit'))
    ],
    file: 'apollo-les.glb',
    theaterId: 'apollo11',
    load: () => loadSpaceGlb('apollo-les.glb')
  }),

  // ---------------- SpaceX 时刻
  spaceExhibit({
    id: 'falcon9-stage',
    group: 'spacex',
    sideTag: bi('SPACEX', 'SPACEX'),
    name: bi('猎鹰 9 号一级助推器', 'Falcon 9 First Stage'),
    type: bi('可重复使用运载火箭一级', 'Reusable first stage'),
    meta: bi('2015-12-21 · ORBCOMM-2 · 首次陆上回收', 'Dec 21, 2015 · ORBCOMM-2 · first land recovery'),
    summary: bi(
      '2015 年 12 月 21 日，猎鹰 9 号一级助推器在完成入轨任务后垂直返回，稳稳降落在卡纳维拉尔角 1 号着陆区，这是轨道级火箭首次实现回收。',
      'On December 21, 2015, a Falcon 9 first stage returned after its orbital mission and landed upright at Landing Zone 1 in Cape Canaveral — the first recovery of an orbital-class booster.'
    ),
    specs: [
      spec('高度', 'Height', bi('约 41 m', '≈ 41 m')),
      spec('直径', 'Diameter', '3.7 m'),
      spec('发动机', 'Engines', '9× Merlin'),
      spec('首次陆上回收', 'First land recovery', '2015-12-21')
    ],
    modelNote: bi('展示为一级助推器部分（完整火箭的一级）。', 'Shows the first stage (booster) of the full rocket.'),
    file: 'falcon9-spacex.glb',
    theaterId: 'spacexMoments',
    load: () => loadFalconFirstStage()
  }),
  spaceExhibit({
    id: 'falcon-heavy',
    group: 'spacex',
    sideTag: bi('SPACEX', 'SPACEX'),
    name: bi('重型猎鹰 Falcon Heavy', 'Falcon Heavy'),
    type: bi('三芯级重型运载火箭', 'Three-core heavy-lift launch vehicle'),
    meta: bi('2018-02-06 · 肯尼迪航天中心 39A 首飞', 'Feb 6, 2018 · maiden flight from LC-39A'),
    summary: bi(
      '三枚芯级共 27 台发动机同时点火；两枚侧助推器在分离后折返，几乎同时降落在相邻的两处着陆区。',
      'All 27 engines across three cores ignited together; the two side boosters turned back and touched down almost simultaneously on adjacent pads.'
    ),
    specs: [
      spec('芯级', 'Cores', bi('3 枚并联', '3 side by side')),
      spec('近地轨道运力', 'LEO capacity', '63.8 t'),
      spec('侧助推器', 'Side boosters', '2'),
      spec('回收方式', 'Recovery', bi('双助推器同时着陆', 'Twin simultaneous landing'))
    ],
    file: 'falcon-heavy-v4.glb',
    theaterId: 'spacexMoments',
    load: () => loadSpaceGlb('falcon-heavy-v4.glb')
  }),
  spaceExhibit({
    id: 'starman-roadster',
    group: 'spacex',
    sideTag: bi('SPACEX', 'SPACEX'),
    name: bi('红色 Roadster 与 Starman', 'Red Roadster & Starman'),
    type: bi('首飞载荷 · 跑车与假人', 'Maiden-flight payload · car and mannequin'),
    meta: bi('2018-02-06 · 重型猎鹰首飞载荷', 'Feb 6, 2018 · payload aboard Falcon Heavy’s maiden flight'),
    summary: bi(
      'Starman 坐在红色 Roadster 的驾驶位上，身后是渐渐远去的地球。它没有登陆火星，而是进入绕太阳运行的轨道，越过火星轨道继续飞行。',
      'Starman sits belted into the red Roadster with Earth receding behind him. It did not land on Mars — it travels around the Sun on an orbit that crosses the orbit of Mars.'
    ),
    specs: [
      spec('座驾', 'Vehicle', bi('2008 款 Tesla Roadster', '2008 Tesla Roadster')),
      spec('驾驶员', 'Driver', 'Starman'),
      spec('轨道', 'Orbit', bi('绕日轨道', 'Heliocentric')),
      spec('去向', 'Trajectory', bi('越过火星轨道', 'Beyond Mars’s orbit'))
    ],
    modelNote: bi(
      '由 tesla-roadster-2008.glb 与 starman-driver.glb 组合而成，车身为红色涂装。',
      'Composite of tesla-roadster-2008.glb and starman-driver.glb with the red paint finish.'
    ),
    file: bi('tesla-roadster-2008.glb + starman-driver.glb', 'tesla-roadster-2008.glb + starman-driver.glb'),
    theaterId: 'spacexMoments',
    load: () => loadStarmanCard()
  }),
  spaceExhibit({
    id: 'starlink-sat',
    group: 'spacex',
    sideTag: bi('SPACEX', 'SPACEX'),
    name: bi('星链卫星 Starlink Satellite', 'Starlink Satellite'),
    type: bi('低轨通信卫星', 'Low-Earth-orbit communications satellite'),
    meta: bi('2019-05 · 首批 60 颗 · 平板构型', 'May 2019 · first 60 · flat-panel bus'),
    summary: bi(
      '60 颗平板卫星整齐堆叠在整流罩内，入轨后依次释放，在地球周围铺成通信阵列；随着后续发射，星座规模持续扩大，如今在轨卫星已超过 11000 颗。',
      'Sixty flat satellites rode stacked inside the fairing and deployed one by one into a communications constellation; today more than 11,000 satellites are in orbit.'
    ),
    specs: [
      spec('首批数量', 'First batch', bi('60 颗', '60')),
      spec('轨道高度', 'Orbit altitude', '≈ 550 km'),
      spec('构型', 'Form factor', bi('平板卫星 / 相控阵天线', 'Flat-panel / phased array')),
      spec('目标', 'Goal', bi('全球卫星互联网', 'Global broadband'))
    ],
    file: 'starlink-sat.glb',
    theaterId: 'spacexMoments',
    load: () => loadSpaceGlb('starlink-sat.glb')
  }),
  spaceExhibit({
    id: 'starmind',
    group: 'spacex',
    tone: 'concept',
    sideTag: bi('CONCEPT', 'CONCEPT'),
    name: bi('Starmind 太空数据中心', 'Starmind Space Data Center'),
    type: bi('概念卫星 · 轨道 AI 数据中心', 'Concept satellite · orbital AI data center'),
    meta: bi('概念设想 · 目前尚未部署', 'Proposed concept · none deployed yet'),
    summary: bi(
      'Starmind 是 SpaceX 计划中的太空 AI 数据中心卫星：中央计算舱展开大面积散热器与太阳翼，上百万颗卫星将组成超大规模阵列。',
      'Starmind is SpaceX’s proposed space-based AI data center satellite: a central compute module unfolds large radiators and solar wings; millions of satellites would form an ultra-large array.'
    ),
    specs: [
      spec('展开高度', 'Deployed height', '20 m'),
      spec('翼展', 'Wingspan', '70 m'),
      spec('计算载荷', 'Compute load', '150 kW'),
      spec('规划规模', 'Formation', bi('100 万颗', '1,000,000'))
    ],
    modelNote: bi('模型为程序化几何生成，不依赖外部 GLB 文件。', 'Procedural geometry generated in code; no external GLB file.'),
    file: bi('程序化几何（无 GLB）', 'Procedural geometry (no GLB)'),
    theaterId: 'spacexMoments',
    load: async () => buildStarmind()
  }),
  spaceExhibit({
    id: 'mars-base',
    group: 'spacex',
    tone: 'concept',
    sideTag: bi('CONCEPT', 'CONCEPT'),
    name: bi('火星基地 Mars Base', 'Mars Base'),
    type: bi('概念火星居住基地', 'Concept Mars habitat'),
    meta: bi('概念设想 · 尚未建成', 'Future concept · not built'),
    summary: bi(
      '未来的火星基地由居住舱、通信塔与太阳能阵列组成，在红色地表展开；远处的地球与火星出现在同一片星空里。',
      'A future Mars base spreads habitats, a communications tower and solar arrays across the red surface, with distant Earth and Mars sharing the same starry sky.'
    ),
    specs: [
      spec('位置', 'Location', bi('火星表面', 'Martian surface')),
      spec('组成', 'Elements', bi('居住舱、通信塔、太阳能阵列', 'Habitats, comms tower, solar arrays')),
      spec('能源', 'Power', bi('太阳能阵列', 'Solar arrays')),
      spec('状态', 'Status', bi('未来概念', 'Future concept'))
    ],
    modelNote: bi(
      '模型自带的大块方形地形已隐藏，仅保留居住舱、通信塔与太阳能阵列。',
      'The bundled square terrain is hidden so only the habitats, comms tower and solar arrays are shown.'
    ),
    file: 'mars-base-camp.glb',
    theaterId: 'spacexMoments',
    load: () => loadMarsBaseCamp()
  }),

  // ---------------- 天问一号
  spaceExhibit({
    id: 'long-march-5',
    group: 'tianwen',
    sideTag: bi('CNSA', 'CNSA'),
    name: bi('长征五号 Long March 5', 'Long March 5'),
    type: bi('大型两级低温运载火箭', 'Heavy-lift two-stage cryogenic rocket'),
    meta: bi('2020-07-23 · 文昌航天发射场 · 天问一号发射火箭', 'July 23, 2020 · Wenchang · launch vehicle for Tianwen-1'),
    summary: bi(
      '中国现役运力最大的运载火箭之一，绰号「胖五」。2020 年 7 月 23 日，长征五号在文昌航天发射场将天问一号火星探测器送入地火转移轨道。',
      'One of China’s most capable launch vehicles, nicknamed “Fat Five.” On July 23, 2020, it sent the Tianwen-1 Mars probe from Wenchang onto a trans-Mars trajectory.'
    ),
    specs: [
      spec('高度', 'Height', bi('约 57 m', '≈ 57 m')),
      spec('芯级直径', 'Core diameter', '5 m'),
      spec('起飞质量', 'Liftoff mass', bi('约 869 t', '≈ 869 t')),
      spec('构型', 'Configuration', bi('两级 + 4 助推器', '2 stages + 4 boosters'))
    ],
    file: 'long-march-5.glb',
    theaterId: 'tianwen1',
    load: () => loadSpaceGlb('long-march-5.glb')
  }),
  spaceExhibit({
    id: 'tianwen-orbiter',
    group: 'tianwen',
    sideTag: bi('CNSA', 'CNSA'),
    name: bi('天问一号环绕器 Tianwen-1 Orbiter', 'Tianwen-1 Orbiter'),
    type: bi('火星环绕器', 'Mars orbiter'),
    meta: bi('2020-07-23 发射 · 2021-02-10 进入环火轨道', 'Launched July 23, 2020 · entered Mars orbit Feb 10, 2021'),
    summary: bi(
      '天问一号环绕器在近火制动后进入环火轨道，携带中分辨率相机、高分辨率相机、次表层探测雷达、磁强计等 7 台科学载荷，对火星开展全球遥感探测，并为着陆巡视器提供中继通信。',
      'After braking into Mars orbit, the Tianwen-1 orbiter conducts global remote sensing with seven science payloads — including medium- and high-resolution cameras, a subsurface radar and a magnetometer — and relays communications for the lander and rover.'
    ),
    specs: [
      spec('发射质量', 'Launch mass', bi('探测器约 5 t', '≈ 5 t (stack)')),
      spec('高增益天线', 'High-gain antenna', '2.5 m'),
      spec('科学载荷', 'Science payloads', bi('7 台', '7')),
      spec('环火入轨', 'Mars orbit insertion', '2021-02-10')
    ],
    modelNote: bi(
      '依据公开影像与任务资料原创的程序化几何：六面柱金箔本体、2.5 m 高增益定向天线、两翼三片太阳翼、10 m 次表层探测雷达偶极天线与磁强计伸杆；与《向火星出发》场景中的环绕器同源。',
      'Procedural geometry modeled after public images and mission data: a gold-foil hexagonal bus, 2.5 m high-gain dish, two three-panel solar wings, 10 m radar dipole booms and a magnetometer boom — the same build used in the Tianwen-1 theater scene.'
    ),
    file: bi('程序化几何（无 GLB）', 'Procedural geometry (no GLB)'),
    theaterId: 'tianwen1',
    load: async () => buildTianwenOrbiter(1)
  }),
  spaceExhibit({
    id: 'tianwen-lander',
    group: 'tianwen',
    sideTag: bi('CNSA', 'CNSA'),
    name: bi('天问一号着陆平台 Tianwen-1 Landing Platform', 'Tianwen-1 Landing Platform'),
    type: bi('着陆巡视器 · 着陆平台', 'Lander · landing platform'),
    meta: bi('2021-05-15 · 着陆乌托邦平原南部', 'May 15, 2021 · landed in southern Utopia Planitia'),
    summary: bi(
      '2021 年 5 月 15 日，天问一号着陆巡视器穿越火星大气后软着陆于乌托邦平原南部。着陆平台以四条 A 字着陆腿和蜂窝缓冲足垫吸收冲击，5 月 22 日祝融号火星车经双桁架坡道驶上火星表面。',
      'On May 15, 2021, the Tianwen-1 entry-descent-landing stack touched down softly in southern Utopia Planitia. Four A-frame legs with honeycomb crush pads absorbed the impact, and on May 22 the Zhurong rover drove down twin truss ramps onto the Martian surface.'
    ),
    specs: [
      spec('着陆日期', 'Landing date', '2021-05-15'),
      spec('着陆点', 'Landing site', bi('乌托邦平原南部', 'Southern Utopia Planitia')),
      spec('平台构型', 'Configuration', bi('六边形平台 + 四着陆腿 + 双坡道', 'Hex deck + 4 legs + twin ramps')),
      spec('坡道长度', 'Ramp length', '4.1 m')
    ],
    modelNote: bi(
      '按 CNSA 公开着陆影像与祝融号尺寸原创的程序化几何：六边形平台、四条 A 字着陆腿与蜂窝缓冲足垫、两条平行桁架坡道、甲板设备与国旗贴图；展示为着陆后坡道展开状态，与《向火星出发》场景同源。',
      'Procedural geometry based on public CNSA landing imagery and Zhurong’s dimensions: hexagonal deck, four A-frame legs with honeycomb pads, twin parallel truss ramps, deck equipment and a flag decal — shown with ramps deployed after landing, matching the Tianwen-1 theater scene.'
    ),
    file: bi('程序化几何（无 GLB）', 'Procedural geometry (no GLB)'),
    theaterId: 'tianwen1',
    load: async () => buildTianwenLander(1)
  }),
  spaceExhibit({
    id: 'zhurong-rover',
    group: 'tianwen',
    sideTag: bi('CNSA', 'CNSA'),
    name: bi('祝融号火星车 Zhurong Rover', 'Zhurong Mars Rover'),
    type: bi('火星巡视器', 'Mars rover'),
    meta: bi('2021-05-15 · 天问一号着陆乌托邦平原', 'May 15, 2021 · Tianwen-1 landing at Utopia Planitia'),
    summary: bi(
      '中国首辆火星巡视器。2021 年 5 月 15 日随天问一号着陆器降落于乌托邦平原南部，5 月 22 日驶上火星表面，开展地形地貌、土壤与气象探测。',
      'China’s first Mars rover. It landed with the Tianwen-1 lander in southern Utopia Planitia on May 15, 2021 and drove onto the surface on May 22 to study terrain, soil and weather.'
    ),
    specs: [
      spec('质量', 'Mass', bi('约 240 kg', '≈ 240 kg')),
      spec('尺寸', 'Dimensions', bi('约 2.6 × 3.0 × 1.85 m', '≈ 2.6 × 3.0 × 1.85 m')),
      spec('设计寿命', 'Design life', bi('90 个火星日', '90 sols')),
      spec('着陆区', 'Landing site', bi('乌托邦平原', 'Utopia Planitia'))
    ],
    file: 'zhurong-rover.glb',
    theaterId: 'tianwen1',
    load: () => loadSpaceGlb('zhurong-rover.glb')
  })
]

export const SHOWROOM_EXHIBITS: ShowroomExhibit[] = [...MIDWAY_EXHIBITS, ...SPACE_EXHIBITS]

export const DEFAULT_EXHIBIT_ID = 'enterprise'

export function getShowroomSection(id: ShowroomSectionId | undefined): ShowroomSectionDef | undefined {
  return SHOWROOM_SECTIONS.find((section) => section.id === id)
}

export function getShowroomGroupLabel(sectionId: ShowroomSectionId, groupId: string): Text {
  const section = getShowroomSection(sectionId)
  return section?.groups.find((group) => group.id === groupId)?.label ?? groupId
}
