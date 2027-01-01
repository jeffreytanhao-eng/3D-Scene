<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { locale, t } from '@/i18n'
import { packText, type CardAct, type DualCardSpec, type Text } from '@/packs'
import CardArrows from '@/components/CardArrows.vue'
import { useCardPager } from '@/components/useCardPager'

/**
 * 双主角卡片：每一幕在大屏左右两侧分别呈现双方阵营（左：美军 / 右：日军）的指挥官或历史照片。
 * 与 PackCard 共用分幕翻阅逻辑，桌面宽屏左右分列，窄屏收紧为右侧面板，手机端收起为底部抽屉。
 */
const props = defineProps<{
  spec: DualCardSpec
  stepId: string
  acts?: string[]
  browsable?: boolean
  /** 当前幕内进度（0–1），用于在同一幕内切换分镜卡片（例如序幕分镜） */
  progress?: number
}>()

const emit = defineEmits<{ (e: 'visibility', visible: boolean): void }>()

const { activeStepId, canPrev, canNext, prev, next } = useCardPager(
  () => props.stepId,
  () => props.acts,
  () => props.browsable === true
)

const isMobile = (): boolean => window.matchMedia('(max-width: 700px)').matches
const collapsed = ref(isMobile())
watch(activeStepId, () => {
  if (isMobile()) collapsed.value = true
})

const str = (value: Text | undefined): string => packText(value)

function resolveCard(raw: CardAct | undefined) {
  if (!raw) return null
  return {
    sideTag: str(raw.sideTag),
    tone: raw.tone ?? 'us',
    eyebrow: str(raw.eyebrow),
    title: str(raw.title),
    meta: str(raw.meta),
    params: (raw.params ?? []).map((item) => ({ label: str(item.label), value: str(item.value) })),
    quote: str(raw.quote),
    photo: raw.photo ? { src: raw.photo.src, caption: str(raw.photo.caption), credit: str(raw.photo.credit) } : null,
    crew: (raw.crew ?? []).map((member) => ({
      name: str(member.name),
      role: str(member.role),
      photo: member.photo
    }))
  }
}

const pair = computed(() => {
  void locale.value
  const raw = props.spec.acts[activeStepId.value]
  if (!raw) return null
  let left = raw.left
  let right = raw.right
  let hidden = false
  if (raw.stages?.length) {
    const p = props.progress ?? 0
    for (const stage of raw.stages) {
      if (p >= stage.at) {
        hidden = stage.hidden === true
        if (stage.left) left = stage.left
        if (stage.right) right = stage.right
      }
    }
  }
  if (hidden) return null
  return { left: resolveCard(left), right: resolveCard(right) }
})

/** 用户手动关闭左右卡片；切换分幕/分镜卡片内容时自动复位 */
const closed = ref<[boolean, boolean]>([false, false])
const pairKey = computed(() => {
  const p = pair.value
  if (!p) return ''
  const keyOf = (card: ReturnType<typeof resolveCard> | null): string =>
    card ? [card.eyebrow, card.title, card.meta, card.photo?.src ?? ''].join('|') : ''
  return [activeStepId.value, keyOf(p.left), keyOf(p.right)].join('||')
})
watch(pairKey, () => {
  closed.value = [false, false]
})
function closeCard(index: number): void {
  const next: [boolean, boolean] = [closed.value[0], closed.value[1]]
  next[index] = true
  closed.value = next
}

const visible = computed(() => {
  const p = pair.value
  if (!p) return false
  return (!closed.value[0] && p.left !== null) || (!closed.value[1] && p.right !== null)
})
watch(visible, (value) => emit('visibility', value), { immediate: true })

</script>

