<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { locale, t } from '@/i18n'
import { packText, type Text } from '@/packs'
import ShowroomStage from '@/components/ShowroomStage.vue'
import {
  DEFAULT_EXHIBIT_ID,
  SHOWROOM_EXHIBITS,
  SHOWROOM_SECTIONS,
  getShowroomGroupLabel,
  getShowroomSection,
  type ShowroomExhibit,
  type ShowroomModelStats,
  type ShowroomSectionDef,
  type ShowroomSectionId
} from '@/data/showroom'

type SectionFilter = 'all' | ShowroomSectionId

interface CollectionGroupView {
  key: string
  label: string
  accent: string
  items: ShowroomExhibit[]
  sectionLabel?: string
}

const route = useRoute()
const router = useRouter()

const query = ref('')
const sectionFilter = ref<SectionFilter>('all')
const groupFilter = ref('all')
const autoRotate = ref(true)
const wireframe = ref(false)
const stats = ref<ShowroomModelStats | null>(null)
const isFullscreen = ref(false)
const stageShell = ref<HTMLElement | null>(null)
const stageRef = ref<InstanceType<typeof ShowroomStage> | null>(null)
const listRef = ref<HTMLElement | null>(null)

const fullscreenSupported = typeof document !== 'undefined' && !!document.fullscreenEnabled

const overallIndex = new Map(SHOWROOM_EXHIBITS.map((exhibit, index) => [exhibit.id, index + 1]))
const sectionCounts: Record<ShowroomSectionId, number> = { midway: 0, space: 0 }
for (const exhibit of SHOWROOM_EXHIBITS) sectionCounts[exhibit.section] += 1

const THEATER_LABELS: Record<string, string> = {
  midway: 'hall.theaterMidway',
  apollo11: 'hall.theaterApollo11',
  spacexMoments: 'hall.theaterSpaceX',
  tianwen1: 'hall.theaterTianwen'
}

function queryModelId(): string {
  const raw = route.query.model
  const value = Array.isArray(raw) ? raw[0] : raw
  if (typeof value === 'string' && SHOWROOM_EXHIBITS.some((exhibit) => exhibit.id === value)) return value
  return DEFAULT_EXHIBIT_ID
}

const selectedId = ref(queryModelId())

function txt(value?: Text): string {
  return value === undefined ? '' : packText(value)
}

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

function formatNum(value: number): string {
  return value.toLocaleString(locale.value === 'en' ? 'en-US' : 'zh-CN')
}

function theaterLabel(id: string): string {
  return t(THEATER_LABELS[id] ?? 'hall.viewInTheater')
}

const current = computed<ShowroomExhibit | null>(
  () => SHOWROOM_EXHIBITS.find((exhibit) => exhibit.id === selectedId.value) ?? null
)

const accent = computed(() => getShowroomSection(current.value?.section)?.accent ?? '#6db6ff')

const normalizedQuery = computed(() => query.value.trim().toLowerCase())

const filtered = computed(() => {
  const keyword = normalizedQuery.value
  return SHOWROOM_EXHIBITS.filter((exhibit) => {
    if (sectionFilter.value !== 'all' && exhibit.section !== sectionFilter.value) return false
    if (groupFilter.value !== 'all' && exhibit.group !== groupFilter.value) return false
    if (!keyword) return true
    return exhibit.keywords.includes(keyword)
  })
})

const groupOptions = computed(() => {
  const section: ShowroomSectionDef | undefined =
    sectionFilter.value === 'all' ? undefined : getShowroomSection(sectionFilter.value)
  return section ? section.groups : []
})

const collectionGroups = computed<CollectionGroupView[]>(() => {
  const result: CollectionGroupView[] = []
  for (const section of SHOWROOM_SECTIONS) {
    const inSection = filtered.value.filter((exhibit) => exhibit.section === section.id)
    if (!inSection.length) continue
    let first = true
    for (const group of section.groups) {
      const items = inSection.filter((exhibit) => exhibit.group === group.id)
      if (!items.length) continue
      result.push({
        key: `${section.id}:${group.id}`,
        label: packText(getShowroomGroupLabel(section.id, group.id)),
        accent: section.accent,
        items,
        sectionLabel: first && sectionFilter.value === 'all' ? packText(section.label) : undefined
      })
      first = false
    }
  }
  return result
})

