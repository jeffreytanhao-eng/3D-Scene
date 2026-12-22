import * as THREE from 'three'
import type { ScenePack } from '../types'
import { MOMENTS_STEPS } from './timeline'
import { MOMENTS_CARD } from './card'
import { loadModel, prepareRoadster, buildStarmind } from './models'

/** 卡片/展厅用猎鹰 9 号：只保留一级助推器子树，并烘焙原层级变换 */
export async function loadFalconFirstStage(): Promise<THREE.Object3D> {
  const gltf = await loadModel('falcon9-spacex.glb')
  gltf.updateMatrixWorld(true)
  let stage: THREE.Object3D | null = null
  gltf.traverse((obj) => {
    if (stage || !obj.name) return
    if (obj.name.replace(/_/g, ' ').startsWith('First Stage')) stage = obj
  })
  const target = stage ?? gltf
  const clone = target.clone(true)
  clone.matrix.copy(target.matrixWorld)
  clone.matrix.decompose(clone.position, clone.quaternion, clone.scale)
  return clone
}

/** 卡片/展厅用 Starman 与 Roadster：与场景保持相同的车身归一化与驾驶员坐姿 */
export async function loadStarmanCard(): Promise<THREE.Object3D> {
  const [car, driver] = await Promise.all([
    loadModel('tesla-roadster-2008.glb'),
    loadModel('starman-driver.glb')
  ])
  prepareRoadster(car)
  car.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(car)
  const size = box.getSize(new THREE.Vector3())
  const center = box.getCenter(new THREE.Vector3())
  const s = 3.946 / size.z
  const group = new THREE.Group()
  const carFrame = new THREE.Group()
  carFrame.scale.setScalar(s)
  carFrame.position.set(-center.x * s, -box.min.y * s, -center.z * s)
  carFrame.add(car)
  group.add(carFrame)
  driver.scale.setScalar(0.01)
  driver.position.set(0.295, 0.32 - 84 * 0.01, -0.17 + 2 * 0.01)
  group.add(driver)
  return group
}

/**
 * SpaceX 时刻（SpaceX Moments）六幕场景包。
 * 作为第三个剧场场景出现在首页沉浸剧场入口；
 * 许可与模型署名统一记录在仓库根目录 THIRD_PARTY_NOTICES.md。
 */
const pack: ScenePack = {
  id: 'spacexMoments',
  version: '1.0.0',
  engine: 'space',
  accent: '#e24739',
  order: 60,
  title: { zh: 'SpaceX 时刻', en: 'SpaceX Moments' },
  tag: { zh: '六个关键时刻', en: 'Six defining moments' },
  enabled: true,
  audio: { track: 'moments' },
  end: { keepAnimating: true, freeLook: true },
  camera: { freeLook: { minDistance: 0.5, maxDistance: 1600 } },
  steps: MOMENTS_STEPS,
  runtime: (scene) =>
    import('./scene').then(({ SpaceXMomentsScene }) => {
      const runtime = new SpaceXMomentsScene(scene)
      return runtime
    }),
  card: MOMENTS_CARD,
  models: {
    falcon9: loadFalconFirstStage,
    falconHeavy: () => loadModel('falcon-heavy-v4.glb'),
    starman: loadStarmanCard,
    starlink: () => loadModel('starlink-sat.glb'),
    starmind: () => buildStarmind()
  }
}

export default pack
