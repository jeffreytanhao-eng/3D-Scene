import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { buildLongMarch5 } from './marsModels'
import { softMaterials } from './apolloLunarModule'

function modelUrl(file: string): string {
  return new URL(`${import.meta.env.BASE_URL}assets/models/${file}?v=3`, document.baseURI).href
}

interface BakedMesh {
  path: string[]
  materialName: string
  geometry: THREE.BufferGeometry
  material: THREE.Material
}

/**
 * KHR_mesh_quantization 会把顶点存成归一化整数，直接 applyMatrix4 会把浮点结果写回
 * Int16Array 造成几何塌缩，这里先转成 Float32 再做烘焙。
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

function dequantizeGeometry(geometry: THREE.BufferGeometry): void {
  dequantizeAttribute(geometry, 'position')
  dequantizeAttribute(geometry, 'normal')
}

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
      dequantizeGeometry(geometry)
      geometry.applyMatrix4(object.matrixWorld)
      const material = Array.isArray(object.material) ? object.material[0] : object.material
      out.push({ path: next, materialName: material?.name ?? '', geometry, material })
    }
    for (const child of object.children) walk(child, next)
  }
  walk(root, [])
  return out
}

function meshBox(mesh: { geometry: THREE.BufferGeometry }): THREE.Box3 {
  mesh.geometry.computeBoundingBox()
  return mesh.geometry.boundingBox!.clone()
}

function unionBox(meshes: Array<{ geometry: THREE.BufferGeometry }>): THREE.Box3 {
  const box = new THREE.Box3()
  for (const mesh of meshes) box.union(meshBox(mesh))
  return box
}

interface TriangleBucket {
  position: number[]
  normal: number[]
  uv: number[]
}

function pushTriangle(bucket: TriangleBucket, geometry: THREE.BufferGeometry, indices: number[]): void {
  const pos = geometry.attributes.position
  const norm = geometry.attributes.normal
  const uv = geometry.attributes.uv
  for (const index of indices) {
    bucket.position.push(pos.getX(index), pos.getY(index), pos.getZ(index))
    if (norm) bucket.normal.push(norm.getX(index), norm.getY(index), norm.getZ(index))
    if (uv) bucket.uv.push(uv.getX(index), uv.getY(index))
  }
}

function bucketGeometry(bucket: TriangleBucket): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(bucket.position, 3))
  if (bucket.normal.length) {
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(bucket.normal, 3))
  } else {
    geometry.computeVertexNormals()
  }
  if (bucket.uv.length) geometry.setAttribute('uv', new THREE.Float32BufferAttribute(bucket.uv, 2))
  geometry.computeBoundingSphere()
  return geometry
}

/** 按三角形质心把网格拆进多个桶；classify 返回桶编号 */
function splitGeometry(
  geometry: THREE.BufferGeometry,
  classify: (x: number, y: number, z: number) => number
): Map<number, THREE.BufferGeometry> {
  const buckets = new Map<number, TriangleBucket>()
  const pos = geometry.attributes.position
  const index = geometry.index
  const triCount = index ? index.count / 3 : pos.count / 3
  const at = (i: number): number => (index ? index.getX(i) : i)
  for (let tri = 0; tri < triCount; tri += 1) {
    const i0 = at(tri * 3)
    const i1 = at(tri * 3 + 1)
    const i2 = at(tri * 3 + 2)
    const cx = (pos.getX(i0) + pos.getX(i1) + pos.getX(i2)) / 3
    const cy = (pos.getY(i0) + pos.getY(i1) + pos.getY(i2)) / 3
    const cz = (pos.getZ(i0) + pos.getZ(i1) + pos.getZ(i2)) / 3
    const key = classify(cx, cy, cz)
    let bucket = buckets.get(key)
    if (!bucket) {
      bucket = { position: [], normal: [], uv: [] }
      buckets.set(key, bucket)
    }
    pushTriangle(bucket, geometry, [i0, i1, i2])
  }
  const out = new Map<number, THREE.BufferGeometry>()
  for (const [key, bucket] of buckets) out.set(key, bucketGeometry(bucket))
  return out
}

/* ------------------------------ 长征五号 ------------------------------ */

/** 原始模型尺寸与真实尺寸对应：总高 15.92 单位 → 57 m */
const RAW_BOTTOM = -7.36
const RAW_TOP = 8.56
const UNIT_TO_METER = 57 / (RAW_TOP - RAW_BOTTOM)
const CORE_TOP_RAW = RAW_BOTTOM + 33 / UNIT_TO_METER
const UPPER_TOP_RAW = RAW_BOTTOM + 44 / UNIT_TO_METER
const BOOSTER_CENTERS: Array<[number, number]> = [
  [0.82, -0.93],
  [-0.8, -0.94],
  [0.86, 0.8],
  [-0.85, 0.81]
]