const position = computed(() => {
  const inFiltered = filtered.value.findIndex((exhibit) => exhibit.id === selectedId.value)
  if (inFiltered !== -1) return { index: inFiltered + 1, total: filtered.value.length }
  const overall = SHOWROOM_EXHIBITS.findIndex((exhibit) => exhibit.id === selectedId.value)
  return { index: Math.max(1, overall + 1), total: SHOWROOM_EXHIBITS.length }
})

function scrollActiveIntoView(): void {
  const container = listRef.value
  if (!container) return
  const element = container.querySelector<HTMLElement>('.collection-item.is-active')
  if (!element) return
  const top = element.offsetTop
  const bottom = top + element.offsetHeight
  if (top < container.scrollTop + 8) {
    container.scrollTo({ top: Math.max(0, top - 14), behavior: 'smooth' })
  } else if (bottom > container.scrollTop + container.clientHeight - 8) {
    container.scrollTo({ top: bottom - container.clientHeight + 14, behavior: 'smooth' })
  }
}

function select(id: string): void {
  if (id === selectedId.value) return
  selectedId.value = id
  stats.value = null
  wireframe.value = false
  if (route.query.model !== id) {
    void router.replace({ query: { ...route.query, model: id } })
  }
  void nextTick(() => scrollActiveIntoView())
}

function step(delta: number): void {
  const list = filtered.value.length ? filtered.value : SHOWROOM_EXHIBITS
  if (!list.length) return
  const index = list.findIndex((exhibit) => exhibit.id === selectedId.value)
  const nextIndex = index === -1
    ? (delta > 0 ? 0 : list.length - 1)
    : (index + delta + list.length) % list.length
  select(list[nextIndex].id)
}

function setSection(id: SectionFilter): void {
  sectionFilter.value = id
  groupFilter.value = 'all'
}

function clearFilters(): void {
  query.value = ''
  sectionFilter.value = 'all'
  groupFilter.value = 'all'
}

function onStats(value: ShowroomModelStats | null): void {
  stats.value = value
}

async function toggleFullscreen(): Promise<void> {
  const element = stageShell.value
  if (!element) return
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await element.requestFullscreen()
  } catch (cause) {
    console.warn('[showroom] 全屏不可用', cause)
  }
}

function syncFullscreen(): void {
  isFullscreen.value = !!stageShell.value && document.fullscreenElement === stageShell.value
}

function onKeydown(event: KeyboardEvent): void {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
  const target = event.target as HTMLElement | null
  if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return
  if (event.key === 'ArrowLeft') {
    event.preventDefault()
    step(-1)
  } else if (event.key === 'ArrowRight') {
    event.preventDefault()
    step(1)
  }
}

watch(
  filtered,
  (list) => {
    if (!list.length) return
    if (!list.some((exhibit) => exhibit.id === selectedId.value)) select(list[0].id)
  },
  { flush: 'post' }
)

watch(
  () => route.query.model,
  (raw) => {
    const value = Array.isArray(raw) ? raw[0] : raw
    if (typeof value !== 'string' || value === selectedId.value) return
    if (!SHOWROOM_EXHIBITS.some((exhibit) => exhibit.id === value)) return
    selectedId.value = value
    stats.value = null
    wireframe.value = false
    void nextTick(() => scrollActiveIntoView())
  }
)

watch(selectedId, () => {
  void nextTick(() => scrollActiveIntoView())
})

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  document.addEventListener('fullscreenchange', syncFullscreen)
  void nextTick(() => scrollActiveIntoView())
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  document.removeEventListener('fullscreenchange', syncFullscreen)
})
</script>

