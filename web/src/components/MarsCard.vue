<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as THREE from 'three'
import { t } from '@/i18n'
import { buildTianwenOrbiter } from '@/engine/tianwenModels'
import { loadLongMarch5ShowcaseModel, loadZhurongModel } from '@/engine/marsModelLoader'
import launchPhoto from '@/assets/mars/launch.jpg'
import orbiterPhoto from '@/assets/mars/orbiter.jpg'
import roverPhoto from '@/assets/mars/rover.jpg'
import CardArrows from '@/components/CardArrows.vue'
import { useCardPager } from '@/components/useCardPager'

const props = defineProps<{ stepId: string; acts?: string[]; browsable?: boolean }>()

/** 暂停或播放结束后可左右翻阅卡片，其余时间跟随当前幕 */
const { activeStepId, canPrev, canNext, prev, next } = useCardPager(
  () => props.stepId,
  () => props.acts,
  () => props.browsable === true
)
/** 手机端默认收起卡片，避免详情卡遮挡主场景；桌面端样式忽略该状态 */
const isMobile = (): boolean => window.matchMedia('(max-width: 700px)').matches
const collapsed = ref(isMobile())

watch(activeStepId, () => {
  if (isMobile()) collapsed.value = true
})

type ModelKind = 'cz5' | 'orbiter' | 'rover'

const modelKind = computed<ModelKind>(() => {
  if (activeStepId.value === 'orbit') return 'orbiter'
  if (activeStepId.value === 'rover') return 'rover'
  return 'cz5'
})

const host = ref<HTMLElement | null>(null)
let renderer: THREE.WebGLRenderer | null = null
let scene: THREE.Scene | null = null
let camera: THREE.PerspectiveCamera | null = null
let model: THREE.Group | null = null
let frame = 0
let last = 0
let dragging = false
let lastX = 0
let lastY = 0
const rotation = { x: 0, y: 0 }
/** 取景基准：滚轮只改相机与模型的距离，视角方向不变 */
let baseDistance = 1
let zoom = 1
const viewDir = new THREE.Vector3(0, 0, 1)
/** 第一幕火箭采用纵向扫描镜头：从头部缓慢下移到尾部，再缓慢上移回头部 */
let scanMode = false
let scanTime = 0
let scanLast = 0
let viewWidth = 0
let viewHeight = 0
let scanHalfHeight = 1
let scanRadius = 1
const SCAN_HALF_PERIOD = 13
const scanDir = new THREE.Vector3(0.12, 0, 1).normalize()

function smoothStep(value: number): number {
  const t = Math.max(0, Math.min(1, value))
  return t * t * (3 - 2 * t)
}

function applyScanCamera(): void {
  if (!camera) return
  const aspect = camera.aspect || 1
  const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
  const distance = (scanRadius / (0.68 * tanHalf * aspect)) * zoom
  const visibleHalf = distance * tanHalf
  const top = scanHalfHeight - visibleHalf * 0.92
  const bottom = -scanHalfHeight + visibleHalf * 0.92
  let camY = 0
  if (top > bottom) {
    const phase = (scanTime % (SCAN_HALF_PERIOD * 2)) / SCAN_HALF_PERIOD
    const k = phase <= 1 ? smoothStep(phase) : smoothStep(2 - phase)
    camY = top + (bottom - top) * k
  }
  camera.position.set(scanDir.x * distance, camY, scanDir.z * distance)
  camera.lookAt(0, camY, 0)
}

function applyZoom(): void {
  if (!camera) return
  if (scanMode) {
    applyScanCamera()
    return
  }
  camera.position.copy(viewDir).multiplyScalar(baseDistance * zoom)
  camera.lookAt(0, 0, 0)
}

/** 滚轮缩放：靠近看细节，限制在 0.35×–3× 基准距离 */
function onWheel(event: WheelEvent): void {
  if (!model) return
  zoom = Math.max(0.35, Math.min(3, zoom * Math.exp(event.deltaY * 0.0012)))
  applyZoom()
}