<template>
  <aside v-if="pair && visible" class="dual-card" :class="{ collapsed }" aria-live="polite">
    <button type="button" class="card-toggle" :aria-expanded="!collapsed" @click="collapsed = !collapsed">
      <span>{{ collapsed ? t('theater.cardExpand') : t('theater.cardCollapse') }}</span>
      <i aria-hidden="true" />
    </button>
    <div class="dual-scroll">
      <div v-if="pair" class="dual-grid">
        <article
          v-for="(card, index) in [pair.left, pair.right]"
          v-show="card && !closed[index]"
          :key="index"
          class="duel-card"
          :class="[`tone-${card?.tone ?? 'us'}`, index === 0 ? 'duel-left' : 'duel-right']"
        >
          <template v-if="card">
            <button
              type="button"
              class="duel-close"
              :aria-label="t('theater.cardClose')"
              :title="t('theater.cardClose')"
              @click="closeCard(index)"
            >
              <span aria-hidden="true">×</span>
            </button>
            <div class="duel-top">
              <span class="duel-side">{{ card.sideTag }}</span>
              <span class="duel-eyebrow">{{ card.eyebrow }}</span>
            </div>
            <div v-if="card.crew.length" class="duel-crew" :class="{ duo: card.crew.length > 1 }">
              <figure v-for="person in card.crew" :key="person.name">
                <img :src="person.photo" :alt="person.name" loading="lazy" />
                <figcaption>
                  <strong>{{ person.name }}</strong>
                  <span>{{ person.role }}</span>
                </figcaption>
              </figure>
            </div>
            <figure v-else-if="card.photo" class="duel-photo">
              <img :src="card.photo.src" :alt="card.photo.caption || card.title" loading="lazy" />
              <figcaption v-if="card.photo.caption">
                {{ card.photo.caption }}<span v-if="card.photo.credit"> · {{ card.photo.credit }}</span>
              </figcaption>
            </figure>
            <h3 class="duel-title">{{ card.title }}</h3>
            <p class="duel-meta">{{ card.meta }}</p>
            <dl v-if="card.params.length" class="duel-params">
              <div v-for="item in card.params" :key="item.label">
                <dt>{{ item.label }}</dt>
                <dd>{{ item.value }}</dd>
              </div>
            </dl>
            <blockquote v-if="card.quote" class="duel-quote">{{ card.quote }}</blockquote>
          </template>
        </article>
      </div>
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
.dual-card {
  position: absolute;
  inset: 0;
  z-index: 24;
  display: block;
  padding: 0;
  border: 0;
  background: none;
  pointer-events: none;
}
.dual-scroll {
  position: absolute;
  inset: 0;
  padding: 0;
  pointer-events: none;
}
.dual-grid {
  position: static;
  display: block;
}

