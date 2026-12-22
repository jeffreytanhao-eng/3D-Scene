import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { METER, buildCommandServiceModule, buildSaturnV } from './apolloModels'
import { softMaterials } from './apolloLunarModule'

/** 延迟到真正加载模型时再解析 baseURI，避免 Node 环境（scene:check）导入模块时报错 */
function modelUrl(file: string): string {
  return new URL(`${import.meta.env.BASE_URL}assets/models/${file}?v=3`, document.baseURI).href
}

interface BakedMesh {
  name: string
  path: string[]
  geometry: THREE.BufferGeometry
  material: THREE.Material | THREE.Material[]
}

/**
 * KHR_mesh_quantization 的归一化整数顶点直接做矩阵烘焙会写回 Int16Array 导致塌缩，
 * 先转成 Float32 再应用世界矩阵。
 */
function dequantizeAttribute(geometry: THREE.BufferGeometry, name: string): void {
  const attr = geometry.getAttribute(name) as THREE.BufferAttribute | THREE.InterleavedBufferAttribute | undefined
  if (!attr || !attr.normalized) return
  const itemSize = attr.itemSize
  const count = attr.count
  const array = new Float32Array(count * itemSize)
  for (let i = 0; i < count; i += 1) {
    for (let k = 0; k < itemSize; k += 1) {
      const value = k === 0 ? attr.getX(i) : k === 1 ? attr.getY(i) : k === 2 ? attr.getZ(i) : 0
      array[i * itemSize + k] = value
    }
  }
  geometry.setAttribute(name, new THREE.BufferAttribute(array, itemSize))
}

/** 把 GLB 内所有网格的世界变换烘焙进几何，后续按语义分组时无需再关心节点层级变换 */
async function loadBaked(file: string): Promise<BakedMesh[]> {
  const loader = new GLTFLoader()
  loader.setMeshoptDecoder(MeshoptDecoder)
  const gltf = await loader.loadAsync(modelUrl(file))
  const root = gltf.scene ?? gltf.scenes[0]
  if (!root) throw new Error(`empty glb: ${file}`)
  root.updateMatrixWorld(true)
  const out: BakedMesh[] = []
  const walk = (object: THREE.Object3D, path: string[]): void => {
    const next = object.name ? [...path, object.name] : path
    if (object instanceof THREE.Mesh) {
      const geometry = object.geometry.clone()
      dequantizeAttribute(geometry, 'position')
      dequantizeAttribute(geometry, 'normal')
      geometry.applyMatrix4(object.matrixWorld)
      out.push({ name: object.name, path: next, geometry, material: object.material })
    }
    for (const child of object.children) walk(child, next)
  }
  walk(root, [])
  return out
}

function meshBox(mesh: BakedMesh): THREE.Box3 {
  mesh.geometry.computeBoundingBox()
  return mesh.geometry.boundingBox!.clone()
}

function groupBox(meshes: BakedMesh[]): THREE.Box3 {
  const box = new THREE.Box3()
  for (const mesh of meshes) box.union(meshBox(mesh))
  return box
}

/** 把一组网格的原点挪到 shift（模型空间，米），再整体缩放到场景单位 */
function makeGroup(meshes: BakedMesh[], shift: THREE.Vector3, scale: number): THREE.Group {
  const group = new THREE.Group()
  const inner = new THREE.Group()
  inner.position.copy(shift).multiplyScalar(-1)
  for (const mesh of meshes) inner.add(new THREE.Mesh(mesh.geometry, mesh.material))
  group.add(inner)
  group.scale.setScalar(scale)
  return group
}

export interface SlaPanel {
  group: THREE.Group
  /** 面板质心相对箭体底部中心的偏移（场景单位，箭体局部坐标） */
  offset: THREE.Vector3
}

export interface ApolloRocketModel {
  stage1: THREE.Group
  stage2: THREE.Group
  s4b: THREE.Group
  slaPanels: SlaPanel[]
  csm: THREE.Group
  /** 指令/服务舱总长（场景单位），与旧版 11.3 m 对齐 */
  csmLength: number
  /** 指令舱底面相对服务舱主发动机喷口的距离（场景单位） */
  csmCmBase: number
  tower: THREE.Group
  offsets: { stage2: number; s4b: number; sla: number; csm: number; tower: number }
  height: number
  slaHeight: number
}