/** 拖动旋转卡片里的 3D 模型：横向绕轴自转，纵向上下翻转 */
function onPointerDown(event: PointerEvent): void {
  dragging = true
  lastX = event.clientX
  lastY = event.clientY
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
}

function onPointerMove(event: PointerEvent): void {
  if (!dragging) return
  const deltaX = event.clientX - lastX
  const deltaY = event.clientY - lastY
  lastX = event.clientX
  lastY = event.clientY
  rotation.y += deltaX * 0.01
  rotation.x = Math.max(-1.1, Math.min(1.1, rotation.x + deltaY * 0.008))
  if (model) {
    model.rotation.y = rotation.y
    model.rotation.x = rotation.x
  }
}

function onPointerUp(event: PointerEvent): void {
  if (!dragging) return
  dragging = false
  const target = event.currentTarget as HTMLElement
  if (target.hasPointerCapture(event.pointerId)) target.releasePointerCapture(event.pointerId)
}

/** 把模型挂进卡片场景：统一居中，并按包围盒重新取景；第一幕火箭用纵向扫描镜头 */
function applyModel(group: THREE.Group, kind: ModelKind): void {
  if (!scene) return
  if (model) {
    scene.remove(model)
    disposeObject(model)
  }

  scene.add(group)
  model = group
  rotation.x = 0
  rotation.y = 0
  group.rotation.set(0, 0, 0)

  group.updateWorldMatrix(true, true)
  const box = new THREE.Box3().setFromObject(group)
  const size = box.getSize(new THREE.Vector3())
  const center = box.getCenter(new THREE.Vector3())
  group.position.sub(center)

  scanMode = kind === 'cz5'
  if (camera) {
    if (scanMode) {
      scanHalfHeight = size.y * 0.5
      scanRadius = Math.max(size.x, size.z) * 0.5 || 0.01
      zoom = 1
      scanTime = 0
      scanLast = 0
      const aspect = camera.aspect || 1
      const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
      const distance = scanRadius / (0.68 * tanHalf * aspect)
      camera.near = Math.max(0.0001, distance * 0.02)
      camera.far = Math.max(distance * 30, scanHalfHeight * 4)
      camera.updateProjectionMatrix()
      applyScanCamera()
    } else {
      const halfHeight = Math.max(size.y, size.x) * 0.5
      baseDistance = (halfHeight / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) * 1.18
      viewDir.set(0.28, (size.y * 0.06) / baseDistance, 1).normalize()
      zoom = 1
      camera.near = Math.max(0.01, baseDistance * 0.02)
      camera.far = baseDistance * 8
      camera.updateProjectionMatrix()
      applyZoom()
    }
  }
}

let modelRequest = 0

/** 卡片内的 3D 模型：直接加载最终模型，加载期间保持空白，不再出现旧版占位模型 */
async function buildModel(kind: ModelKind): Promise<void> {
  if (!scene) return
  const request = ++modelRequest
  scanMode = false
  if (model) {
    scene.remove(model)
    disposeObject(model)
    model = null
  }

  let group: THREE.Group | null = null
  if (kind === 'cz5') {
    const loaded = await loadLongMarch5ShowcaseModel(1).catch((error: unknown) => {
      console.warn('[mars] 卡片长征五号模型加载失败', error)
      return null
    })
    if (!loaded) return
    loaded.updateWorldMatrix(true, true)
    const box = new THREE.Box3().setFromObject(loaded)
    const height = box.getSize(new THREE.Vector3()).y || 1
    loaded.scale.multiplyScalar(3 / height)
    group = loaded
  } else if (kind === 'orbiter') {
    group = buildTianwenOrbiter(1)
  } else {
    const loaded = await loadZhurongModel(1).catch((error: unknown) => {
      console.warn('[mars] 卡片祝融号模型加载失败', error)
      return null
    })
    if (!loaded) return
    group = loaded
  }

  // 加载期间可能已切幕，切走就丢弃
  if (request !== modelRequest || modelKind.value !== kind || !scene) {
    disposeObject(group)
    return
  }
  applyModel(group, kind)
}

function disposeObject(object: THREE.Object3D): void {
  object.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return
    child.geometry.dispose()
    const materials = Array.isArray(child.material) ? child.material : [child.material]
    for (const material of materials) material.dispose()
  })
}

