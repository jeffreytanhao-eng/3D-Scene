<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useScene } from '@/engine/useScene'
import type { SceneOptions } from '@/engine/types'
import { t } from '@/i18n'
import { getPack, listPacks, packSceneOptions, resolveSceneDefinition, type TargetInfo } from '@/packs'
import { playTrack, fadeOutMusic, type MusicTrack } from '@/audio/musicPlayer'
import { DirectorPlayer } from '@/director/player'
import { consumeSceneFadeIn, markSceneFadeIn, readContinuousEnabled, saveContinuousEnabled } from '@/director/sceneTransition'
import StatusPanel from '@/components/StatusPanel.vue'
import TheaterControls from '@/components/TheaterControls.vue'
import ApolloCard from '@/components/ApolloCard.vue'
import MarsCard from '@/components/MarsCard.vue'
import PackCard from '@/components/PackCard.vue'
import DualPackCard from '@/components/DualPackCard.vue'
import TargetPopup from '@/components/TargetPopup.vue'

const route = useRoute()
const router = useRouter()
const definition = resolveSceneDefinition(String(route.params.id))
const engine = definition?.engine ?? 'space'
const pack = definition ? getPack(definition.id) : undefined
const isPackScene = !!pack && !pack.builtin
const missionId = definition?.id === 'apollo11' || definition?.id === 'tianwen1'
  ? (definition.id as 'apollo11' | 'tianwen1')
  : undefined
const isApollo = definition?.id === 'apollo11'
const isMars = definition?.id === 'tianwen1'
const sceneOptions: SceneOptions = isPackScene && pack
  ? packSceneOptions(pack)
  : { missionId }
const { container, status, error, retry, getDriver } = useScene(engine, sceneOptions)
const player = definition ? new DirectorPlayer(definition, getDriver) : undefined

const apolloAct = computed(() => player?.currentStep.id ?? 'launch')
const marsAct = computed(() => player?.currentStep.id ?? 'launch')
const sceneActs = computed(() => definition?.steps.map((step) => step.id) ?? [])
const sceneAct = computed(() => player?.currentStep.id ?? sceneActs.value[0] ?? '')
const cardBrowsable = computed(() =>
  player?.state.status === 'interrupted' || player?.state.status === 'ended'
)
const canReplayPrevious = computed(() => player?.canReplayPrevious() ?? false)

/** 暂停点选目标：仅声明了 targets 表的场景包在暂停时支持点击舰机/地标查看详情 */
const pickedId = ref<string | null>(null)
const pickEnabled = computed(() =>
  isPackScene && !!pack?.targets && !!pack.runtime && player?.state.status === 'interrupted'
)
const pickedInfo = computed<{ id: string; spec: TargetInfo } | null>(() => {
  const id = pickedId.value
  const spec = id && pack?.targets ? pack.targets[id] : undefined
  return id && spec ? { id, spec } : null
})
const pickedModel = computed(() => {
  const key = pickedInfo.value?.spec.modelKey
  return key ? pack?.models?.[key] : undefined
})

let lastInterruptAt = 0
let pressStart: { x: number; y: number; id: number } | null = null
let hoverTimer: number | undefined
let hoverPos = { x: 0, y: 0 }

function setCanvasCursor(cursor: string): void {
  const canvas = container.value?.querySelector('canvas')
  if (canvas instanceof HTMLElement) canvas.style.cursor = cursor
}

function resetPick(): void {
  pickedId.value = null
  pressStart = null
  window.clearTimeout(hoverTimer)
  hoverTimer = undefined
  setCanvasCursor('')
}

function onCanvasPointerDown(event: PointerEvent): void {
  if (!pickEnabled.value || event.button > 0) return
  // 用于打断播放的那一次点击不触发目标选择
  if (performance.now() - lastInterruptAt < 80) return
  pressStart = { x: event.clientX, y: event.clientY, id: event.pointerId }
}

