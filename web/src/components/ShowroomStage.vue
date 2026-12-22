<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { t } from '@/i18n'
import type { ShowroomExhibit, ShowroomModelStats } from '@/data/showroom'

/**
 * 展厅主舞台：独立 WebGL 渲染器 + 摄影棚环境光 + 圆形展台 + OrbitControls。
 * 拖动旋转、滚轮/双指缩放、自动旋转；切换展品时释放上一件模型的几何、材质与贴图。
 */
const props = defineProps<{
  exhibit: ShowroomExhibit | null
  accent?: string
  autoRotate?: boolean
  wireframe?: boolean
}>()

const emit = defineEmits<{
  stats: [value: ShowroomModelStats | null]
  loaded: []
}>()

const host = ref<HTMLElement | null>(null)
const loading = ref(true)
const loadError = ref('')

const INITIAL_AZIMUTH = 0.68
const INITIAL_POLAR = 1.2
const VIEW_DIR = new THREE.Vector3().setFromSphericalCoords(1, INITIAL_POLAR, INITIAL_AZIMUTH)

let renderer: THREE.WebGLRenderer | null = null
let scene: THREE.Scene | null = null
let camera: THREE.PerspectiveCamera | null = null
let controls: OrbitControls | null = null
let pmrem: THREE.PMREMGenerator | null = null
let envTarget: THREE.WebGLRenderTarget | null = null
let envTexture: THREE.Texture | null = null
let contents: THREE.Group | null = null
let turntable: THREE.Group | null = null
let observer: ResizeObserver | null = null
let frame = 0
let token = 0
let disposed = false
let dragging = false
let hasModel = false
let modelSize = new THREE.Vector3(1, 1, 1)
let centerY = 0.5
let fitDistance = 10

function disposeMaterial(material: THREE.Material, textures: Set<THREE.Texture>): void {
  for (const value of Object.values(material)) {
    if (value instanceof THREE.Texture) textures.add(value)
  }
  material.dispose()
}

function disposeTree(root: THREE.Object3D): void {
  const textures = new Set<THREE.Texture>()
  root.traverse((child) => {
    if (!(child instanceof THREE.Mesh) && !(child instanceof THREE.LineSegments) && !(child instanceof THREE.Points)) return
    child.geometry?.dispose()
    const materials = Array.isArray(child.material) ? child.material : [child.material]
    for (const material of materials) {
      if (material) disposeMaterial(material, textures)
    }
  })
  for (const texture of textures) texture.dispose()
}

function clearContents(): void {
  if (contents && scene) scene.remove(contents)
  if (contents) disposeTree(contents)
  contents = null
  hasModel = false
}

function clearTurntable(): void {
  if (turntable && scene) {
    scene.remove(turntable)
    disposeTree(turntable)
  }
  turntable = null
}

function makeSoftShadowTexture(): THREE.CanvasTexture {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  const gradient = ctx.createRadialGradient(size / 2, size / 2, size * 0.04, size / 2, size / 2, size * 0.5)
  gradient.addColorStop(0, 'rgba(0, 0, 0, 0.62)')
  gradient.addColorStop(0.55, 'rgba(0, 0, 0, 0.28)')
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, size, size)
  return new THREE.CanvasTexture(canvas)
}

function buildTurntable(size: THREE.Vector3, accent: string): void {
  clearTurntable()
  if (!scene) return
  const maxHorizontal = Math.max(size.x, size.z, 0.01)
  const maxDim = Math.max(maxHorizontal, size.y, 0.01)
  const radius = Math.max(maxHorizontal * 0.72, maxDim * 0.26, 0.25) * 1.08
  const color = new THREE.Color(accent || '#6db6ff')
  const group = new THREE.Group()

  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 96),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide })
  )
  disc.rotation.x = -Math.PI / 2
  disc.position.y = 0.002
  group.add(disc)

  const outerRing = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.985, radius, 128),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide })
  )
  outerRing.rotation.x = -Math.PI / 2
  outerRing.position.y = 0.006
  group.add(outerRing)

  const midRing = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.62, radius * 0.628, 128),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.11, depthWrite: false, side: THREE.DoubleSide })
  )
  midRing.rotation.x = -Math.PI / 2
  midRing.position.y = 0.006
  group.add(midRing)

  const innerRing = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.3, radius * 0.304, 96),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide })
  )
  innerRing.rotation.x = -Math.PI / 2
  innerRing.position.y = 0.006
  group.add(innerRing)

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 1.38, radius * 1.38),
    new THREE.MeshBasicMaterial({ map: makeSoftShadowTexture(), transparent: true, opacity: 0.6, depthWrite: false })
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = 0.004
  group.add(shadow)

  turntable = group
  scene.add(group)
}