/** 响应式布局切换时（例如移动端卡片变成横向）同步画布尺寸与相机宽高比 */
function syncSize(): void {
  const element = host.value
  if (!element || !renderer || !camera) return
  const width = element.clientWidth || 300
  const height = element.clientHeight || 132
  if (width === viewWidth && height === viewHeight) return
  viewWidth = width
  viewHeight = height
  renderer.setSize(width, height, false)
  camera.aspect = width / height
  camera.updateProjectionMatrix()
  if (model) applyZoom()
}

function loop(now: number): void {
  frame = requestAnimationFrame(loop)
  const delta = last ? Math.min((now - last) / 1000, 0.05) : 0.016
  last = now
  syncSize()
  if (model && !dragging) {
    if (scanMode) {
      // 扫描按真实时间推进，低帧率下也能保持稳定的下移/上移速度
      if (scanLast) scanTime += Math.min((now - scanLast) / 1000, 0.5)
      scanLast = now
      applyScanCamera()
    } else {
      rotation.y += delta * 0.45
      model.rotation.y = rotation.y
      model.rotation.x = rotation.x
    }
  } else {
    scanLast = 0
  }
  if (!collapsed.value && renderer && scene && camera) renderer.render(scene, camera)
}

function startLoop(): void {
  if (frame) return
  last = 0
  frame = requestAnimationFrame(loop)
}

function stopLoop(): void {
  if (!frame) return
  cancelAnimationFrame(frame)
  frame = 0
}

onMounted(() => {
  const element = host.value
  if (!element) return
  const width = element.clientWidth || 300
  const height = element.clientHeight || 132
  viewWidth = width
  viewHeight = height

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setSize(width, height, false)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  element.appendChild(renderer.domElement)

  scene = new THREE.Scene()
  camera = new THREE.PerspectiveCamera(38, width / height, 0.01, 400)
  scene.add(new THREE.AmbientLight(0x9fb4cc, 1.15))
  const key = new THREE.DirectionalLight(0xffffff, 2.4)
  key.position.set(2, 3, 4)
  scene.add(key)
  const fill = new THREE.DirectionalLight(0x7ea6d8, 1.1)
  fill.position.set(-3, -1.5, -2)
  scene.add(fill)

  void buildModel(modelKind.value)
  startLoop()
})

watch(modelKind, (kind) => {
  void buildModel(kind)
  startLoop()
})

onBeforeUnmount(() => {
  stopLoop()
  if (model) disposeObject(model)
  model = null
  renderer?.dispose()
  renderer?.domElement.parentElement?.removeChild(renderer.domElement)
  renderer = null
  scene = null
  camera = null
})
</script>