function nearestBooster(x: number, z: number): number {
  let best = 0
  let bestDist = Number.POSITIVE_INFINITY
  for (let i = 0; i < BOOSTER_CENTERS.length; i += 1) {
    const dx = x - BOOSTER_CENTERS[i][0]
    const dz = z - BOOSTER_CENTERS[i][1]
    const dist = dx * dx + dz * dz
    if (dist < bestDist) {
      bestDist = dist
      best = i
    }
  }
  return best
}

const BUCKET_BOOSTERS = [0, 1, 2, 3]
const BUCKET_CORE = 4
const BUCKET_UPPER = 5
const BUCKET_FAIRING = 6

function classifyCoreY(_x: number, y: number, _z: number): number {
  if (y < CORE_TOP_RAW) return BUCKET_CORE
  if (y < UPPER_TOP_RAW) return BUCKET_UPPER
  return BUCKET_FAIRING
}

function classifyBase(x: number, y: number, z: number): number {
  const radius = Math.hypot(x, z)
  if (y < 0.6 && radius > 0.72) {
    const index = nearestBooster(x, z)
    const dx = x - BOOSTER_CENTERS[index][0]
    const dz = z - BOOSTER_CENTERS[index][1]
    if (dx * dx + dz * dz < 0.65 * 0.65) return BUCKET_BOOSTERS[index]
  }
  return classifyCoreY(x, y, z)
}

export interface RocketPart {
  group: THREE.Group
  /** 相对箭体底部中心的偏移（场景单位） */
  offset: THREE.Vector3
}

export interface LongMarch5Model {
  core: THREE.Group
  upper: THREE.Group
  boosters: RocketPart[]
  fairingHalves: RocketPart[]
  /** 各级在箭体总成中的纵向偏移（场景单位） */
  offsets: { upper: number; fairing: number; orbiter: number }
  upperHeight: number
  height: number
}

function buildPart(meshes: Array<{ geometry: THREE.BufferGeometry; material: THREE.Material }>, shift: THREE.Vector3, scale: number): THREE.Group {
  const group = new THREE.Group()
  const inner = new THREE.Group()
  inner.position.copy(shift).multiplyScalar(-1)
  for (const mesh of meshes) inner.add(new THREE.Mesh(mesh.geometry, mesh.material))
  group.add(inner)
  group.scale.setScalar(scale)
  return group
}

/** 程序化长征五号占位模型，转换成与新版加载器相同的分件结构 */
export function buildFallbackLongMarch5(meterScale: number): LongMarch5Model {
  const legacy = buildLongMarch5(meterScale)
  return {
    core: legacy.core,
    upper: legacy.upper,
    boosters: [{ group: legacy.boosters, offset: new THREE.Vector3() }],
    fairingHalves: [{ group: legacy.fairing, offset: new THREE.Vector3(0, legacy.offsets.fairing, 0) }],
    offsets: {
      upper: legacy.offsets.upper,
      fairing: legacy.offsets.fairing,
      orbiter: legacy.offsets.fairing
    },
    upperHeight: legacy.offsets.fairing - legacy.offsets.upper,
    height: legacy.height
  }
}

/**
 * 载入 Sketchfab 长征五号模型并按位置拆分为芯级、四枚助推器、上面级与左右两片整流罩。
 * 原模型把箭体与助推器合并成少量网格，这里按三角形质心与到助推器轴线的距离分件。
 */
