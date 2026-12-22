import * as THREE from 'three'

export interface PauseLookSphere {
  center: THREE.Vector3
  /** 已包含安全余量的禁入半径 */
  radius: number
}

/** 暂停期间自由观察的镜头约束：旋转与缩放都不能穿入天体、地面或主体模型 */
export interface PauseLookLimits {
  spheres: PauseLookSphere[]
  minDistance: number
  maxDistance: number
  /** 相机世界高度下限（如停机坪、发射场地面） */
  minY?: number
}

/**
 * 统计对象下所有可见网格的包围球（世界坐标），用于暂停自由观察时的防穿模。
 * 被任一级父节点隐藏的网格不参与统计；暂停时场景静止，按需调用一次即可。
 */
export function visibleBoundingSphere(root: THREE.Object3D, padding = 1.08): PauseLookSphere | null {
  root.updateWorldMatrix(true, true)
  const box = new THREE.Box3()
  const temp = new THREE.Box3()
  root.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return
    let node: THREE.Object3D | null = obj
    while (node) {
      if (!node.visible) return
      if (node === root) break
      node = node.parent
    }
    const geometry = (obj as THREE.Mesh).geometry as THREE.BufferGeometry | undefined
    if (!geometry) return
    if (!geometry.boundingBox) geometry.computeBoundingBox()
    if (!geometry.boundingBox) return
    temp.copy(geometry.boundingBox).applyMatrix4(obj.matrixWorld)
    box.union(temp)
  })
  if (box.isEmpty()) return null
  const sphere = box.getBoundingSphere(new THREE.Sphere())
  if (!Number.isFinite(sphere.radius) || sphere.radius <= 0) return null
  return { center: sphere.center.clone(), radius: sphere.radius * padding }
}