<template>
  <aside class="mars-card oe-panel" :class="{ collapsed }" aria-live="polite">
    <button type="button" class="card-toggle" :aria-expanded="!collapsed" @click="collapsed = !collapsed">
      <span>{{ collapsed ? t('theater.cardExpand') : t('theater.cardCollapse') }}</span>
      <i aria-hidden="true" />
    </button>
    <div class="mars-scroll">
      <div
        ref="host"
        class="mars-model"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerUp"
        @wheel.prevent="onWheel"
      />
      <p class="mars-model-hint">{{ t('mars.modelHint') }}</p>

      <template v-if="activeStepId === 'launch'">
        <p class="eyebrow">{{ t('mars.eyebrow') }}</p>
        <h2>{{ t('mars.mission') }}</h2>
        <p class="mars-meta">{{ t('mars.act1.meta') }}</p>
        <p class="mars-rocket">{{ t('mars.act1.rocket') }}</p>

        <p class="mars-label">{{ t('mars.parts') }}</p>
        <ul class="mars-list">
          <li>{{ t('mars.act1.part1') }}</li>
          <li>{{ t('mars.act1.part2') }}</li>
          <li>{{ t('mars.act1.part3') }}</li>
          <li>{{ t('mars.act1.part4') }}</li>
        </ul>

        <dl class="mars-grid">
          <div><dt>{{ t('mars.param.height') }}</dt><dd>57 m</dd></div>
          <div><dt>{{ t('mars.param.mass') }}</dt><dd>870 t</dd></div>
          <div><dt>{{ t('mars.param.thrust') }}</dt><dd>10,565 kN</dd></div>
          <div><dt>{{ t('mars.param.tmi') }}</dt><dd>5 t</dd></div>
        </dl>
        <p class="mars-note">{{ t('mars.modelNote') }}</p>

        <figure class="mars-photo">
          <img class="mars-photo-img wide" :src="launchPhoto" :alt="t('mars.act1.photo')" />
          <figcaption>{{ t('mars.act1.photo') }}</figcaption>
          <p class="mars-credit">{{ t('mars.photoCredit') }}</p>
        </figure>
      </template>

      <template v-else-if="activeStepId === 'orbit'">
        <p class="eyebrow">{{ t('mars.eyebrow') }}</p>
        <h2>{{ t('mars.act2.title') }}</h2>
        <p class="mars-meta">{{ t('mars.act2.meta') }}</p>

        <p class="mars-label">{{ t('mars.parts') }}</p>
        <ul class="mars-list">
          <li>{{ t('mars.act2.part1') }}</li>
          <li>{{ t('mars.act2.part2') }}</li>
        </ul>

        <dl class="mars-grid">
          <div><dt>{{ t('mars.param.total') }}</dt><dd>≈ 5 t</dd></div>
          <div><dt>{{ t('mars.param.orbiter') }}</dt><dd>≈ 3.2 t</dd></div>
          <div><dt>{{ t('mars.param.periapsis') }}</dt><dd>≈ 400 km</dd></div>
          <div><dt>{{ t('mars.param.site') }}</dt><dd>{{ t('mars.param.siteValue') }}</dd></div>
        </dl>

        <p class="mars-label">{{ t('mars.plan') }}</p>
        <ul class="mars-plan">
          <li>{{ t('mars.plan.orbit') }}</li>
          <li>{{ t('mars.plan.land') }}</li>
          <li>{{ t('mars.plan.rover') }}</li>
        </ul>

        <figure class="mars-photo">
          <img class="mars-photo-img wide" :src="orbiterPhoto" :alt="t('mars.act2.photo')" />
          <figcaption>{{ t('mars.act2.photo') }}</figcaption>
          <p class="mars-credit">{{ t('mars.photoCredit') }}</p>
        </figure>
      </template>

      <template v-else>
        <p class="eyebrow">{{ t('mars.eyebrow') }}</p>
        <h2>{{ t('mars.act3.title') }}</h2>
        <p class="mars-meta">{{ t('mars.act3.meta') }}</p>

        <dl class="mars-grid">
          <div><dt>{{ t('mars.param.roverMass') }}</dt><dd>240 kg</dd></div>
          <div><dt>{{ t('mars.param.wheels') }}</dt><dd>{{ t('mars.param.wheelsValue') }}</dd></div>
          <div><dt>{{ t('mars.param.life') }}</dt><dd>{{ t('mars.param.lifeValue') }}</dd></div>
          <div><dt>{{ t('mars.param.work') }}</dt><dd>{{ t('mars.param.workValue') }}</dd></div>
        </dl>
        <p class="mars-distance">{{ t('mars.param.distance') }}：{{ t('mars.param.distanceValue') }}</p>

        <figure class="mars-photo">
          <img class="mars-photo-img" :src="roverPhoto" :alt="t('mars.act3.photo')" />
          <figcaption>{{ t('mars.act3.photo') }}</figcaption>
          <p class="mars-credit">{{ t('mars.photoCredit') }}</p>
        </figure>
        <p class="mars-note">{{ t('mars.modelNote') }}</p>
      </template>
    </div>

    <CardArrows
      v-if="browsable"
      :can-prev="canPrev"
      :can-next="canNext"
      @prev="prev"
      @next="next"
    />
  </aside>
</template>