/** 二分求最小相机距离：把归一化后的包围盒 8 个角点投影到 NDC，最大分量不超过 0.84（为顶部工具栏与底部 HUD 留白） */
function computeFitDistance(dir: THREE.Vector3): number {
  if (!camera) return 10
  const center = new THREE.Vector3(0, centerY, 0)
  const corners: THREE.Vector3[] = []
  for (const sx of [-1, 1]) {
    for (const sy of [0, 1]) {
      for (const sz of [-1, 1]) {
        corners.push(new THREE.Vector3((sx * modelSize.x) / 2, sy * modelSize.y, (sz * modelSize.z) / 2))
      }
    }
  }
  let lo = Math.max(0.02, modelSize.length() * 0.08)
  let hi = Math.max(1, modelSize.length() * 7)
  const probe = new THREE.Vector3()
  for (let i = 0; i < 26; i += 1) {
    const mid = (lo + hi) / 2
    camera.position.copy(center).addScaledVector(dir, mid)
    camera.lookAt(center)
    camera.updateMatrixWorld(true)
    let maxNdc = 0
    for (const corner of corners) {
      probe.copy(corner).project(camera)
      maxNdc = Math.max(maxNdc, Math.abs(probe.x), Math.abs(probe.y))
    }
    if (maxNdc <= 0.84) hi = mid
    else lo = mid
  }
  return hi
}

function clampDistance(fit: number): { min: number; max: number } {
  return { min: fit * 0.35, max: fit * 3.2 }
}

/** reset=true 回到初始视角；false 用于容器尺寸变化时保持当前观察方向与相对缩放 */
function applyView(reset: boolean): void {
  if (!camera || !controls || !hasModel) return
  const center = new THREE.Vector3(0, centerY, 0)
  let dir: THREE.Vector3
  if (reset || !controls.target.distanceToSquared(center) || camera.position.distanceTo(controls.target) < 1e-6) {
    dir = VIEW_DIR.clone()
  } else {
    dir = camera.position.clone().sub(controls.target).normalize()
  }
  const fit = computeFitDistance(dir)
  const { min, max } = clampDistance(fit)
  if (reset) {
    controls.target.copy(center)
    camera.position.copy(center).addScaledVector(dir, fit)
    camera.lookAt(center)
  } else {
    const offset = camera.position.clone().sub(controls.target)
    const ratio = fitDistance > 0 ? fit / fitDistance : 1
    const distance = Math.max(min, Math.min(max, offset.length() * ratio))
    controls.target.copy(center)
    camera.position.copy(center).addScaledVector(offset.normalize(), distance)
    camera.lookAt(center)
  }
  controls.minDistance = min
  controls.maxDistance = max
  controls.update()
  fitDistance = fit
}

function resetView(): void {
  applyView(true)
}

function applyWireframe(): void {
  if (!contents) return
  const on = !!props.wireframe
  contents.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return
    const materials = Array.isArray(child.material) ? child.material : [child.material]
    for (const material of materials) {
      if (material && 'wireframe' in material) {
        ;(material as THREE.MeshStandardMaterial).wireframe = on
      }
    }
  })
}

