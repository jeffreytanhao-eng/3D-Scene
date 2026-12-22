<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as THREE from 'three'
import { locale, t } from '@/i18n'
import { packText, type CardSpec, type Text } from '@/packs'
import CardArrows from '@/components/CardArrows.vue'
import { useCardPager } from '@/components/useCardPager'

/**
 * 场景包通用信息卡：完全由 CSS 与 CardSpec 驱动，不感知具体场景。
 * 新增场景只要在包里声明 card，就会自动获得同样的排版与左右翻阅能力。
 */
const props = defineProps<{
  spec: CardSpec
  stepId: string
  acts?: string[]
  browsable?: boolean
  models?: Record<string, () => THREE.Object3D | Promise<THREE.Object3D>>
}>()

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

const str = (value: Text | undefined): string => packText(value)

/** 把当前幕的声明一次性解析成可渲染文本，语言切换时整体重建 */
const act = computed(() => {
  void locale.value
  const raw = props.spec.acts[activeStepId.value]
  if (!raw) return null
  return {
    eyebrow: str(raw.eyebrow),
    title: str(raw.title),
    meta: str(raw.meta),
    parts: (raw.parts ?? []).map(str),
    params: (raw.params ?? []).map((item) => ({ label: str(item.label), value: str(item.value) })),
    quote: str(raw.quote),
    modelKey: raw.model?.key ?? '',
    modelHint: str(raw.model?.hint),
    modelScale: raw.model?.scale ?? 1,
    modelMotion: raw.model?.motion ?? 'rotate',
    photo: raw.photo
      ? { src: raw.photo.src, caption: str(raw.photo.caption), credit: str(raw.photo.credit) }
      : undefined,
    crew: (raw.crew ?? []).map((member) => ({
      name: str(member.name),
      role: str(member.role),
      photo: member.photo,
      accent: member.accent ?? '#8fc3ef'
    }))
  }
})

const showModel = computed(() => !!act.value && !!act.value.modelKey && !!props.models?.[act.value.modelKey])

const host = ref<HTMLElement | null>(null)
let renderer: THREE.WebGLRenderer | null = null
let scene: THREE.Scene | null = null
let camera: THREE.PerspectiveCamera | null = null
let model: THREE.Object3D | null = null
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
/** 卡片模型展示方式：rotate 自转、scan 近景纵向扫描、zoom 缓慢拉近再拉远 */
let scanMode = false
let zoomMode = false
let scanHalfHeight = 1
let scanRadius = 1
let scanTime = 0
let scanLast = 0
const SCAN_HALF_PERIOD = 13
const scanDir = new THREE.Vector3(0.12, 0, 1).normalize()
let zoomTime = 0
let zoomLast = 0
let zoomFactor = 1
const ZOOM_HALF_PERIOD = 9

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
  const effective = zoom * (zoomMode ? zoomFactor : 1)
  camera.position.copy(viewDir).multiplyScalar(baseDistance * effective)
  camera.lookAt(0, 0, 0)
}

/** 滚轮缩放：靠近看细节，限制在 0.35×–3× 基准距离 */
function onWheel(event: WheelEvent): void {
  if (!model) return
  zoom = Math.max(0.35, Math.min(3, zoom * Math.exp(event.deltaY * 0.0012)))
  applyZoom()
}

function onPointerDown(event: PointerEvent): void {
  if (!showModel.value) return
  dragging = true
  lastX = event.clientX
  lastY = event.clientY
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
}

function onPointerMove(event: PointerEvent): void {
  if (!dragging || !model) return
  rotation.y += (event.clientX - lastX) * 0.01
  rotation.x = Math.max(-1.1, Math.min(1.1, rotation.x + (event.clientY - lastY) * 0.008))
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
    for (const material of materials) material.dispose()
  })
}

let modelToken = 0