/** 用现有程序化模型拼出同结构的占位箭体，供新模型加载前/失败时使用 */
export function buildFallbackRocketModel(): ApolloRocketModel {
  const legacy = buildSaturnV()
  return {
    stage1: legacy.stage1,
    stage2: legacy.stage2,
    s4b: legacy.s4b,
    slaPanels: [{ group: legacy.sla, offset: new THREE.Vector3(0, legacy.offsets.sla, 0) }],
    csm: buildCommandServiceModule(),
    csmLength: 11.3 * METER,
    csmCmBase: 7.9 * METER,
    tower: legacy.tower,
    offsets: { ...legacy.offsets },
    height: legacy.height,
    slaHeight: 8.5 * METER
  }
}

/** KSP 指令舱 + 服务舱叠放：按真实直径归一，再整体缩放到 11.3 m 总长 */
function buildCsm(cm: BakedMesh[], sm: BakedMesh[]): { group: THREE.Group; length: number; cmBase: number; diameter: number } {
  const smBox = groupBox(sm)
  const body = sm.find((mesh) => mesh.name.includes('Service_Module_Apollo_SM_0')) ?? sm[0]
  const bodyBox = meshBox(body)
  const bodyDia = Math.max(bodyBox.max.x - bodyBox.min.x, bodyBox.max.z - bodyBox.min.z)
  const smScale = 3.9 / bodyDia
  const bodyCenter = bodyBox.getCenter(new THREE.Vector3())

  const smInner = new THREE.Group()
  for (const mesh of sm) smInner.add(new THREE.Mesh(mesh.geometry, mesh.material))
  smInner.scale.setScalar(smScale)
  smInner.position.set(-bodyCenter.x * smScale, -smBox.min.y * smScale, -bodyCenter.z * smScale)
  const smHeight = (smBox.max.y - smBox.min.y) * smScale

  const cmBox = groupBox(cm)
  const cmCenter = cmBox.getCenter(new THREE.Vector3())
  const cmDia = Math.max(cmBox.max.x - cmBox.min.x, cmBox.max.z - cmBox.min.z)
  const cmScale = 3.9 / cmDia
  const decoupler = sm.find((mesh) => mesh.name.includes('CM_Decoupler_Apollo_SM_0'))
  const decouplerTop = decoupler ? (meshBox(decoupler).max.y - smBox.min.y) * smScale : smHeight
  const cmBottom = decouplerTop - 0.04

  const cmInner = new THREE.Group()
  for (const mesh of cm) cmInner.add(new THREE.Mesh(mesh.geometry, mesh.material))
  cmInner.scale.setScalar(cmScale)
  cmInner.position.set(-cmCenter.x * cmScale, cmBottom - cmBox.min.y * cmScale, -cmCenter.z * cmScale)
  const cmTop = cmBottom + (cmBox.max.y - cmBox.min.y) * cmScale

  const total = Math.max(smHeight, cmTop)
  const k = 11.3 / total
  const group = new THREE.Group()
  group.add(smInner, cmInner)
  group.scale.setScalar(k * METER)
  return { group, length: 11.3 * METER, cmBase: cmBottom * k * METER, diameter: 3.9 * k }
}

/** 登月舱适配段拆成四片弧面，分离时可自然向外抛离 */
function buildSlaPanels(slaOffsetMeters: number): SlaPanel[] {
  const height = 8.5 * METER
  const rTop = 1.98 * METER
  const rBot = 3.3 * METER
  const material = new THREE.MeshStandardMaterial({
    color: 0xe6e8e4,
    roughness: 0.58,
    metalness: 0.2,
    side: THREE.DoubleSide
  })
  const panels: SlaPanel[] = []
  for (let index = 0; index < 4; index += 1) {
    const start = (index * Math.PI) / 2
    const geometry = new THREE.CylinderGeometry(rTop, rBot, height, 14, 1, true, start, Math.PI / 2)
    geometry.translate(0, height / 2, 0)
    geometry.computeBoundingBox()
    const center = geometry.boundingBox!.getCenter(new THREE.Vector3())
    geometry.translate(-center.x, -center.y, -center.z)
    const group = new THREE.Group()
    group.add(new THREE.Mesh(geometry, material))
    panels.push({
      group,
      offset: new THREE.Vector3(center.x, slaOffsetMeters * METER + center.y, center.z)
    })
  }
  return panels
}

/**
 * 载入新版阿波罗箭体：
 * - Sketchfab 分级土星五号（S-IC / S-II / S-IVB 带独立节点）
 * - KSP 指令舱 + 服务舱 + 逃逸塔，按真实比例与土星五号拼接
 * - 程序化 SLA 四片弧面
 */