function collectStats(root: THREE.Object3D): ShowroomModelStats {
  let triangles = 0
  let meshes = 0
  const materials = new Set<THREE.Material>()
  const textures = new Set<THREE.Texture>()
  root.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return
    meshes += 1
    const geometry = child.geometry
    if (geometry) {
      const count = geometry.index ? geometry.index.count : geometry.attributes.position?.count ?? 0
      triangles += Math.floor(count / 3)
    }
    const list = Array.isArray(child.material) ? child.material : [child.material]
    for (const material of list) {
      if (!material) continue
      materials.add(material)
      for (const value of Object.values(material)) {
        if (value instanceof THREE.Texture) textures.add(value)
      }
    }
  })
  return { triangles, meshes, materials: materials.size, textures: textures.size }
}

async function loadExhibit(): Promise<void> {
  const current = ++token
  loadError.value = ''
  emit('stats', null)
  clearContents()
  clearTurntable()
  const exhibit = props.exhibit
  if (!exhibit || !scene) {
    loading.value = false
    return
  }
  loading.value = true
  let built: THREE.Object3D | null = null
  try {
    built = await exhibit.load()
  } catch (cause) {
    if (current !== token || disposed) return
    console.warn('[showroom] 模型加载失败', cause)
    loading.value = false
    loadError.value = cause instanceof Error ? cause.message : String(cause)
    return
  }
  if (current !== token || disposed || !scene) {
    if (built) disposeTree(built)
    return
  }
  try {
    const holder = new THREE.Group()
    holder.add(built)
    holder.updateMatrixWorld(true)
    const box = new THREE.Box3().setFromObject(holder)
    const size = box.getSize(new THREE.Vector3())
    if (!Number.isFinite(size.x + size.y + size.z) || size.length() < 1e-6) {
      throw new Error('empty model bounds')
    }
    const center = box.getCenter(new THREE.Vector3())
    contents = new THREE.Group()
    contents.add(holder)
    // 水平居中、底面落在展台 y=0
    contents.position.set(-center.x, -box.min.y, -center.z)
    scene.add(contents)
    modelSize = size.clone()
    centerY = size.y / 2
    hasModel = true
    const stats = collectStats(built)
    buildTurntable(size, props.accent ?? '#6db6ff')
    applyWireframe()
    loading.value = false
    applyView(true)
    emit('stats', stats)
    emit('loaded')
  } catch (cause) {
    if (current !== token || disposed) return
    console.warn('[showroom] 模型处理失败', cause)
    if (built) disposeTree(built)
    clearContents()
    loading.value = false
    loadError.value = cause instanceof Error ? cause.message : String(cause)
  }
}

function onResize(): void {
  const element = host.value
  if (!element || !renderer || !camera) return
  const width = Math.max(1, element.clientWidth)
  const height = Math.max(1, element.clientHeight)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.setSize(width, height, false)
  camera.aspect = width / height
  camera.updateProjectionMatrix()
  if (hasModel) applyView(false)
}

function renderLoop(): void {
  frame = requestAnimationFrame(renderLoop)
  controls?.update()
  if (renderer && scene && camera) renderer.render(scene, camera)
}

function setupScene(): void {
  if (!scene || !renderer) return
  scene.add(new THREE.HemisphereLight(0xe8f1ff, 0x1a2233, 0.5))
  const key = new THREE.DirectionalLight(0xfff2e0, 1.8)
  key.position.set(4, 6, 5)
  scene.add(key)
  const fill = new THREE.DirectionalLight(0x9fc6ff, 0.75)
  fill.position.set(-5, 2, 3)
  scene.add(fill)
  const rim = new THREE.DirectionalLight(0xffd0a0, 1.25)
  rim.position.set(-3, 4, -6)
  scene.add(rim)

  // 摄影棚环境贴图：让金属/玻璃材质有柔和反射
  pmrem = new THREE.PMREMGenerator(renderer)
  const room = new RoomEnvironment()
  envTarget = pmrem.fromScene(room, 0.04)
  envTexture = envTarget.texture
  scene.environment = envTexture
  if ('environmentIntensity' in scene) scene.environmentIntensity = 0.58
  disposeTree(room)
}