export async function loadLongMarch5Model(meterScale: number): Promise<LongMarch5Model> {
  const baked = await loadBaked('long-march-5.glb')
  const buckets: Array<Array<{ geometry: THREE.BufferGeometry; material: THREE.Material }>> = Array.from(
    { length: 7 },
    () => []
  )

  const addGeometry = (bucket: number, geometry: THREE.BufferGeometry, material: THREE.Material): void => {
    buckets[bucket].push({ geometry, material })
  }

  for (const mesh of baked) {
    const node = mesh.path.find((part) => part.startsWith('Cylinder.'))
    const name = mesh.materialName
    const engineNode = node && node !== 'Cylinder.001_4'

    if (engineNode) {
      if (node === 'Cylinder.003_6') {
        addGeometry(BUCKET_CORE, mesh.geometry, mesh.material)
      } else {
        const box = meshBox(mesh)
        const center = box.getCenter(new THREE.Vector3())
        addGeometry(BUCKET_BOOSTERS[nearestBooster(center.x, center.z)], mesh.geometry, mesh.material)
      }
      continue
    }

    if (name === 'Base_material') {
      for (const [key, geometry] of splitGeometry(mesh.geometry, classifyBase)) addGeometry(key, geometry, mesh.material)
    } else if (name === 'Material.003') {
      for (const [key, geometry] of splitGeometry(mesh.geometry, classifyCoreY)) addGeometry(key, geometry, mesh.material)
    } else if (name === 'booster_color' || name === 'Material.001' || name === 'Grey' || name === 'material') {
      for (const [key, geometry] of splitGeometry(mesh.geometry, (x, _y, z) => BUCKET_BOOSTERS[nearestBooster(x, z)])) {
        addGeometry(key, geometry, mesh.material)
      }
    } else if (name === 'material_0') {
      for (const [key, geometry] of splitGeometry(mesh.geometry, classifyCoreY)) addGeometry(key, geometry, mesh.material)
    } else if (name === 'Line_and_flag' || name === 'Material.008' || name === 'Material.006' || name === '5logo') {
      addGeometry(BUCKET_CORE, mesh.geometry, mesh.material)
    } else if (name === 'material_9') {
      addGeometry(BUCKET_UPPER, mesh.geometry, mesh.material)
    } else if (name === 'logo' || name === 'flag') {
      addGeometry(BUCKET_FAIRING, mesh.geometry, mesh.material)
    } else {
      // 其余按包围盒中心高度归属
      const center = meshBox(mesh).getCenter(new THREE.Vector3())
      addGeometry(classifyCoreY(center.x, center.y, center.z), mesh.geometry, mesh.material)
    }
  }

  const coreBox = unionBox(buckets[BUCKET_CORE])
  const axisX = (coreBox.min.x + coreBox.max.x) / 2
  const axisZ = (coreBox.min.z + coreBox.max.z) / 2
  const scale = UNIT_TO_METER * meterScale

  const core = buildPart(buckets[BUCKET_CORE], new THREE.Vector3(axisX, RAW_BOTTOM, axisZ), scale)

  const boosters: RocketPart[] = BUCKET_BOOSTERS.map((bucket) => {
    const box = unionBox(buckets[bucket])
    const center = box.getCenter(new THREE.Vector3())
    const group = buildPart(buckets[bucket], new THREE.Vector3(center.x, RAW_BOTTOM, center.z), scale)
    return {
      group,
      offset: new THREE.Vector3((center.x - axisX) * scale, 0, (center.z - axisZ) * scale)
    }
  })

  const upper = buildPart(buckets[BUCKET_UPPER], new THREE.Vector3(axisX, CORE_TOP_RAW, axisZ), scale)

  // 整流罩沿对称面切成左右两半，各自以自身包围盒中心为原点，方便向外抛离并翻滚
  const fairingSides: Array<Array<{ geometry: THREE.BufferGeometry; material: THREE.Material }>> = [[], []]
  for (const mesh of buckets[BUCKET_FAIRING]) {
    for (const [key, geometry] of splitGeometry(mesh.geometry, (x) => (x >= axisX ? 0 : 1))) {
      fairingSides[key].push({ geometry, material: mesh.material })
    }
  }
  const fairingHalves: RocketPart[] = fairingSides.map((meshes) => {
    const box = unionBox(meshes)
    const center = box.getCenter(new THREE.Vector3())
    return {
      group: buildPart(meshes, center, scale),
      offset: new THREE.Vector3(
        (center.x - axisX) * scale,
        (center.y - RAW_BOTTOM) * scale,
        (center.z - axisZ) * scale
      )
    }
  })

  for (const part of [core, upper, ...boosters.map((item) => item.group), ...fairingHalves.map((item) => item.group)]) {
    softMaterials(part)
  }

  return {
    core,
    upper,
    boosters,
    fairingHalves,
    offsets: {
      upper: 33 * meterScale,
      fairing: 44 * meterScale,
      orbiter: 44 * meterScale
    },
    upperHeight: 11 * meterScale,
    height: 57 * meterScale
  }
}

/** 卡片展示用：把长征五号总装成单个静态模型 */
export async function loadLongMarch5ShowcaseModel(meterScale = 1): Promise<THREE.Group> {
  const model = await loadLongMarch5Model(meterScale)
  const group = new THREE.Group()
  group.add(model.core)
  model.upper.position.set(0, model.offsets.upper, 0)
  group.add(model.upper)
  for (const booster of model.boosters) {
    booster.group.position.copy(booster.offset)
    group.add(booster.group)
  }
  for (const half of model.fairingHalves) {
    half.group.position.copy(half.offset)
    group.add(half.group)
  }
  return group
}

/** 载入 Sketchfab 祝融号：按真实尺寸放大 1.8 倍（约 3.15×1.85×2.58 m），居中并落到底面，车头朝 +Z */
export async function loadZhurongModel(meterScale: number): Promise<THREE.Group | null> {
  const loader = new GLTFLoader()
  loader.setMeshoptDecoder(MeshoptDecoder)
  const gltf = await loader.loadAsync(modelUrl('zhurong-rover.glb'))
  const root = gltf.scene ?? gltf.scenes[0]
  if (!root) return null
  root.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(root)
  const center = box.getCenter(new THREE.Vector3())
  const scale = 1.8 * meterScale
  root.scale.setScalar(scale)
  root.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale)
  const wrap = new THREE.Group()
  wrap.add(root)
  softMaterials(wrap)
  return wrap
}