export async function loadApolloRocketModel(): Promise<ApolloRocketModel> {
  const [saturn, cm, sm, les] = await Promise.all([
    loadBaked('saturn-v-staged.glb'),
    loadBaked('apollo-cm.glb'),
    loadBaked('apollo-sm.glb'),
    loadBaked('apollo-les.glb')
  ])

  const pick = (name: string): BakedMesh[] => saturn.filter((mesh) => mesh.path.includes(name))
  const s1 = pick('S-IC')
  const interstage = pick('Interstage')
  const s2 = pick('S-II')
  const s2Top = pick('S-II_Top')
  const s4bRaw = pick('S-IVB')
  const instrument = pick('Instrument_Unit')
  if (!s1.length || !s2.length || !s4bRaw.length) throw new Error('土星五号缺少分级节点')

  // 原模型把级间段、上面级适配环与仪器舱摆放在箭体旁边，这里逐个挪回中轴并贴合
  const recenter = (meshes: BakedMesh[], yShift: number): void => {
    if (!meshes.length) return
    const box = groupBox(meshes)
    const cx = (box.min.x + box.max.x) / 2
    const cz = (box.min.z + box.max.z) / 2
    for (const mesh of meshes) mesh.geometry.translate(-cx, yShift, -cz)
  }
  recenter(interstage, -1)
  recenter(s2Top, -1)
  recenter(instrument, -0.9)

  const box1 = groupBox(s1)
  const stage1 = makeGroup(s1, new THREE.Vector3((box1.min.x + box1.max.x) / 2, box1.min.y, (box1.min.z + box1.max.z) / 2), METER)
  const stage1Top = box1.max.y - box1.min.y

  const stage2Meshes = [...interstage, ...s2]
  const box2 = groupBox(stage2Meshes)
  const stage2 = makeGroup(stage2Meshes, new THREE.Vector3((box2.min.x + box2.max.x) / 2, stage1Top, (box2.min.z + box2.max.z) / 2), METER)
  const stage2Top = stage1Top + (box2.max.y - stage1Top)

  const s4bMeshes = [...s2Top, ...s4bRaw, ...instrument]
  const box4 = groupBox(s4bMeshes)
  const s4b = makeGroup(s4bMeshes, new THREE.Vector3((box4.min.x + box4.max.x) / 2, stage2Top, (box4.min.z + box4.max.z) / 2), METER)
  const s4bTop = stage2Top + (box4.max.y - stage2Top)

  const slaOffsetMeters = s4bTop
  const csmOffsetMeters = slaOffsetMeters + 8.5
  const csm = buildCsm(cm, sm)

  const lesBox = groupBox(les)
  const lesDia = Math.max(lesBox.max.x - lesBox.min.x, lesBox.max.z - lesBox.min.z)
  const lesScale = csm.diameter / lesDia
  const tower = makeGroup(
    les,
    new THREE.Vector3((lesBox.min.x + lesBox.max.x) / 2, lesBox.min.y, (lesBox.min.z + lesBox.max.z) / 2),
    lesScale * METER
  )
  const towerOffset = csmOffsetMeters * METER + csm.cmBase
  const slaPanels = buildSlaPanels(slaOffsetMeters)
  const height = csmOffsetMeters * METER + csm.length

  softMaterials(stage1)
  softMaterials(stage2)
  softMaterials(s4b)
  softMaterials(csm.group)
  softMaterials(tower)

  return {
    stage1,
    stage2,
    s4b,
    slaPanels,
    csm: csm.group,
    csmLength: csm.length,
    csmCmBase: csm.cmBase,
    tower,
    offsets: {
      stage2: stage1Top * METER,
      s4b: stage2Top * METER,
      sla: slaOffsetMeters * METER,
      csm: csmOffsetMeters * METER,
      tower: towerOffset
    },
    height,
    slaHeight: 8.5 * METER
  }
}

/** 卡片展示用：把完整土星五号总装成单个静态模型 */
export async function loadApolloShowcaseModel(): Promise<THREE.Group> {
  const model = await loadApolloRocketModel()
  const group = new THREE.Group()
  model.stage1.position.set(0, 0, 0)
  model.stage2.position.set(0, model.offsets.stage2, 0)
  model.s4b.position.set(0, model.offsets.s4b, 0)
  model.csm.position.set(0, model.offsets.csm, 0)
  model.tower.position.set(0, model.offsets.tower, 0)
  group.add(model.stage1, model.stage2, model.s4b, model.csm, model.tower)
  for (const panel of model.slaPanels) {
    panel.group.position.copy(panel.offset)
    group.add(panel.group)
  }
  return group
}
