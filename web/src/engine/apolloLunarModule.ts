import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'

/**
 * NASA 官方登月舱模型（Apollo Lunar Module，来自 NASA 3D Resources）。
 * 模型是一个整体：下降级与上升级被合并成一堆同层网格，这里按原始模型的
 * 高度把网格切成两部分，才能在分镜里继续表现“上升级起飞离开下降级”。
 */

/**
 * 原始模型包围盒（模型单位）：底面 0.10、上升级底面 2.19、顶端 5.12。
 * 2.19 是试出来的拆分高度：舱体网格的底面在 2.209～2.419 之间，低于 2.19 的
 * 就是下降级本体、着陆腿与桁架。
 */
const MODEL_MIN_Y = 0.1
const MODEL_DECK_Y = 2.19
const MODEL_HEIGHT = 5.02

export interface LunarModuleModel {
  /** 下降级：原点在着陆脚底面 */
  descent: THREE.Group
  /** 上升级：原点在该级底面 */
  ascent: THREE.Group
  /** 上升级底面相对地面的高度（场景单位），与程序化模型一致 */
  ascentBaseY: number
}

function modelUrl(): string {
  return new URL(`${import.meta.env.BASE_URL}assets/models/apollo-lunar-module.glb?v=3`, document.baseURI).href
}

/** 场景里没有环境贴图，金属度过高的材质会发黑，这里按科普展示需要压一压 */
function softenMaterial(material: THREE.Material): void {
  const standard = material as THREE.MeshStandardMaterial
  if (!standard.isMeshStandardMaterial) return
  standard.metalness = Math.min(standard.metalness, 0.3)
  standard.roughness = Math.max(standard.roughness, 0.55)
  standard.needsUpdate = true
}

/** 遍历并压暗金属材质：场景与右侧卡片共用 */
export function softMaterials(root: THREE.Object3D): void {
  const done = new Set<THREE.Material>()
  root.traverse((object) => {
    const mesh = object as THREE.Mesh
    if (!mesh.isMesh) return
    const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
    for (const material of list) {
      if (!material || done.has(material)) continue
      done.add(material)
      softenMaterial(material)
    }
  })
}

/**
 * 载入登月舱模型并拆成下降级/上升级两部分，整体缩放到 targetHeight。
 * 加载或拆分失败时返回 null，调用方继续使用程序化模型。
 */
export async function loadLunarModuleModel(targetHeight: number): Promise<LunarModuleModel | null> {
  const loader = new GLTFLoader()
  loader.setMeshoptDecoder(MeshoptDecoder)
  const gltf = await loader.loadAsync(modelUrl())
  const root = gltf.scene ?? gltf.scenes[0]
  if (!root) return null
  root.updateMatrixWorld(true)

  const box = new THREE.Box3()
  const ascentMeshes: THREE.Mesh[] = []
  const descentMeshes: THREE.Mesh[] = []
  root.traverse((object) => {
    const mesh = object as THREE.Mesh
    if (!mesh.isMesh) return
    // 模型没有额外变换，世界包围盒即模型空间包围盒
    box.setFromObject(mesh)
    if (box.min.y >= MODEL_DECK_Y) ascentMeshes.push(mesh)
    else descentMeshes.push(mesh)
  })
  if (!ascentMeshes.length || !descentMeshes.length) return null

  const descent = new THREE.Group()
  const ascent = new THREE.Group()
  const descentInner = new THREE.Group()
  const ascentInner = new THREE.Group()
  // 把两级各自的原点挪到底面，后续摆位逻辑与程序化模型完全一致
  descentInner.position.y = -MODEL_MIN_Y
  ascentInner.position.y = -MODEL_DECK_Y
  // 多 primitive 节点的变换挂在父级 Group 上，重新挂载前先把世界变换固化到网格自身
  const bakeTransform = (mesh: THREE.Mesh): void => {
    mesh.updateWorldMatrix(true, false)
    const world = mesh.matrixWorld.clone()
    mesh.removeFromParent()
    mesh.position.setFromMatrixPosition(world)
    mesh.quaternion.setFromRotationMatrix(world)
    mesh.scale.setFromMatrixScale(world)
    mesh.updateMatrix()
  }
  for (const mesh of descentMeshes) {
    bakeTransform(mesh)
    descentInner.add(mesh)
  }
  for (const mesh of ascentMeshes) {
    bakeTransform(mesh)
    ascentInner.add(mesh)
  }
  descent.add(descentInner)
  ascent.add(ascentInner)

  const scale = targetHeight / MODEL_HEIGHT
  descent.scale.setScalar(scale)
  ascent.scale.setScalar(scale)
  softMaterials(descent)
  softMaterials(ascent)

  return { descent, ascent, ascentBaseY: (MODEL_DECK_Y - MODEL_MIN_Y) * scale }
}