function onCanvasPointerUp(event: PointerEvent): void {
  const start = pressStart
  pressStart = null
  if (!pickEnabled.value || !start || start.id !== event.pointerId) return
  // 拖拽旋转后松手不算点选
  if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 8) return
  const hit = getDriver()?.pick?.(event.clientX, event.clientY) ?? null
  pickedId.value = hit
  setCanvasCursor(hit ? 'pointer' : 'grab')
}

function onCanvasPointerCancel(): void {
  pressStart = null
}

function onCanvasPointerMove(event: PointerEvent): void {
  if (!pickEnabled.value || event.pointerType === 'touch' || pressStart) return
  hoverPos = { x: event.clientX, y: event.clientY }
  if (hoverTimer) return
  hoverTimer = window.setTimeout(() => {
    hoverTimer = undefined
    if (!pickEnabled.value) return
    const hit = getDriver()?.pick?.(hoverPos.x, hoverPos.y) ?? null
    setCanvasCursor(hit ? 'pointer' : 'grab')
  }, 90)
}

function onCanvasPointerLeave(): void {
  window.clearTimeout(hoverTimer)
  hoverTimer = undefined
  if (pickEnabled.value) setCanvasCursor('grab')
}

function closeTarget(): void {
  pickedId.value = null
  setCanvasCursor('grab')
}

watch(
  () => player?.state.status,
  (value) => {
    if (value !== 'interrupted') resetPick()
  }
)

// 场景包收尾：由包声明决定是否保留动画、是否把镜头交还用户
watch(
  () => player?.state.status,
  (value) => {
    if (!isPackScene || !pack) return
    const driver = getDriver()
    if (!driver) return
    if (value === 'ended') {
      if (pack.end?.keepAnimating) driver.setAnimationPaused(false)
    } else if (value === 'playing') {
      driver.setFreeLook?.(false)
    }
  }
)

const loopEnabled = ref(false)
const continuousEnabled = ref(readContinuousEnabled())
let transitioning = false
let transitionTimer: number | undefined
const fadeOut = ref(false)
const fadeIn = ref(false)
let fadeInTimer: number | undefined
const enteredByTransition = consumeSceneFadeIn()
const sceneTitleVisible = ref(false)
const sceneTitleKey = ref(0)
let sceneTitleTimer: number | undefined
const singleCard = computed(() => {
  if (!isPackScene || !pack?.card) return undefined
  return pack.card.layout === 'dual' ? undefined : pack.card
})
const dualCard = computed(() => {
  if (!isPackScene || !pack?.card) return undefined
  return pack.card.layout === 'dual' ? pack.card : undefined
})
/** 双卡当前是否可见（序幕纯画面段落可临时隐藏） */
const dualCardVisible = ref(true)
const onDualVisibility = (visible: boolean): void => {
  dualCardVisible.value = visible
}
const hasRightCard = computed(() => isApollo || isMars || !!singleCard.value || !!dualCard.value)

function interrupt(event?: Event): void {
  // 播放栏按钮不打断当前演示
  if (event?.target instanceof Element && event.target.closest('.controls')) return
  if (player?.state.status === 'playing') lastInterruptAt = performance.now()
  player?.interrupt()
}

function toggleLoop(): void {
  loopEnabled.value = !loopEnabled.value
  if (loopEnabled.value && player?.state.status === 'ended' && !continuousEnabled.value) player.start()
}

function toggleContinuous(): void {
  continuousEnabled.value = !continuousEnabled.value
  saveContinuousEnabled(continuousEnabled.value)
  if (continuousEnabled.value && player?.state.status === 'ended') startSceneTransition()
}

/** 连续播放顺序：先内置航天任务，再已启用场景包（按 order 排序） */
function nextSceneId(): string {
  const order = ['apollo11', 'tianwen1', ...listPacks({ includeBuiltin: false }).map((item) => item.id)]
  if (!definition) return order[0]
  const index = order.indexOf(definition.id)
  return index === -1 ? order[0] : order[(index + 1) % order.length]
}

function playNext(): void {
  if (!definition) return
  void router.push({ name: 'theater-scene', params: { id: nextSceneId() } })
}