<template>
  <main class="hall" :style="{ '--hall-accent': accent }">
    <div class="hall-backdrop" aria-hidden="true" />

    <header class="hall-head">
      <div class="hall-heading">
        <span class="hall-eyebrow">{{ t('hall.eyebrow') }}</span>
        <h1>{{ t('hall.title') }}</h1>
        <p>{{ t('hall.subtitle') }}</p>
      </div>
      <div class="hall-totals">
        <div class="total-item is-primary">
          <strong>{{ SHOWROOM_EXHIBITS.length }}</strong>
          <small>{{ t('hall.unit') }}</small>
        </div>
        <div v-for="section in SHOWROOM_SECTIONS" :key="section.id" class="total-item" :style="{ '--total-accent': section.accent }">
          <strong>{{ sectionCounts[section.id] }}</strong>
          <small>{{ txt(section.label) }}</small>
        </div>
      </div>
    </header>

    <section class="hall-controls">
      <div class="filter-row">
        <div class="chip-group" role="group">
          <button
            type="button"
            class="chip"
            :class="{ 'is-active': sectionFilter === 'all' }"
            @click="setSection('all')"
          >
            {{ t('hall.all') }}
            <span>{{ SHOWROOM_EXHIBITS.length }}</span>
          </button>
          <button
            v-for="section in SHOWROOM_SECTIONS"
            :key="section.id"
            type="button"
            class="chip"
            :class="{ 'is-active': sectionFilter === section.id }"
            :style="{ '--chip-accent': section.accent }"
            @click="setSection(section.id)"
          >
            {{ txt(section.label) }}
            <span>{{ sectionCounts[section.id] }}</span>
          </button>
        </div>
        <label class="search-box">
          <span class="search-icon" aria-hidden="true">⌕</span>
          <input
            v-model="query"
            type="search"
            :placeholder="t('hall.searchPlaceholder')"
            :aria-label="t('hall.searchPlaceholder')"
          />
          <button v-if="query" type="button" class="search-clear" aria-label="Clear search" @click="query = ''">×</button>
        </label>
      </div>
      <div v-if="groupOptions.length" class="group-chips">
        <button
          type="button"
          class="mini-chip"
          :class="{ 'is-active': groupFilter === 'all' }"
          @click="groupFilter = 'all'"
        >
          {{ t('hall.allTypes') }}
        </button>
        <button
          v-for="group in groupOptions"
          :key="group.id"
          type="button"
          class="mini-chip"
          :class="{ 'is-active': groupFilter === group.id }"
          @click="groupFilter = group.id"
        >
          {{ txt(group.label) }}
        </button>
      </div>
    </section>

    <div class="hall-grid">
      <aside class="collection" :aria-label="t('hall.collection')">
        <header class="collection-head">
          <h2>{{ t('hall.collection') }}</h2>
          <span>{{ filtered.length }} / {{ SHOWROOM_EXHIBITS.length }}</span>
        </header>
        <div ref="listRef" class="collection-list">
          <div v-if="!filtered.length" class="collection-empty">
            <strong>{{ t('hall.searchEmpty') }}</strong>
            <p>{{ t('hall.searchEmptyDesc') }}</p>
            <button type="button" @click="clearFilters">{{ t('hall.clearFilter') }}</button>
          </div>
          <div v-for="group in collectionGroups" :key="group.key" class="collection-group">
            <h3 v-if="group.sectionLabel" class="collection-section-head" :style="{ '--block-accent': group.accent }">
              {{ group.sectionLabel }}
            </h3>
            <span class="group-label">{{ group.label }}</span>
            <button
              v-for="item in group.items"
              :key="item.id"
              type="button"
              class="collection-item"
              :class="[`tone-${item.tone}`, { 'is-active': item.id === selectedId }]"
              :data-id="item.id"
              @click="select(item.id)"
            >
              <span class="item-index">{{ pad(overallIndex.get(item.id) ?? 0) }}</span>
              <span class="item-text">
                <strong>{{ txt(item.name) }}</strong>
                <small>{{ txt(item.type) }}</small>
              </span>
              <span class="item-dot" aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>

      <section ref="stageShell" class="stage-shell" :class="{ 'is-fullscreen': isFullscreen }">
        <ShowroomStage
          ref="stageRef"
          :exhibit="current"
          :accent="accent"
          :auto-rotate="autoRotate"
          :wireframe="wireframe"
          @stats="onStats"
        />

        <div class="stage-tools">
          <button type="button" class="tool-btn" :class="{ 'is-on': autoRotate }" :aria-pressed="autoRotate" @click="autoRotate = !autoRotate">
            {{ t('hall.toolAuto') }}
          </button>
          <button type="button" class="tool-btn" :class="{ 'is-on': wireframe }" :aria-pressed="wireframe" @click="wireframe = !wireframe">
            {{ t('hall.toolWire') }}
          </button>
          <button type="button" class="tool-btn" @click="stageRef?.resetView()">
            {{ t('hall.toolReset') }}
          </button>
          <button v-if="fullscreenSupported" type="button" class="tool-btn" :class="{ 'is-on': isFullscreen }" @click="toggleFullscreen">
            {{ isFullscreen ? t('hall.toolExitFull') : t('hall.toolFull') }}
          </button>
        </div>

        <template v-if="current">
          <button type="button" class="stage-nav is-prev" :aria-label="t('hall.prev')" @click="step(-1)">‹</button>
          <button type="button" class="stage-nav is-next" :aria-label="t('hall.next')" @click="step(1)">›</button>
          <div class="stage-hud">
            <div class="hud-main">
              <span class="hud-index">{{ pad(position.index) }} / {{ pad(position.total) }}</span>
              <div class="hud-title">
                <strong>{{ txt(current.name) }}</strong>
                <small>{{ txt(current.type) }}</small>
              </div>
            </div>
            <span class="hud-hint">{{ t('hall.hint') }}</span>
          </div>
        </template>
      </section>

      <aside v-if="current" class="info">
        <div class="info-scroll">
          <div class="info-tags">
            <span class="side-tag" :class="`tone-${current.tone}`">{{ txt(current.sideTag) }}</span>
            <span class="type-tag">{{ txt(current.type) }}</span>
          </div>
          <h2>{{ txt(current.name) }}</h2>
          <p v-if="current.meta" class="info-meta">{{ txt(current.meta) }}</p>
          <p class="info-summary">{{ txt(current.summary) }}</p>

          <div v-if="current.modelNote" class="model-note">
            <span>{{ t('hall.modelNote') }}</span>
            <p>{{ txt(current.modelNote) }}</p>
          </div>

          <section class="info-block">
            <h3>{{ t('hall.specs') }}</h3>
            <dl class="spec-grid">
              <div v-for="(item, index) in current.specs" :key="index">
                <dt>{{ txt(item.label) }}</dt>
                <dd>{{ txt(item.value) }}</dd>
              </div>
            </dl>
          </section>

          <section class="info-block">
            <h3>{{ t('hall.archive') }}</h3>
            <dl class="stat-grid">
              <div>
                <dt>{{ t('hall.triangles') }}</dt>
                <dd>{{ stats ? formatNum(stats.triangles) : '—' }}</dd>
              </div>
              <div>
                <dt>{{ t('hall.meshes') }}</dt>
                <dd>{{ stats ? formatNum(stats.meshes) : '—' }}</dd>
              </div>
              <div>
                <dt>{{ t('hall.materials') }}</dt>
                <dd>{{ stats ? formatNum(stats.materials) : '—' }}</dd>
              </div>
              <div>
                <dt>{{ t('hall.textures') }}</dt>
                <dd>{{ stats ? formatNum(stats.textures) : '—' }}</dd>
              </div>
            </dl>
            <p class="file-line">
              <span>{{ t('hall.file') }}</span>
              <code>{{ txt(current.file) }}</code>
            </p>
          </section>

          <RouterLink
            v-if="current.theaterId"
            class="theater-link"
            :to="{ name: 'theater-scene', params: { id: current.theaterId } }"
          >
            <span class="theater-play" aria-hidden="true">▶</span>
            <span class="theater-text">
              <small>{{ t('hall.viewInTheater') }}</small>
              <strong>{{ theaterLabel(current.theaterId) }}</strong>
            </span>
          </RouterLink>

          <p class="license">{{ t('hall.licenseNote') }}</p>
        </div>
      </aside>
    </div>
  </main>