/** 卡片小模型与影院场景共用同一套模型，支持同步程序化模型与异步 GLB，只换取景比例与展示方式 */
async function buildModel(key: string, scale = 1, motion: 'rotate' | 'scan' | 'zoom' = 'rotate'): Promise<void> {
  if (!scene) return
  const token = ++modelToken
  scanMode = false
  zoomMode = false
  if (model) {
    scene.remove(model)
    disposeObject(model)
    model = null
  }
  const builder = key ? props.models?.[key] : undefined
  if (!builder) return

  let built: THREE.Object3D | null = null
  try {
    built = await builder()
  } catch (error) {
    console.warn('[card] 卡片模型加载失败', error)
    return
  }
  if (token !== modelToken || !scene || !built) {
    if (built) disposeObject(built)
    return
  }

  const group = new THREE.Group()
  group.add(built)
  group.updateWorldMatrix(true, true)
  let box = new THREE.Box3().setFromObject(group)
  let size = box.getSize(new THREE.Vector3())
  // 扫描镜头统一缩放到 3 个单位高，保证近远裁剪面稳定
  if (motion === 'scan') {
    group.scale.setScalar(3 / (size.y || 1))
    group.updateWorldMatrix(true, true)
    box = new THREE.Box3().setFromObject(group)
    size = box.getSize(new THREE.Vector3())
  }
  const center = box.getCenter(new THREE.Vector3())
  group.position.sub(center)
  scene.add(group)
  model = group
  rotation.x = 0
  rotation.y = 0
  group.rotation.set(0, 0, 0)
  scanMode = motion === 'scan'
  zoomMode = motion === 'zoom'
  scanTime = 0
  scanLast = 0
  zoomTime = 0
  zoomLast = 0
  zoomFactor = 1

  if (camera) {
    if (scanMode) {
      scanHalfHeight = size.y * 0.5
      scanRadius = Math.max(size.x, size.z) * 0.5 || 0.01
      zoom = 1
      const aspect = camera.aspect || 1
      const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
      const distance = scanRadius / (0.68 * tanHalf * aspect)
      camera.near = Math.max(0.0001, distance * 0.02)
      camera.far = Math.max(distance * 30, scanHalfHeight * 4)
      camera.updateProjectionMatrix()
      applyZoom()
    } else {
      const halfHeight = Math.max(size.y, size.x) * 0.5
      baseDistance = (halfHeight / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) * 1.2 / Math.max(0.1, scale)
      viewDir.set(0.3, (size.y * 0.08) / baseDistance, 1).normalize()
      zoom = 1
      camera.near = Math.max(0.001, baseDistance * 0.02)
      camera.far = baseDistance * 8
      camera.updateProjectionMatrix()
      applyZoom()
    }
  }
}

let lastDraw = 0

function loop(now: number): void {
  frame = requestAnimationFrame(loop)
  const delta = last ? Math.min((now - last) / 1000, 0.05) : 0.016
  last = now
  const seconds = now / 1000
  if (model) {
    if (scanMode && !dragging) {
      if (scanLast) scanTime += Math.min(seconds - scanLast, 0.1)
      scanLast = seconds
      applyScanCamera()
    } else if (zoomMode && !dragging) {
      if (zoomLast) zoomTime += Math.min(seconds - zoomLast, 0.1)
      zoomLast = seconds
      const phase = (zoomTime % (ZOOM_HALF_PERIOD * 2)) / ZOOM_HALF_PERIOD
      const k = phase <= 1 ? smoothStep(phase) : smoothStep(2 - phase)
      zoomFactor = 1 - 0.38 * k
      rotation.y += delta * 0.4
      model.rotation.set(rotation.x, rotation.y, 0)
      applyZoom()
    } else if (!dragging) {
      rotation.y += delta * 0.4
      model.rotation.set(rotation.x, rotation.y, 0)
    }
  }
  // 卡片预览为独立 WebGL 画布，与主场景共享 GPU；限制到约 30fps 以减轻上下文切换开销
  if (!collapsed.value && renderer && scene && camera && (dragging || now - lastDraw >= 30)) {
    lastDraw = now
    renderer.render(scene, camera)
  }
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
  const height = element.clientHeight || 150
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setSize(width, height, false)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  element.appendChild(renderer.domElement)

  scene = new THREE.Scene()
  camera = new THREE.PerspectiveCamera(38, width / height, 0.001, 400)
  scene.add(new THREE.AmbientLight(0x9fb4cc, 1.2))
  const key = new THREE.DirectionalLight(0xffffff, 2.4)
  key.position.set(2, 3, 4)
  scene.add(key)
  const fill = new THREE.DirectionalLight(0x7ea6d8, 1.1)
  fill.position.set(-3, -1.5, -2)
  scene.add(fill)

  void buildModel(act.value?.modelKey ?? '', act.value?.modelScale, act.value?.modelMotion ?? 'rotate')
  startLoop()
})