/** 连续播放：当前场景结束后先 0.25s 渐隐并淡出音乐，再跳到下一场景 */
function startSceneTransition(): void {
  if (transitioning || !definition) return
  transitioning = true
  getDriver()?.setFreeLook?.(false)
  fadeOut.value = true
  fadeOutMusic(250)
  transitionTimer = window.setTimeout(() => {
    transitionTimer = undefined
    markSceneFadeIn()
    void router.push({ name: 'theater-scene', params: { id: nextSceneId() } })
  }, 250)
}

/** 播放结束后允许与暂停时一致的旋转/缩放观察 */
const endLookSupported = computed(() => {
  if (!definition) return false
  if (definition.id === 'apollo11' || definition.id === 'tianwen1') return true
  return isPackScene && pack?.end?.freeLook === true
})

watch(
  () => player?.state.status,
  (value) => {
    if (value !== 'ended') return
    if (continuousEnabled.value) {
      startSceneTransition()
      return
    }
    if (loopEnabled.value) {
      player?.start()
      return
    }
    if (endLookSupported.value) getDriver()?.setFreeLook?.(true)
  }
)

/** 场景开头的场景名称：渐显 → 停留约 2 秒 → 渐隐 */
function showSceneTitle(): void {
  window.clearTimeout(sceneTitleTimer)
  sceneTitleKey.value += 1
  sceneTitleVisible.value = true
  sceneTitleTimer = window.setTimeout(() => { sceneTitleVisible.value = false }, 2900)
}

function handleStart(): void {
  player?.start()
  showSceneTitle()
}

function onKeydown(event: KeyboardEvent): void {
  if (event.code === 'Space' && player?.state.status === 'playing') {
    event.preventDefault()
    player.interrupt()
  }
}

/** 背景音选择：内置任务场景沿用原有规则，场景包按自身声明（支持按幕覆盖），缺省回落到全局背景音 */
function sceneMusicTrack(id?: string, act?: string): MusicTrack {
  if (id === 'apollo11') return 'mission'
  if (id === 'tianwen1') return 'mars'
  const scenePack = id ? getPack(id) : undefined
  if (!scenePack || scenePack.builtin) return 'ambient'
  if (act && scenePack.audio?.stepTracks?.[act]) return scenePack.audio.stepTracks[act]
  return scenePack.audio?.track ?? 'ambient'
}

let activeMusicTrack: MusicTrack = sceneMusicTrack(definition?.id, sceneAct.value)

watch(sceneAct, () => {
  if (!definition || transitioning) return
  const next = sceneMusicTrack(definition.id, sceneAct.value)
  if (next === activeMusicTrack) return
  activeMusicTrack = next
  playTrack(next, 700)
})

onMounted(() => {
  playTrack(activeMusicTrack, enteredByTransition ? 250 : 900)
  if (enteredByTransition) {
    fadeIn.value = true
    window.clearTimeout(fadeInTimer)
    fadeInTimer = window.setTimeout(() => { fadeIn.value = false }, 320)
  }
  window.addEventListener('keydown', onKeydown)
  if (status.value === 'ready') {
    player?.start()
    showSceneTitle()
  }
})

onBeforeUnmount(() => {
  window.clearTimeout(transitionTimer)
  window.clearTimeout(fadeInTimer)
  window.clearTimeout(sceneTitleTimer)
  window.clearTimeout(hoverTimer)
  // 离开剧场回到全局背景音；连续播放切场时保留淡出状态，交给下一场景淡入
  if (!transitioning) playTrack('ambient')
  window.removeEventListener('keydown', onKeydown)
  player?.dispose()
})

watch(status, (value) => {
  if (value !== 'ready') return
  player?.start()
  showSceneTitle()
})
</script>