</template>

<style scoped>
.hall {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 86px clamp(14px, 2.4vw, 34px) 16px;
  overflow: hidden;
  background: #05080f;
}
.hall-backdrop {
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  background:
    radial-gradient(ellipse at 50% -10%, color-mix(in srgb, var(--hall-accent) 14%, transparent), transparent 56%),
    radial-gradient(ellipse at 82% 40%, rgba(42, 88, 160, .16), transparent 52%),
    linear-gradient(180deg, #070c16 0%, #05080f 62%);
  transition: background .5s;
}
.hall > *:not(.hall-backdrop) { position: relative; z-index: 1; }

.hall-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
  flex-shrink: 0;
}
.hall-eyebrow {
  color: var(--hall-accent);
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: .24em;
  transition: color .4s;
}
.hall-heading h1 {
  margin: 6px 0 0;
  color: #f3f8ff;
  font-size: clamp(24px, 2.5vw, 34px);
  font-weight: 600;
  letter-spacing: .12em;
  line-height: 1.15;
}
.hall-heading p {
  margin: 6px 0 0;
  color: #8799b1;
  font-size: 12.5px;
  line-height: 1.6;
}
.hall-totals {
  display: flex;
  align-items: stretch;
  gap: 8px;
  flex-shrink: 0;
}
.total-item {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 1px;
  min-width: 78px;
  padding: 7px 12px;
  border: 1px solid rgba(120, 155, 200, .14);
  border-radius: 11px;
  background: rgba(10, 15, 26, .55);
}
.total-item strong {
  color: #eef5ff;
  font-size: 19px;
  font-weight: 600;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
}
.total-item small {
  color: #7d90a9;
  font-size: 10px;
  letter-spacing: .05em;
  white-space: nowrap;
}
.total-item.is-primary { border-color: color-mix(in srgb, var(--hall-accent) 42%, transparent); }
.total-item.is-primary strong { color: var(--hall-accent); }
.total-item + .total-item strong { color: var(--total-accent, #eef5ff); }

.hall-controls {
  display: flex;
  flex-direction: column;
  gap: 7px;
  flex-shrink: 0;
}
.filter-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.chip-group {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
}
.chip, .mini-chip {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 6px 13px;
  border: 1px solid rgba(120, 155, 200, .18);
  border-radius: 999px;
  background: rgba(9, 14, 24, .62);
  color: #9fb0c7;
  font-size: 12px;
  line-height: 1.3;
  transition: color .2s, border-color .2s, background .2s;
}
.chip span {
  color: #7286a0;
  font-size: 10.5px;
  font-variant-numeric: tabular-nums;
}
.chip:hover, .mini-chip:hover { color: #e8f1ff; border-color: rgba(140, 185, 240, .45); }
.chip.is-active {
  border-color: color-mix(in srgb, var(--chip-accent, var(--hall-accent)) 68%, transparent);
  background: color-mix(in srgb, var(--chip-accent, var(--hall-accent)) 18%, rgba(9, 14, 24, .7));
  color: #f4f9ff;
}
.chip.is-active span { color: var(--chip-accent, var(--hall-accent)); }
.group-chips {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.mini-chip {
  padding: 4px 11px;
  font-size: 11px;
}
.mini-chip.is-active {
  border-color: color-mix(in srgb, var(--hall-accent) 62%, transparent);
  background: color-mix(in srgb, var(--hall-accent) 16%, rgba(9, 14, 24, .7));
  color: #f3f9ff;
}
.search-box {
  position: relative;
  display: flex;
  align-items: center;
  width: min(290px, 100%);
  flex: 0 1 290px;
}
.search-icon {
  position: absolute;
  left: 12px;
  color: #6f83a0;
  font-size: 14px;
  pointer-events: none;
}
.search-box input {
  width: 100%;
  padding: 7px 30px 7px 32px;
  border: 1px solid rgba(120, 155, 200, .18);
  border-radius: 999px;
  outline: none;
  background: rgba(9, 14, 24, .62);
  color: #e8f1ff;
  font-size: 12px;
  transition: border-color .2s;
}
.search-box input::placeholder { color: #65788f; }
.search-box input:focus { border-color: color-mix(in srgb, var(--hall-accent) 55%, transparent); }
.search-box input::-webkit-search-cancel-button { display: none; }
.search-clear {
  position: absolute;
  right: 6px;
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: transparent;
  color: #93a6bf;
  font-size: 15px;
  line-height: 1;
}
.search-clear:hover { background: rgba(120, 155, 200, .16); color: #fff; }

.hall-grid {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 272px minmax(0, 1fr) 340px;
  grid-template-areas: 'collection stage info';
  gap: 12px;
}
@media (max-width: 1360px) {
  .hall-grid { grid-template-columns: 246px minmax(0, 1fr) 312px; }
}

.collection {
  grid-area: collection;
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: rgba(8, 12, 21, .72);
  -webkit-backdrop-filter: blur(10px);
  backdrop-filter: blur(10px);
}
.collection-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  flex-shrink: 0;
  padding: 12px 14px 10px;
  border-bottom: 1px solid rgba(120, 155, 200, .1);
}
.collection-head h2 {
  margin: 0;
  color: #dbe7f7;
  font-size: 12.5px;
  font-weight: 600;
  letter-spacing: .14em;
}
.collection-head span {
  color: #6d8099;
  font-size: 10.5px;
  font-variant-numeric: tabular-nums;
}
.collection-list {
  position: relative;
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 6px 8px 12px;
  scrollbar-width: thin;
  scrollbar-color: rgba(110, 145, 190, .35) transparent;
}
.collection-list::-webkit-scrollbar { width: 5px; }
.collection-list::-webkit-scrollbar-thumb { border-radius: 999px; background: rgba(110, 145, 190, .32); }
.collection-group { display: flex; flex-direction: column; gap: 3px; }
.collection-section-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 12px 6px 4px;
  color: #cfdcee;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: .16em;
}
.collection-section-head::before {
  content: '';
  width: 3px;
  height: 11px;
  border-radius: 2px;
  background: var(--block-accent, var(--hall-accent));
  box-shadow: 0 0 10px var(--block-accent, var(--hall-accent));
}
.group-label {
  margin: 8px 6px 3px;
  color: #64778f;
  font-size: 10px;
  letter-spacing: .12em;
}
.collection-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 9px;
  width: 100%;
  padding: 7px 9px;
  border: 1px solid transparent;
  border-radius: 9px;
  background: transparent;
  text-align: left;
  color: inherit;
  transition: background .18s, border-color .18s;
  --tone: #7fb8ff;
}
.collection-item.tone-ijn { --tone: #ff9c8c; }
.collection-item.tone-aero { --tone: #8fd0ff; }
.collection-item.tone-concept { --tone: #f5c26b; }
.collection-item:hover { background: rgba(120, 155, 200, .09); }
.collection-item.is-active {
  border-color: color-mix(in srgb, var(--tone) 46%, transparent);
  background: color-mix(in srgb, var(--tone) 13%, rgba(12, 18, 30, .6));
}
.item-index {
  flex-shrink: 0;
  width: 20px;
  color: #5e7189;
  font-size: 10px;
  font-variant-numeric: tabular-nums;
  letter-spacing: .02em;
}
.collection-item.is-active .item-index { color: var(--tone); }
.item-text {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
  flex: 1;
}
.item-text strong {
  overflow: hidden;
  color: #ccdaec;
  font-size: 12.5px;
  font-weight: 500;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.collection-item.is-active .item-text strong { color: #ffffff; }
.item-text small {
  overflow: hidden;
  color: #677b93;
  font-size: 10px;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.item-dot {
  flex-shrink: 0;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--tone);
  opacity: .45;
}
.collection-item.is-active .item-dot {
  opacity: 1;
  box-shadow: 0 0 8px var(--tone);
}
.collection-empty {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 5px;
  padding: 22px 12px;
}
.collection-empty strong { color: #d5e2f4; font-size: 13px; font-weight: 600; }
.collection-empty p { margin: 0; color: #7b8ea6; font-size: 11.5px; line-height: 1.6; }
.collection-empty button {
  margin-top: 6px;
  padding: 5px 13px;
  border: 1px solid rgba(126, 186, 255, .36);
  border-radius: 999px;
  background: rgba(77, 163, 255, .12);
  color: #cfe4ff;
  font-size: 11.5px;
}
.collection-empty button:hover { border-color: var(--accent); }

.stage-shell {
  grid-area: stage;
  position: relative;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background:
    radial-gradient(ellipse at 50% 40%, color-mix(in srgb, var(--hall-accent) 15%, transparent), transparent 62%),
    radial-gradient(ellipse at 50% 105%, rgba(16, 26, 44, .55), transparent 70%),
    linear-gradient(180deg, #0a1120 0%, #05080f 100%);
  transition: background .4s;
}
.stage-shell.is-fullscreen {
  border: none;
  border-radius: 0;
  background:
    radial-gradient(ellipse at 50% 40%, color-mix(in srgb, var(--hall-accent) 16%, transparent), transparent 62%),
    linear-gradient(180deg, #0a1120 0%, #04060c 100%);
}
.stage-tools {
  position: absolute;
  top: 10px;
  right: 10px;
  z-index: 4;
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 6px;
  max-width: calc(100% - 20px);
}
.tool-btn {
  padding: 5px 11px;
  border: 1px solid rgba(130, 165, 210, .22);
  border-radius: 999px;
  background: rgba(6, 10, 18, .62);
  color: #a9bbd2;
  font-size: 11px;
  line-height: 1.35;
  -webkit-backdrop-filter: blur(8px);
  backdrop-filter: blur(8px);
  transition: color .2s, border-color .2s, background .2s;
}
.tool-btn:hover { color: #f0f7ff; border-color: rgba(150, 195, 250, .5); }
.tool-btn.is-on {
  border-color: color-mix(in srgb, var(--hall-accent) 62%, transparent);
  background: color-mix(in srgb, var(--hall-accent) 20%, rgba(6, 10, 18, .7));
  color: #ffffff;
}
.stage-nav {
  position: absolute;
  top: 50%;
  z-index: 4;
  display: grid;
  place-items: center;
  width: 36px;
  height: 52px;
  margin-top: -26px;
  border: 1px solid rgba(130, 165, 210, .2);
  border-radius: 999px;
  background: rgba(6, 10, 18, .48);
  color: #cfdff5;
  font-size: 24px;
  line-height: 1;
  -webkit-backdrop-filter: blur(6px);
  backdrop-filter: blur(6px);
  transition: background .2s, border-color .2s, color .2s;
}
.stage-nav:hover {
  border-color: color-mix(in srgb, var(--hall-accent) 60%, transparent);
  background: rgba(10, 16, 28, .78);
  color: #fff;
}
.stage-nav.is-prev { left: 10px; }
.stage-nav.is-next { right: 10px; }
.stage-hud {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 3;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  padding: 34px 58px 12px 16px;
  background: linear-gradient(0deg, rgba(4, 7, 13, .9), rgba(4, 7, 13, .4) 62%, transparent);
  pointer-events: none;
}
.hud-main {
  display: flex;
  align-items: baseline;
  gap: 10px;
  min-width: 0;
}
.hud-index {
  flex-shrink: 0;
  color: var(--hall-accent);
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  letter-spacing: .08em;
}
.hud-title {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.hud-title strong {
  overflow: hidden;
  color: #f2f8ff;
  font-size: 15px;
  font-weight: 600;
  letter-spacing: .04em;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.hud-title small {
  overflow: hidden;
  color: #94a8c1;
  font-size: 11px;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.hud-hint {
  flex-shrink: 0;
  color: #6f839d;
  font-size: 10.5px;
  letter-spacing: .03em;
  white-space: nowrap;
}

.info {
  grid-area: info;
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: rgba(8, 12, 21, .72);
  -webkit-backdrop-filter: blur(10px);
  backdrop-filter: blur(10px);
}
.info-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 15px 16px 16px;
  scrollbar-width: thin;
  scrollbar-color: rgba(110, 145, 190, .35) transparent;
}
.info-scroll::-webkit-scrollbar { width: 5px; }
.info-scroll::-webkit-scrollbar-thumb { border-radius: 999px; background: rgba(110, 145, 190, .32); }
.info-tags {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.side-tag {
  padding: 3px 8px;
  border: 1px solid rgba(126, 160, 205, .32);
  border-radius: 5px;
  color: #b6c8e0;
  font-size: 9.5px;
  font-weight: 600;
  letter-spacing: .12em;
  --tag-color: #7fb8ff;
}
.side-tag.tone-us { color: #a9d0ff; border-color: rgba(127, 184, 255, .45); background: rgba(127, 184, 255, .08); }
.side-tag.tone-ijn { color: #ffb3a6; border-color: rgba(255, 156, 140, .45); background: rgba(255, 156, 140, .08); }
.side-tag.tone-aero { color: #a8d6ff; border-color: rgba(143, 208, 255, .45); background: rgba(143, 208, 255, .08); }
.side-tag.tone-concept { color: #f7d08f; border-color: rgba(245, 194, 107, .45); background: rgba(245, 194, 107, .08); }
.type-tag {
  color: #879ab3;
  font-size: 11px;
  line-height: 1.5;
}
.info h2 {
  margin: 10px 0 0;
  color: #f4f9ff;
  font-size: 20px;
  font-weight: 600;
  letter-spacing: .03em;
  line-height: 1.3;
}
.info-meta {
  margin: 6px 0 0;
  color: var(--hall-accent);
  font-size: 11px;
  line-height: 1.55;
  letter-spacing: .02em;
}
.info-summary {
  margin: 11px 0 0;
  color: #b3c3d8;
  font-size: 12.5px;
  line-height: 1.75;
}
.model-note {
  margin-top: 12px;
  padding: 9px 11px;
  border: 1px solid rgba(130, 165, 210, .18);
  border-radius: 9px;
  background: rgba(13, 20, 33, .6);
}
.model-note span {
  display: block;
  margin-bottom: 3px;
  color: #8599b3;
  font-size: 10px;
  font-weight: 600;
  letter-spacing: .12em;
}
.model-note p {
  margin: 0;
  color: #a9bcd4;
  font-size: 11.5px;
  line-height: 1.65;
}
.info-block {
  margin-top: 15px;
  padding-top: 13px;
  border-top: 1px solid rgba(120, 155, 200, .1);
}
.info-block h3 {
  margin: 0 0 9px;
  color: #90a4be;
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: .18em;
}
.spec-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin: 0;
}
.spec-grid > div {
  padding: 7px 9px;
  border: 1px solid rgba(120, 155, 200, .1);
  border-radius: 8px;
  background: rgba(11, 17, 28, .55);
}
.spec-grid dt {
  color: #70849d;
  font-size: 9.5px;
  letter-spacing: .04em;
}
.spec-grid dd {
  margin: 3px 0 0;
  color: #d8e5f5;
  font-size: 12px;
  line-height: 1.45;
  word-break: break-word;
}
.stat-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 6px;
  margin: 0;
}
.stat-grid > div {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 7px 6px;
  border: 1px solid rgba(120, 155, 200, .1);
  border-radius: 8px;
  background: rgba(11, 17, 28, .55);
  text-align: center;
}
.stat-grid dt {
  color: #70849d;
  font-size: 9px;
  letter-spacing: .02em;
}
.stat-grid dd {
  margin: 0;
  color: #e4eefb;
  font-size: 11.5px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  word-break: break-word;
}
.file-line {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin: 9px 0 0;
  font-size: 10.5px;
}
.file-line span { flex-shrink: 0; color: #70849d; }
.file-line code {
  min-width: 0;
  color: #9fb4ce;
  font-family: 'Cascadia Mono', 'Consolas', monospace;
  font-size: 10.5px;
  word-break: break-all;
}
.theater-link {
  display: flex;
  align-items: center;
  gap: 11px;
  margin-top: 15px;
  padding: 10px 12px;
  border: 1px solid color-mix(in srgb, var(--hall-accent) 34%, transparent);
  border-radius: 11px;
  background: color-mix(in srgb, var(--hall-accent) 9%, rgba(11, 17, 28, .6));
  transition: border-color .2s, background .2s, transform .2s;
}
.theater-link:hover {
  border-color: color-mix(in srgb, var(--hall-accent) 70%, transparent);
  background: color-mix(in srgb, var(--hall-accent) 15%, rgba(11, 17, 28, .6));
  transform: translateY(-1px);
}
.theater-play {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 32px;
  height: 32px;
  padding-left: 2px;
  border-radius: 50%;
  background: color-mix(in srgb, var(--hall-accent) 26%, rgba(6, 10, 18, .6));
  color: #fff;
  font-size: 10px;
}
.theater-text {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}
.theater-text small {
  color: #889cb6;
  font-size: 10px;
  letter-spacing: .08em;
}
.theater-text strong {
  color: #eaf3ff;
  font-size: 12.5px;
  font-weight: 600;
  letter-spacing: .03em;
}
.license {
  margin: 14px 0 0;
  color: #5d7089;
  font-size: 10px;
  line-height: 1.6;
}

@media (max-width: 1080px) {
  .hall {
    overflow-y: auto;
    padding-bottom: 26px;
  }
  .hall-head { align-items: flex-start; }
  .hall-totals { display: none; }
  .hall-grid {
    display: flex;
    flex-direction: column;
    gap: 12px;
    flex: none;
  }
  .stage-shell {
    order: 1;
    height: min(58vh, 520px);
    min-height: 300px;
    flex-shrink: 0;
  }
  .info {
    order: 2;
    overflow: visible;
  }
  .info-scroll {
    overflow: visible;
    padding: 15px 16px 16px;
  }
  .collection {
    order: 3;
  }
  .collection-list {
    max-height: 300px;
  }
}

@media (max-width: 700px) {
  .hall {
    gap: 9px;
    padding: 66px 12px 22px;
  }
  .hall-heading h1 { font-size: 23px; letter-spacing: .1em; }
  .hall-heading p { font-size: 11.5px; }
  .filter-row { align-items: stretch; }
  .chip-group { gap: 5px; }
  .chip { padding: 5px 10px; font-size: 11.5px; gap: 5px; }
  .search-box { flex: 1 1 100%; width: 100%; }
  .stage-shell {
    height: 54vh;
    min-height: 290px;
  }
  .stage-tools { top: 8px; right: 8px; gap: 5px; }
  .tool-btn { padding: 4px 9px; font-size: 10.5px; }
  .stage-nav { width: 30px; height: 44px; margin-top: -22px; font-size: 20px; }
  .stage-nav.is-prev { left: 6px; }
  .stage-nav.is-next { right: 6px; }
  .stage-hud { padding: 28px 10px 9px; }
  .hud-hint { display: none; }
  .hud-title strong { font-size: 13.5px; }
  .hud-title small { font-size: 10px; }
  .info h2 { font-size: 18px; }
  .collection-list { max-height: 280px; }
}
</style>