.duel-card {
  position: absolute;
  top: 84px;
  display: flex;
  flex-direction: column;
  width: clamp(252px, 22vw, 344px);
  max-height: calc(100% - 188px);
  padding: 12px 13px 14px;
  overflow-y: auto;
  border: 1px solid rgba(120, 150, 190, .22);
  border-radius: 12px;
  background: linear-gradient(180deg, rgba(12, 18, 30, .9), rgba(7, 10, 17, .93));
  box-shadow: 0 18px 44px rgba(0, 0, 0, .42);
  backdrop-filter: blur(12px);
  pointer-events: auto;
  scrollbar-width: thin;
}
.duel-card::-webkit-scrollbar { width: 4px; }
.duel-card::-webkit-scrollbar-thumb { background: rgba(190, 150, 95, .35); border-radius: 4px; }
.duel-left { left: 62px; }
.duel-right { right: 62px; }
.duel-card.tone-us { border-top: 2px solid #6db6ff; }
.duel-card.tone-ijn { border-top: 2px solid #ff8069; }

.duel-top {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  padding-right: 22px;
}
.duel-close {
  position: absolute;
  top: 7px;
  right: 7px;
  z-index: 2;
  display: grid;
  place-items: center;
  width: 21px;
  height: 21px;
  padding: 0;
  border: 1px solid rgba(140, 170, 205, .28);
  border-radius: 50%;
  background: rgba(8, 12, 20, .72);
  color: #b8c6d8;
  font-size: 15px;
  line-height: 1;
  cursor: pointer;
  transition: background .16s, color .16s, border-color .16s;
}
.duel-close:hover {
  border-color: rgba(190, 150, 95, .65);
  background: rgba(28, 38, 56, .92);
  color: #fff;
}
.duel-side {
  flex: none;
  padding: 2px 6px;
  border-radius: 3px;
  font-size: 8px;
  font-weight: 700;
  letter-spacing: .12em;
  line-height: 1.4;
}
.tone-us .duel-side { background: rgba(70, 145, 225, .2); color: #9dd0ff; }
.tone-ijn .duel-side { background: rgba(220, 90, 70, .2); color: #ffac9c; }
.duel-eyebrow {
  overflow: hidden;
  color: var(--text-dim);
  font-size: 8.5px;
  letter-spacing: .05em;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.duel-photo {
  margin: 8px 0 10px;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, .08);
  border-radius: 8px;
  background: #0a0f18;
}
.duel-photo img {
  display: block;
  width: 100%;
  height: 152px;
  object-fit: cover;
  object-position: 50% 46%;
  filter: saturate(.92) contrast(1.03);
}
.duel-photo figcaption {
  padding: 5px 8px 6px;
  background: rgba(5, 8, 14, .94);
  color: var(--text-dim);
  font-size: 8px;
  line-height: 1.45;
}
.duel-photo figcaption span { opacity: .66; }

.duel-crew {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 8px;
  margin: 8px 0 10px;
}
.duel-crew.duo { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; }
.duel-crew figure {
  position: relative;
  margin: 0;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, .08);
  border-radius: 8px;
  background: #0a0f18;
}
.duel-crew img {
  display: block;
  width: 100%;
  height: 178px;
  object-fit: cover;
  object-position: 50% 16%;
  filter: grayscale(.12) contrast(1.04);
}
.duel-crew.duo img { height: 146px; object-position: 50% 12%; }
.duel-crew figcaption {
  position: absolute;
  inset: auto 0 0 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 18px 7px 6px;
  background: linear-gradient(180deg, transparent, rgba(4, 7, 12, .92));
}
.duel-crew strong { color: #f3f6fb; font-size: 9.5px; font-weight: 600; line-height: 1.3; }
.duel-crew span { color: #b7c3d3; font-size: 7.5px; line-height: 1.35; }

.duel-title {
  margin: 2px 0 4px;
  color: #f4f7fc;
  font-size: 15px;
  font-weight: 600;
  line-height: 1.3;
  letter-spacing: .01em;
}
.duel-meta {
  margin: 0 0 7px;
  color: var(--text-dim);
  font-size: 9px;
  line-height: 1.5;
}
.duel-params {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1px;
  margin: 0 0 7px;
  border: 1px solid rgba(120, 150, 190, .14);
  background: rgba(120, 150, 190, .14);
}
.duel-params div { padding: 5px 6px; background: rgba(8, 12, 20, .92); }
.duel-params dt { color: var(--text-dim); font-size: 8px; line-height: 1.35; }
.duel-params dd { margin: 1px 0 0; color: #e8eef7; font-size: 10px; line-height: 1.35; font-variant-numeric: tabular-nums; }
.duel-quote {
  margin: 0;
  padding: 1px 0 1px 7px;
  border-left: 2px solid rgba(190, 150, 95, .55);
  color: #c1ccda;
  font-size: 9.5px;
  line-height: 1.65;
}
.tone-ijn .duel-quote { border-left-color: rgba(255, 128, 105, .5); }

.card-toggle { display: none; }

/* 桌面宽屏：左箭头贴在左卡外侧，右箭头贴在右卡外侧 */
.dual-card :deep(.act-arrow) { top: 50%; }
.dual-card :deep(.act-arrow.prev) { left: 17px; }
.dual-card :deep(.act-arrow.next) { right: 17px; }

@media (max-width: 1150px) {
  .duel-left { left: 48px; }
  .duel-right { right: 48px; }
  .duel-card { width: min(272px, calc(50vw - 72px)); padding: 10px 11px 12px; }
  .duel-photo img { height: 122px; }
  .duel-crew img { height: 148px; }
  .duel-crew.duo img { height: 112px; }
  .duel-title { font-size: 13.5px; }
  .duel-quote { font-size: 9px; }
  .dual-card :deep(.act-arrow.prev) { left: 9px; }
  .dual-card :deep(.act-arrow.next) { right: 9px; }
}

/* 窄屏 / 平板：收回到右侧面板，保持左右两张卡并排 */
@media (max-width: 1000px) {
  .dual-card {
    inset: auto;
    top: 72px;
    right: 12px;
    display: flex;
    flex-direction: column;
    width: min(540px, calc(100% - 24px));
    max-height: calc(100% - 190px);
    overflow: hidden;
    border: 1px solid rgba(190, 150, 95, .3);
    border-radius: 12px;
    background: rgba(8, 12, 20, .82);
    backdrop-filter: blur(10px);
    pointer-events: auto;
  }
  .dual-scroll {
    position: static;
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding: 10px;
    pointer-events: auto;
  }
  .dual-grid {
    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 9px;
  }
  .duel-card,
  .duel-left,
  .duel-right {
    position: static;
    width: auto;
    max-height: none;
    padding: 9px 10px 11px;
    overflow: visible;
    background: linear-gradient(180deg, rgba(16, 24, 38, .86), rgba(9, 13, 21, .9));
    box-shadow: none;
    backdrop-filter: none;
  }
  .duel-photo img { height: 112px; }
  .duel-crew img { height: 128px; }
  .duel-crew.duo img { height: 100px; }
  .duel-title { font-size: 13px; }
  .duel-params dd { font-size: 9px; }
  .duel-quote { font-size: 8.5px; line-height: 1.55; }
  .duel-meta { font-size: 8px; }
  .dual-card :deep(.act-arrow.prev) { left: -10px; }
  .dual-card :deep(.act-arrow.next) { right: -10px; }
}

@media (max-width: 700px) {
  .dual-card {
    top: auto;
    right: 10px;
    bottom: calc(68px + env(safe-area-inset-bottom, 0px));
    left: 10px;
    width: auto;
    max-height: 46vh;
  }
  .dual-card.collapsed { max-height: none; }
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
  .dual-card.collapsed .card-toggle { border-bottom: 0; border-radius: inherit; }
  .card-toggle i {
    width: 7px;
    height: 7px;
    border-right: 1.5px solid currentColor;
    border-bottom: 1.5px solid currentColor;
    transform: translateY(-2px) rotate(45deg);
    transition: transform 0.18s;
  }
  .dual-card:not(.collapsed) .card-toggle i { transform: translateY(1px) rotate(225deg); }
  .dual-card.collapsed .dual-scroll { display: none; }
  .dual-card.collapsed :deep(.act-arrow) { display: none; }
  .dual-scroll { padding: 9px; }
  .duel-photo img { height: 86px; }
  .duel-photo figcaption { display: none; }
  .duel-crew img { height: 100px; }
  .duel-crew.duo img { height: 82px; }
  .duel-title { font-size: 12.5px; }
  .duel-params dd { font-size: 9px; }
  .duel-quote { font-size: 8.5px; line-height: 1.55; }
  .duel-meta { font-size: 8px; }
  .dual-card :deep(.act-arrow) { width: 26px; height: 26px; font-size: 15px; }
  .dual-card :deep(.act-arrow.prev) { left: -8px; }
  .dual-card :deep(.act-arrow.next) { right: -8px; }
}
</style>