<template>
  <div
    class="page"
    tabindex="0"
    @pointerdown.capture="interrupt"
    @touchstart.capture.passive="interrupt"
    @wheel.capture.passive="interrupt"
  >
    <div
      ref="container"
      class="oe-canvas"
      @pointerdown="onCanvasPointerDown"
      @pointerup="onCanvasPointerUp"
      @pointercancel="onCanvasPointerCancel"
      @pointermove="onCanvasPointerMove"
      @pointerleave="onCanvasPointerLeave"
    />
    <StatusPanel
      v-if="status !== 'ready'"
      :type="status === 'error' ? 'error' : 'loading'"
      :description="status === 'error' ? error : ''"
      @retry="retry"
    />

    <template v-if="definition && player">
      <header v-if="player.state.status !== 'playing'" class="hud">
        <p class="eyebrow">{{ t('theater.title') }}</p>
        <h1>{{ t(definition.titleKey) }}</h1>
        <p class="oe-dim">{{ t(definition.tagKey) }}</p>
      </header>

      <ApolloCard v-if="isApollo" :step-id="apolloAct" :acts="sceneActs" :browsable="cardBrowsable" />
      <MarsCard v-if="isMars" :step-id="marsAct" :acts="sceneActs" :browsable="cardBrowsable" />
      <PackCard
        v-if="singleCard"
        :spec="singleCard"
        :step-id="sceneAct"
        :acts="sceneActs"
        :browsable="cardBrowsable"
        :models="pack?.models"
      />
      <DualPackCard
        v-if="dualCard"
        :spec="dualCard"
        :step-id="sceneAct"
        :acts="sceneActs"
        :browsable="cardBrowsable"
        :progress="player.state.progress"
        @visibility="onDualVisibility"
      />
      <TargetPopup
        v-if="pickEnabled"
        :info="pickedInfo"
        :model="pickedModel"
        :hint="true"
        @close="closeTarget"
      />

      <div
        v-if="sceneTitleVisible"
        :key="sceneTitleKey"
        class="scene-title"
        :class="{ 'with-card': hasRightCard, 'with-dual-card': !!dualCard && dualCardVisible }"
        aria-hidden="true"
      >
        <h2>{{ t(definition.titleKey) }}</h2>
      </div>

      <div
        v-if="player.state.status !== 'ended'"
        class="caption"
        :class="{ dimmed: player.state.status === 'interrupted', 'with-dual-card': !!dualCard && dualCardVisible }"
        aria-live="polite"
      >
        <button
          v-if="player.state.status === 'interrupted'"
          type="button"
          class="resume-pill"
          @click="player.resume()"
        >
          <span aria-hidden="true">▶</span>{{ t('director.resume') }}
        </button>
        <p>{{ player.caption() }}</p>
      </div>

      <TheaterControls
        :status="player.state.status"
        :step="player.state.stepIndex + 1"
        :total="definition.steps.length"
        :progress="player.state.progress"
        :loop="loopEnabled"
        :continuous="continuousEnabled"
        :can-rewind="canReplayPrevious"
        @start="handleStart"
        @stop="player.interrupt()"
        @replay-prev="player.replayPrevious()"
        @toggle-loop="toggleLoop"
        @toggle-continuous="toggleContinuous"
        @next="playNext"
      />
    </template>

    <div v-if="fadeOut" class="scene-fade scene-fade-out" aria-hidden="true" />
    <div v-if="fadeIn" class="scene-fade scene-fade-in" aria-hidden="true" />
  </div>
</template>