<style scoped>
.mars-card {
  position: absolute;
  top: 90px;
  right: 24px;
  z-index: 24;
  display: flex;
  width: min(340px, calc(100% - 48px));
  max-height: calc(100% - 210px);
  padding: 0;
}
/* 内容单独滚动：左右箭头贴在卡片两侧，不随内容滚动 */
.mars-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 16px 18px 18px;
  border-radius: inherit;
}
.mars-card h2 { margin: 0 0 6px; font-size: 21px; font-weight: 500; }
.mars-model {
  height: 136px;
  margin: -2px -4px 10px;
  border-radius: 10px;
  overflow: hidden;
  background: radial-gradient(circle at 50% 38%, rgba(190, 108, 72, .2), rgba(10, 8, 7, .72));
  cursor: grab;
  touch-action: none;
}
.mars-model:active { cursor: grabbing; }
.mars-model-hint { margin: -6px 0 8px; color: #6f7c8b; font-size: 9px; text-align: right; }
.mars-model :deep(canvas) { display: block; width: 100%; height: 100%; }
.mars-meta { margin: 0 0 8px; color: #aab6c4; font-size: 11px; line-height: 1.7; }
.mars-rocket { margin: 0 0 4px; color: #e8b98f; font-size: 11px; }
.mars-label { margin: 12px 0 6px; color: var(--text-dim); font-size: 9px; letter-spacing: 1px; text-transform: uppercase; }
.mars-list { margin: 0; padding-left: 15px; color: #c8d3df; font-size: 11px; line-height: 1.8; }
.mars-plan { margin: 0; padding-left: 15px; color: #c8d3df; font-size: 11px; line-height: 1.85; }
.mars-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin: 12px 0 0; }
.mars-grid div { padding: 8px 9px; border: 1px solid var(--border); border-radius: 9px; background: rgba(255, 255, 255, .025); }
.mars-grid dt { color: var(--text-dim); font-size: 9px; }
.mars-grid dd { margin: 4px 0 0; font-size: 12px; }
.mars-note { margin: 12px 0 0; color: #7f8b99; font-size: 10px; line-height: 1.6; }
.mars-distance { margin: 10px 0 0; color: #c8d3df; font-size: 11px; }
.mars-photo { margin: 12px 0 0; }
.mars-photo-img {
  display: block;
  width: 100%;
  border-radius: 10px;
  border: 1px solid var(--border);
  object-fit: cover;
  aspect-ratio: 1 / 1;
}
.mars-photo-img.wide { aspect-ratio: 16 / 9; object-position: 50% 42%; }
.mars-photo figcaption { margin-top: 6px; color: #8b97a5; font-size: 9px; line-height: 1.5; }
.mars-credit { margin: 4px 0 0; color: #66717e; font-size: 8px; }
.card-toggle { display: none; }
@media (max-width: 700px) {
  .mars-card {
    top: auto;
    right: 10px;
    bottom: calc(68px + env(safe-area-inset-bottom, 0px));
    left: 10px;
    flex-direction: column;
    width: auto;
    max-height: 38vh;
    overflow: hidden;
  }
  .mars-card.collapsed { max-height: none; }
  .card-toggle {
    display: flex;
    flex: 0 0 auto;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    padding: 7px 12px;
    border: 0;
    border-bottom: 1px solid var(--border);
    border-radius: inherit;
    background: rgba(8, 14, 25, 0.96);
    color: var(--text);
    font-size: 11px;
    line-height: 1.2;
    text-align: left;
  }
  .mars-card.collapsed .card-toggle { border-bottom: 0; border-radius: inherit; }
  .card-toggle i {
    width: 7px;
    height: 7px;
    border-right: 1.5px solid currentColor;
    border-bottom: 1.5px solid currentColor;
    transform: translateY(-2px) rotate(45deg);
    transition: transform 0.18s;
  }
  .mars-card:not(.collapsed) .card-toggle i { transform: translateY(1px) rotate(225deg); }
  .mars-card.collapsed .mars-scroll { display: none; }
  .mars-card.collapsed :deep(.act-arrow) { display: none; }
  .mars-scroll { padding: 14px; }
  .mars-model { height: 104px; }
  .mars-card h2 { font-size: 18px; }
}
</style>
