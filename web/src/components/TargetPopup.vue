<script setup lang="ts">
import { computed } from 'vue'
import type * as THREE from 'three'
import { locale, t } from '@/i18n'
import { packText, type TargetInfo } from '@/packs'
import ModelPreview from '@/components/ModelPreview.vue'

/**
 * 暂停点选目标小窗：显示阵营、类型、名称、简介与参数，并附该目标的 3D 模型预览。
 * 未选中目标时显示暂停点选提示。
 */
const props = defineProps<{
  info?: { id: string; spec: TargetInfo } | null
  model?: () => THREE.Object3D | Promise<THREE.Object3D>
  hint?: boolean
}>()
const emit = defineEmits<{ close: [] }>()

const view = computed(() => {
  void locale.value
  const raw = props.info?.spec
  if (!raw) return null
  return {
    faction: raw.faction,
    sideTag: packText(raw.sideTag),
    name: packText(raw.name),
    type: packText(raw.type),
    meta: packText(raw.meta),
    summary: packText(raw.summary),
    specs: (raw.specs ?? []).map((item) => ({ label: packText(item.label), value: packText(item.value) }))
  }
})
</script>

<template>
  <aside v-if="view" class="target-popup oe-panel" :class="`tone-${view.faction}`" aria-live="polite">
    <header class="target-head">
      <span v-if="view.sideTag" class="target-side">{{ view.sideTag }}</span>
      <span class="target-type">{{ view.type }}</span>
      <button type="button" class="target-close" :aria-label="t('theater.pickClose')" @click="emit('close')">×</button>
    </header>
    <div v-if="model" class="target-model">
      <ModelPreview :builder="model" motion="rotate" />
    </div>
    <div class="target-body">
      <h2 class="target-name">{{ view.name }}</h2>
      <p v-if="view.meta" class="target-meta">{{ view.meta }}</p>
      <p class="target-summary">{{ view.summary }}</p>
      <dl v-if="view.specs.length" class="target-specs">
        <div v-for="item in view.specs" :key="item.label">
          <dt>{{ item.label }}</dt>
          <dd>{{ item.value }}</dd>
        </div>
      </dl>
    </div>
  </aside>
  <div v-else-if="hint" class="pick-hint" role="status">
    <span class="pick-dot" aria-hidden="true" />{{ t('theater.pickHint') }}
  </div>
</template>

<style scoped>
.target-popup {
  position: absolute;
  top: 112px;
  left: 18px;
  z-index: 26;
  width: min(336px, calc(100% - 36px));
  max-height: calc(100% - 230px);
  overflow-y: auto;
  padding: 12px 14px 14px;
  color: #eef3fb;
  animation: target-in .22s ease;
}
@keyframes target-in {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: none; }
}
.target-popup.tone-us { border-color: rgba(126, 176, 255, .42); }
.target-popup.tone-ijn { border-color: rgba(255, 138, 124, .42); }
.target-popup.tone-neutral { border-color: rgba(217, 164, 91, .45); }
.target-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}
.target-side {
  flex: none;
  padding: 2px 7px;
  border-radius: 4px;
  font-size: 9px;
  font-weight: 600;
  letter-spacing: 1.2px;
}
.tone-us .target-side { background: rgba(70, 130, 220, .24); color: #9cc6ff; }
.tone-ijn .target-side { background: rgba(210, 80, 70, .24); color: #ffb0a4; }
.tone-neutral .target-side { background: rgba(217, 164, 91, .22); color: #f0c98a; }
.target-type {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  color: #c9d6ea;
  font-size: 11px;
  letter-spacing: .4px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.target-close {
  flex: none;
  width: 24px;
  height: 24px;
  margin: -4px -6px -4px 0;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: #9fb0c8;
  font-size: 18px;
  line-height: 1;
  cursor: pointer;
}
.target-close:hover { background: rgba(255, 255, 255, .08); color: #fff; }
.target-model {
  height: 128px;
  margin: 2px 0 8px;
  overflow: hidden;
  border: 1px solid rgba(140, 170, 210, .12);
  border-radius: 8px;
  background: radial-gradient(circle at 50% 45%, rgba(56, 80, 120, .38), rgba(6, 10, 18, .2));
}
.target-name {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  line-height: 1.3;
  letter-spacing: .3px;
}
.target-meta {
  margin: 4px 0 0;
  color: #d9a45b;
  font-size: 11px;
  line-height: 1.5;
}
.target-summary {
  margin: 9px 0 0;
  color: #d8e1ee;
  font-size: 12.5px;
  line-height: 1.65;
}
.target-specs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px 12px;
  margin: 11px 0 0;
  padding: 9px 0 0;
  border-top: 1px solid rgba(140, 170, 210, .14);
}
.target-specs div { min-width: 0; }
.target-specs dt {
  color: #8597b2;
  font-size: 10px;
  letter-spacing: .4px;
}
.target-specs dd {
  margin: 2px 0 0;
  color: #f1f5fb;
  font-size: 12px;
  line-height: 1.4;
  word-break: break-word;
}
.pick-hint {
  position: absolute;
  top: 112px;
  left: 18px;
  z-index: 26;
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 8px 13px;
  border: 1px solid rgba(217, 164, 91, .32);
  border-radius: 999px;
  background: rgba(8, 12, 20, .72);
  backdrop-filter: blur(8px);
  color: #e6dcc8;
  font-size: 12px;
  pointer-events: none;
  animation: target-in .3s ease;
}
.pick-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #d9a45b;
  box-shadow: 0 0 0 3px rgba(217, 164, 91, .18);
}
@media (max-width: 700px) {
  .target-popup {
    top: 86px;
    right: 10px;
    left: 10px;
    width: auto;
    max-height: 46vh;
    padding: 10px 12px 12px;
  }
  .target-model { height: 92px; }
  .target-name { font-size: 16px; }
  .target-summary { font-size: 12px; line-height: 1.55; }
  .pick-hint {
    top: 86px;
    right: 12px;
    left: 12px;
    justify-content: center;
    padding: 7px 11px;
    font-size: 11px;
    white-space: normal;
  }
}
</style>
