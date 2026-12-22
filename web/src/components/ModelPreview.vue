<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as THREE from 'three'

/**
 * 卡片内的轻量 3D 模型预览：独立小画布，支持拖拽旋转与滚轮缩放。
 * 每次调用 builder 都创建独立实例，卸载时释放自身几何与材质。
 */
const props = defineProps<{
  builder?: () => THREE.Object3D | Promise<THREE.Object3D>
  motion?: 'rotate' | 'zoom' | 'scan'
  scale?: number
  interactive?: boolean
}>()

const host = ref<HTMLElement | null>(null)
let renderer: THREE.WebGLRenderer | null = null
let scene: THREE.Scene | null = null
let camera: THREE.PerspectiveCamera | null = null
let model: THREE.Object3D | null = null
let frame = 0
let last = 0
let lastDraw = 0
let dragging = false
let lastX = 0
let lastY = 0
const rotation = { x: 0, y: 0 }
let baseDistance = 1
let zoom = 1
const viewDir = new THREE.Vector3().set(0.34, 0.1, 1).normalize()
let zoomMode = false
let zoomTime = 0
let zoomLast = 0
let zoomFactor = 1
const ZOOM_HALF_PERIOD = 8
let token = 0
let observer: ResizeObserver | null = null

function smoothStep(value: number): number {
  const t = Math.max(0, Math.min(1, value))
  return t * t * (3 - 2 * t)
}

function applyZoom(): void {
  if (!camera) return
  const effective = zoom * (zoomMode ? zoomFactor : 1)
  camera.position.copy(viewDir).multiplyScalar(baseDistance * effective)
  camera.lookAt(0, 0, 0)
}

function onWheel(event: WheelEvent): void {
  if (!model || props.interactive === false) return
  zoom = Math.max(0.45, Math.min(2.6, zoom * Math.exp(event.deltaY * 0.0012)))
  applyZoom()
}

function onPointerDown(event: PointerEvent): void {
  if (!model || props.interactive === false) return
  dragging = true
  lastX = event.clientX
  lastY = event.clientY
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
}

function onPointerMove(event: PointerEvent): void {
  if (!dragging || !model) return
  rotation.y += (event.clientX - lastX) * 0.01
  rotation.x = Math.max(-0.9, Math.min(0.9, rotation.x + (event.clientY - lastY) * 0.008))
  lastX = event.clientX
  lastY = event.clientY
  model.rotation.set(rotation.x, rotation.y, 0)
}

function onPointerUp(event: PointerEvent): void {
  if (!dragging) return
  dragging = false
  const target = event.currentTarget as HTMLElement
  if (target.hasPointerCapture(event.pointerId)) target.releasePointerCapture(event.pointerId)
}

function disposeObject(object: THREE.Object3D): void {
  object.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return
    child.geometry.dispose()
    const materials = Array.isArray(child.material) ? child.material : [child.material]
    for (const material of materials) {
      for (const value of Object.values(material)) {
        if (value instanceof THREE.Texture) value.dispose()
      }
      material.dispose()
    }
  })
}

async function buildModel(): Promise<void> {
  if (!scene || !camera) return
  const current = ++token
  if (model) {
    scene.remove(model)
    disposeObject(model)
    model = null
  }
  const builder = props.builder
  if (!builder) return
  let built: THREE.Object3D | null = null
  try {
    built = await builder()
  } catch (error) {
    console.warn('[card] 模型加载失败', error)
    return
  }
  if (current !== token || !scene || !built) {
    if (built) disposeObject(built)
    return
  }
  const group = new THREE.Group()
  group.add(built)
  group.updateWorldMatrix(true, true)
  const box = new THREE.Box3().setFromObject(group)
  const size = box.getSize(new THREE.Vector3())
  const center = box.getCenter(new THREE.Vector3())
  group.position.sub(center)
  scene.add(group)
  model = group
  rotation.x = 0
  rotation.y = 0
  group.rotation.set(0, 0, 0)
  zoomMode = props.motion === 'zoom' || props.motion === 'scan'
  zoom = 1
  zoomTime = 0
  zoomLast = 0
  zoomFactor = 1
  const halfHeight = Math.max(size.y, size.x) * 0.5
  baseDistance = (halfHeight / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) * 1.18 / Math.max(0.1, props.scale ?? 1)
  viewDir.set(0.34, (size.y * 0.1) / Math.max(baseDistance, 0.01), 1).normalize()
  camera.near = Math.max(0.001, baseDistance * 0.02)
  camera.far = baseDistance * 8
  camera.updateProjectionMatrix()
  applyZoom()
}

