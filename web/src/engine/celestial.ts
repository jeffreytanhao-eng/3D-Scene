import * as THREE from 'three'
import earthMap from '@/assets/textures/earth_daymap8k.webp'
import marsMap from '@/assets/textures/mars8k.webp'
import moonMap from '@/assets/textures/moon4k.webp'
import earthBump from '@/assets/textures/earthbump1k.jpg'
import marsBump from '@/assets/textures/marsbump1k.jpg'
import moonBump from '@/assets/textures/moonbump1k.jpg'
import earthClouds from '@/assets/textures/earthcloudmap.jpg'
import earthCloudsAlpha from '@/assets/textures/earthcloudmaptrans.jpg'

export type CelestialId = 'earth' | 'moon' | 'mars'

const surfaceMaps: Record<CelestialId, string> = {
  earth: earthMap,
  mars: marsMap,
  moon: moonMap
}
const bumpMaps: Partial<Record<CelestialId, string>> = {
  earth: earthBump,
  mars: marsBump,
  moon: moonBump
}

function colorTexture(url: string): THREE.Texture {
  const texture = new THREE.TextureLoader().load(url)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

function dataTexture(url: string): THREE.Texture {
  return new THREE.TextureLoader().load(url)
}

/** 火星地表起伏的确定性噪声，供顶点位移与落点贴合共用 */
export function terrainNoise(direction: THREE.Vector3): number {
  return (
    Math.sin(direction.x * 37.1 + direction.y * 17.3) * 0.5 +
    Math.sin(direction.y * 61.7 + direction.z * 23.9) * 0.3 +
    Math.sin(direction.z * 91.3 - direction.x * 43.1) * 0.2
  )
}

/**
 * 火星近景需要真实的起伏感：在球面顶点上叠加确定性的低频噪声，
 * 顶点法线随之重算，让地表在掠射光下呈现高低变化。
 * 可选 flat：在指定方向附近压平地形，供着陆平台贴合地面使用。
 */
function displaceTerrain(
  geometry: THREE.SphereGeometry,
  amplitude: number,
  flat?: { direction: THREE.Vector3; radius: number }
): void {
  const position = geometry.attributes.position
  const vertex = new THREE.Vector3()
  for (let index = 0; index < position.count; index += 1) {
    vertex.fromBufferAttribute(position, index)
    const direction = vertex.clone().normalize()
    let weight = 1
    if (flat) {
      const angle = Math.acos(THREE.MathUtils.clamp(direction.dot(flat.direction), -1, 1))
      weight = THREE.MathUtils.smoothstep(angle, flat.radius * 0.55, flat.radius)
    }
    vertex.addScaledVector(direction, terrainNoise(direction) * amplitude * weight)
    position.setXYZ(index, vertex.x, vertex.y, vertex.z)
  }
  position.needsUpdate = true
  geometry.computeVertexNormals()
}

/** 使用本地高分辨率表面贴图创建天体。 */
export function createCelestialMesh(
  id: CelestialId,
  radius: number,
  detail = 64,
  flat?: { direction: THREE.Vector3; radius: number }
): THREE.Mesh {
  const bump = bumpMaps[id]
  const material = new THREE.MeshStandardMaterial({
    map: colorTexture(surfaceMaps[id]),
    bumpMap: bump ? dataTexture(bump) : undefined,
    bumpScale: radius * (id === 'moon' ? 0.035 : id === 'mars' ? 0.05 : 0.018),
    roughness: id === 'earth' ? 0.72 : 0.94,
    metalness: 0,
    emissive: 0x000000,
    emissiveIntensity: 0
  })
  const geometry = new THREE.SphereGeometry(radius, detail, Math.max(24, detail / 2))
  if (id === 'mars') displaceTerrain(geometry, radius * 0.006, flat)
  return new THREE.Mesh(geometry, material)
}

export function createEarthClouds(radius: number): THREE.Mesh {
  const clouds = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 1.012, 64, 40),
    new THREE.MeshStandardMaterial({
      map: colorTexture(earthClouds),
      alphaMap: dataTexture(earthCloudsAlpha),
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      roughness: 1
    })
  )
  clouds.renderOrder = 2
  return clouds
}

/** 默认 PointsMaterial 是方形点；使用径向透明贴图消除星点的方块感。 */
export function createRoundPointTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 32
  canvas.height = 32
  const context = canvas.getContext('2d')
  if (context) {
    const gradient = context.createRadialGradient(16, 16, 0, 16, 16, 16)
    gradient.addColorStop(0, 'rgba(255,255,255,1)')
    gradient.addColorStop(0.42, 'rgba(255,255,255,.96)')
    gradient.addColorStop(0.72, 'rgba(255,255,255,.36)')
    gradient.addColorStop(1, 'rgba(255,255,255,0)')
    context.fillStyle = gradient
    context.fillRect(0, 0, 32, 32)
  }
  return new THREE.CanvasTexture(canvas)
}