watch(
  () => [act.value?.modelKey ?? '', act.value?.modelScale ?? 1, act.value?.modelMotion ?? 'rotate'] as const,
  ([key, scale, motion]) => {
    void buildModel(key, scale, motion)
    if (key) startLoop()
    else stopLoop()
  }
)

onBeforeUnmount(() => {
  modelToken += 1
  stopLoop()
  if (model) disposeObject(model)
  renderer?.dispose()
  renderer?.domElement.remove()
  renderer = null
  scene = null
  camera = null
})
</script>

<template>
  <aside class="pack-card oe-panel" :class="{ collapsed }" aria-live="polite">
    <button type="button" class="card-toggle" :aria-expanded="!collapsed" @click="collapsed = !collapsed">
      <span>{{ collapsed ? t('theater.cardExpand') : t('theater.cardCollapse') }}</span>
      <i aria-hidden="true" />
    </button>
    <div class="pack-scroll">
      <div
        v-show="showModel"
        ref="host"
        class="pack-model"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerUp"
        @wheel.prevent="onWheel"
      />
      <p v-if="showModel && act?.modelHint" class="pack-model-hint">{{ act.modelHint }}</p>

      <template v-if="act">
        <p v-if="act.eyebrow" class="eyebrow">{{ act.eyebrow }}</p>
        <h2 v-if="act.title">{{ act.title }}</h2>
        <p v-if="act.meta" class="pack-meta">{{ act.meta }}</p>

        <template v-if="act.parts.length > 0">
          <p class="pack-label">{{ str({ zh: '组成', en: 'Vehicle' }) }}</p>
          <ul class="pack-list">
            <li v-for="part in act.parts" :key="part">{{ part }}</li>
          </ul>
        </template>

        <dl v-if="act.params.length > 0" class="pack-grid">
          <div v-for="item in act.params" :key="item.label">
            <dt>{{ item.label }}</dt>
            <dd>{{ item.value }}</dd>
          </div>
        </dl>

        <blockquote v-if="act.quote" class="pack-quote">{{ act.quote }}</blockquote>

        <figure v-if="act.photo" class="pack-photo">
          <img class="pack-photo-img" :src="act.photo.src" :alt="act.photo.caption" />
          <figcaption>{{ act.photo.caption }}</figcaption>
          <p v-if="act.photo.credit" class="pack-credit">{{ act.photo.credit }}</p>
        </figure>

        <template v-if="act.crew.length > 0">
          <p class="pack-label">{{ str({ zh: '乘组', en: 'Crew' }) }}</p>
          <div class="pack-crew">
            <div v-for="member in act.crew" :key="member.name" class="crew-item">
              <span class="avatar" :style="{ borderColor: member.accent }">
                <img :src="member.photo" :alt="member.name" />
              </span>
              <span class="crew-text"><strong>{{ member.name }}</strong><em>{{ member.role }}</em></span>
            </div>
          </div>
        </template>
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
.pack-card {
  position: absolute;
  top: 90px;
  right: 24px;
  z-index: 24;
  display: flex;
  width: min(340px, calc(100% - 48px));
  max-height: calc(100% - 210px);
  padding: 0;
}
.pack-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 16px 18px 18px;
  border-radius: inherit;
}
.pack-model {
  height: 150px;
  margin: -2px -4px 6px;
  cursor: grab;
  touch-action: none;
}
.pack-model:active { cursor: grabbing; }
.pack-model-hint { margin: 0 0 10px; color: var(--text-dim); font-size: 9px; text-align: center; }
.pack-card h2 { margin: 2px 0 6px; font-size: 21px; font-weight: 500; letter-spacing: .2px; }
.pack-meta { margin: 0 0 12px; color: var(--text-dim); font-size: 10px; line-height: 1.55; }
.pack-label { margin: 12px 0 5px; color: var(--text-dim); font-size: 9px; letter-spacing: 1.4px; text-transform: uppercase; }
.pack-list { margin: 0 0 4px; padding-left: 14px; color: var(--text-dim); font-size: 10px; line-height: 1.7; }
.pack-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1px; margin: 12px 0; border: 1px solid var(--border); background: var(--border); }
.pack-grid div { padding: 7px 9px; background: rgba(9, 14, 22, .86); }
.pack-grid dt { color: var(--text-dim); font-size: 9px; }
.pack-grid dd { margin: 2px 0 0; font-size: 12px; font-variant-numeric: tabular-nums; }
.pack-quote { margin: 12px 0; padding: 2px 0 2px 11px; border-left: 2px solid rgba(77, 163, 255, .6); color: var(--text); font-size: 11px; line-height: 1.7; }
.pack-photo { margin: 12px 0 0; }
.pack-photo-img { display: block; width: 100%; max-height: 180px; object-fit: cover; border-radius: 6px; }
.pack-photo figcaption { margin-top: 5px; color: var(--text-dim); font-size: 9px; line-height: 1.5; }
.pack-credit { margin: 2px 0 0; color: rgba(150, 165, 180, .7); font-size: 8px; }
.pack-crew { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin-top: 4px; }
.crew-item { display: flex; flex-direction: column; align-items: center; gap: 7px; text-align: center; }
.avatar { width: 84px; height: 84px; border: 2px solid var(--border); border-radius: 50%; flex: none; overflow: hidden; background: rgba(255, 255, 255, .05); }
.avatar img { display: block; width: 100%; height: 100%; object-fit: cover; object-position: 50% 12%; }
.crew-text { display: flex; flex-direction: column; align-items: center; line-height: 1.45; }
.crew-text strong { font-size: 11px; font-weight: 500; }
.crew-text em { color: var(--text-dim); font-size: 9px; font-style: normal; }

.card-toggle { display: none; }
@media (max-width: 700px) {
  .pack-card {
    top: auto;
    right: 10px;
    bottom: calc(68px + env(safe-area-inset-bottom, 0px));
    left: 10px;
    flex-direction: column;
    width: auto;
    max-height: 38vh;
    overflow: hidden;
  }
  .pack-card.collapsed { max-height: none; }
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
  .pack-card.collapsed .card-toggle { border-bottom: 0; border-radius: inherit; }
  .card-toggle i {
    width: 7px;
    height: 7px;
    border-right: 1.5px solid currentColor;
    border-bottom: 1.5px solid currentColor;
    transform: translateY(-2px) rotate(45deg);
    transition: transform 0.18s;
  }
  .pack-card:not(.collapsed) .card-toggle i { transform: translateY(1px) rotate(225deg); }
  .pack-card.collapsed .pack-scroll { display: none; }
  .pack-card.collapsed :deep(.act-arrow) { display: none; }
  .pack-scroll { padding: 14px; }
  .pack-model { height: 110px; }
  .pack-card h2 { font-size: 18px; }
  .avatar { width: 64px; height: 64px; }
}
</style>