function loop(now: number): void {
  frame = requestAnimationFrame(loop)
  const delta = last ? Math.min((now - last) / 1000, 0.05) : 0.016
  last = now
  const seconds = now / 1000
  if (model) {
    if (zoomMode && !dragging) {
      if (zoomLast) zoomTime += Math.min(seconds - zoomLast, 0.1)
      zoomLast = seconds
      const phase = (zoomTime % (ZOOM_HALF_PERIOD * 2)) / ZOOM_HALF_PERIOD
      const k = phase <= 1 ? smoothStep(phase) : smoothStep(2 - phase)
      zoomFactor = 1 - 0.28 * k
      rotation.y += delta * 0.42
      model.rotation.set(rotation.x, rotation.y, 0)
      applyZoom()
    } else if (!dragging) {
      rotation.y += delta * 0.42
      model.rotation.set(rotation.x, rotation.y, 0)
    }
  }
  if (renderer && scene && camera && (dragging || now - lastDraw >= 30)) {
    lastDraw = now
    renderer.render(scene, camera)
  }
}

function resize(): void {
  const element = host.value
  if (!element || !renderer || !camera) return
  const width = element.clientWidth || 240
  const height = element.clientHeight || 140
  renderer.setSize(width, height, false)
  camera.aspect = width / height
  camera.updateProjectionMatrix()
}

onMounted(() => {
  const element = host.value
  if (!element) return
  const width = element.clientWidth || 240
  const height = element.clientHeight || 140
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setSize(width, height, false)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.98
  element.appendChild(renderer.domElement)

  scene = new THREE.Scene()
  camera = new THREE.PerspectiveCamera(36, width / height, 0.001, 400)
  scene.add(new THREE.HemisphereLight(0xdbe9ff, 0x3d4a5c, 1.55))
  const key = new THREE.DirectionalLight(0xfff0dc, 2.1)
  key.position.set(2.4, 3.2, 4)
  scene.add(key)
  const fill = new THREE.DirectionalLight(0x9cc0f0, 1.9)
  fill.position.set(-3, 1.4, -2.5)
  scene.add(fill)
  const rim = new THREE.DirectionalLight(0xffc88a, 1.15)
  rim.position.set(-2, 2, -3.5)
  scene.add(rim)
  const under = new THREE.DirectionalLight(0x6f8fb8, 0.8)
  under.position.set(1, -2.5, 1.5)
  scene.add(under)

  void buildModel()
  frame = requestAnimationFrame(loop)
  observer = new ResizeObserver(resize)
  observer.observe(element)
})

watch(
  () => props.builder,
  (builder, old) => {
    if (builder !== old) void buildModel()
  }
)

onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  observer?.disconnect()
  if (model) disposeObject(model)
  model = null
  renderer?.dispose()
  renderer?.domElement.remove()
  renderer = null
  scene = null
  camera = null
})
</script>

<template>
  <div
    ref="host"
    class="model-preview"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @pointercancel="onPointerUp"
    @wheel.prevent="onWheel"
  />
</template>

<style scoped>
.model-preview {
  width: 100%;
  height: 100%;
  cursor: grab;
  touch-action: none;
}
.model-preview:active { cursor: grabbing; }
</style>