<style scoped>
.page { position: absolute; inset: 0; outline: none; }
.hud {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  z-index: 20;
  padding: 22px 24px;
  pointer-events: none;
  background: linear-gradient(180deg, rgba(5,7,13,.88), rgba(5,7,13,0));
}
.eyebrow { margin: 0 0 5px; color: var(--accent); font-size: 10px; letter-spacing: 1.5px; }
.hud h1 { margin: 0; font-size: 23px; font-weight: 500; }
.hud p:last-child { margin: 5px 0 0; font-size: 12px; }
.scene-title {
  position: absolute;
  top: 46px;
  right: 0;
  left: 0;
  z-index: 23;
  pointer-events: none;
  text-align: center;
  animation: scene-title-cycle 2.9s ease forwards;
}
.scene-title.with-card { right: 364px; }
.scene-title.with-dual-card { right: 0; }
@media (max-width: 1000px) {
  .scene-title.with-dual-card { right: 556px; }
}
.scene-title h2 {
  display: inline-block;
  margin: 0;
  padding: 4px 24px 8px;
  color: #fff;
  font-size: clamp(22px, 2.7vw, 34px);
  font-weight: 500;
  letter-spacing: .16em;
  text-shadow: 0 2px 16px rgba(0, 0, 0, .78), 0 0 28px rgba(120, 180, 255, .32);
}
.scene-title h2::after {
  content: '';
  display: block;
  width: 46px;
  height: 1px;
  margin: 10px auto 0;
  background: linear-gradient(90deg, transparent, rgba(160, 210, 255, .85), transparent);
}
@keyframes scene-title-cycle {
  0% { opacity: 0; transform: translateY(-10px); }
  15% { opacity: 1; transform: translateY(0); }
  85% { opacity: 1; transform: translateY(0); }
  100% { opacity: 0; transform: translateY(-6px); }
}
@media (max-width: 700px) {
  .scene-title, .scene-title.with-card, .scene-title.with-dual-card { top: 72px; right: 0; }
  .caption.with-dual-card { right: 12px; left: 12px; }
}
.scene-fade {
  position: absolute;
  inset: 0;
  z-index: 60;
  background: #000;
  pointer-events: none;
}
.scene-fade-out { animation: scene-fade-out .25s linear forwards; }
.scene-fade-in { animation: scene-fade-in .25s linear forwards; }
@keyframes scene-fade-out { from { opacity: 0; } to { opacity: 1; } }
@keyframes scene-fade-in { from { opacity: 1; } to { opacity: 0; } }
.caption {
  position: absolute;
  right: 20%;
  bottom: 122px;
  left: 20%;
  z-index: 25;
  pointer-events: none;
  text-align: center;
}
.caption p {
  margin: 0;
  color: #fff;
  font-size: clamp(16px, 2.2vw, 23px);
  line-height: 1.55;
  -webkit-text-stroke: 3px rgba(0, 0, 0, .92);
  paint-order: stroke fill;
  text-shadow: 0 2px 10px rgba(0, 0, 0, .55);
}
.caption.with-dual-card { right: 24%; bottom: 98px; left: 24%; }
@media (max-width: 1150px) {
  .caption.with-dual-card { right: 28%; left: 28%; }
}
@media (max-width: 1000px) {
  .caption.with-dual-card { right: 43%; bottom: 98px; left: 8%; }
}
.caption.dimmed p { opacity: .58; }
.caption .resume-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 14px;
  padding: 10px 22px;
  border: 1px solid rgba(126, 186, 255, .85);
  border-radius: 999px;
  background: linear-gradient(180deg, rgba(64, 140, 240, .96), rgba(38, 98, 190, .96));
  box-shadow: 0 8px 26px rgba(20, 80, 170, .5), 0 0 0 4px rgba(77, 163, 255, .14);
  color: #fff;
  font-size: 13px;
  letter-spacing: .5px;
  pointer-events: auto;
  cursor: pointer;
  animation: resume-pulse 2.2s ease-in-out infinite;
}
.caption .resume-pill:hover {
  background: linear-gradient(180deg, rgba(80, 155, 250, .98), rgba(48, 112, 205, .98));
}
.caption .resume-pill span { font-size: 11px; }
@keyframes resume-pulse {
  0%, 100% { box-shadow: 0 8px 26px rgba(20, 80, 170, .5), 0 0 0 3px rgba(77, 163, 255, .12); }
  50% { box-shadow: 0 8px 30px rgba(20, 90, 190, .62), 0 0 0 8px rgba(77, 163, 255, .04); }
}
@media (max-width: 700px) {
  .caption, .caption.with-dual-card { right: 12px; bottom: calc(104px + env(safe-area-inset-bottom, 0px)); left: 12px; }
  .caption p { font-size: 14px; line-height: 1.5; -webkit-text-stroke: 2px rgba(0, 0, 0, .92); }
  .caption .resume-pill { margin-bottom: 10px; padding: 9px 18px; font-size: 12px; }
}
</style>