onMounted(() => {
  const element = host.value
  if (!element) return
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
  } catch (cause) {
    loading.value = false
    loadError.value = cause instanceof Error ? cause.message : String(cause)
    return
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.setSize(Math.max(1, element.clientWidth), Math.max(1, element.clientHeight), false)
  renderer.setClearColor(0x000000, 0)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.02
  element.appendChild(renderer.domElement)

  scene = new THREE.Scene()
  camera = new THREE.PerspectiveCamera(38, Math.max(1, element.clientWidth) / Math.max(1, element.clientHeight), 0.01, 20000)
  setupScene()

  controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.dampingFactor = 0.08
  controls.enablePan = false
  controls.rotateSpeed = 0.8
  controls.zoomSpeed = 0.8
  controls.autoRotateSpeed = 1.45
  controls.autoRotate = !!props.autoRotate
  controls.addEventListener('start', () => {
    dragging = true
    if (controls) controls.autoRotate = false
  })
  controls.addEventListener('end', () => {
    dragging = false
    if (controls) controls.autoRotate = !!props.autoRotate
  })

  observer = new ResizeObserver(() => onResize())
  observer.observe(element)
  frame = requestAnimationFrame(renderLoop)
  void loadExhibit()
})

watch(
  () => props.exhibit,
  (next, prev) => {
    if (next !== prev) void loadExhibit()
  }
)

watch(
  () => props.autoRotate,
  (value) => {
    if (controls) controls.autoRotate = !!value && !dragging
  }
)

watch(
  () => props.wireframe,
  () => applyWireframe()
)

onBeforeUnmount(() => {
  disposed = true
  token += 1
  cancelAnimationFrame(frame)
  observer?.disconnect()
  observer = null
  controls?.dispose()
  controls = null
  clearContents()
  clearTurntable()
  if (scene) {
    disposeTree(scene)
    scene.environment = null
  }
  envTexture = null
  envTarget?.dispose()
  envTarget = null
  pmrem?.dispose()
  pmrem = null
  scene = null
  camera = null
  if (renderer) {
    renderer.dispose()
    renderer.domElement.remove()
  }
  renderer = null
})

defineExpose({ resetView })
</script>

<template>
  <div class="showroom-stage">
    <div ref="host" class="stage-host" />
    <div v-if="loading" class="stage-overlay">
      <span class="stage-spinner" aria-hidden="true" />
      <span>{{ t('hall.loading') }}</span>
    </div>
    <div v-else-if="loadError" class="stage-overlay is-error">
      <strong>{{ t('hall.loadError') }}</strong>
      <small>{{ loadError }}</small>
      <button type="button" @click="loadExhibit">{{ t('hall.retry') }}</button>
    </div>
  </div>
</template>

<style scoped>
.showroom-stage {
  position: absolute;
  inset: 0;
}
.stage-host {
  position: absolute;
  inset: 0;
}
.stage-host :deep(canvas) {
  display: block;
  width: 100%;
  height: 100%;
  cursor: grab;
  touch-action: none;
}
.stage-host :deep(canvas):active {
  cursor: grabbing;
}
.stage-overlay {
  position: absolute;
  inset: 0;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 20px;
  background: rgba(5, 8, 15, 0.35);
  color: #dbe6f5;
  font-size: 13px;
  text-align: center;
  pointer-events: none;
}
.stage-overlay.is-error {
  pointer-events: auto;
  background: rgba(5, 8, 15, 0.78);
}
.stage-overlay.is-error strong {
  font-size: 15px;
  color: #ffb4ac;
}
.stage-overlay.is-error small {
  max-width: 340px;
  color: #9fb0c8;
  font-size: 11px;
  line-height: 1.5;
  word-break: break-word;
}
.stage-overlay.is-error button {
  margin-top: 4px;
  padding: 7px 16px;
  border: 1px solid rgba(126, 186, 255, 0.4);
  border-radius: 999px;
  background: rgba(77, 163, 255, 0.16);
  color: #dcebff;
  font-size: 12px;
}
.stage-spinner {
  width: 26px;
  height: 26px;
  border: 2px solid rgba(160, 190, 230, 0.22);
  border-top-color: var(--accent, #6db6ff);
  border-radius: 50%;
  animation: stage-spin 0.9s linear infinite;
}
@keyframes stage-spin {
  to { transform: rotate(360deg); }
}
</style>
