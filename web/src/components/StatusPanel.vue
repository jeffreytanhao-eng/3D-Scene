<script setup lang="ts">
import { t } from '@/i18n'

const props = withDefaults(
  defineProps<{
    type: 'loading' | 'error' | 'empty'
    title?: string
    description?: string
    embedded?: boolean
  }>(),
  { title: '', description: '', embedded: false }
)

const emit = defineEmits<{ retry: [] }>()
</script>

<template>
  <div class="status-wrap" :class="[`is-${props.type}`, { 'is-embedded': props.embedded }]">
    <div
      class="status-card oe-panel"
      :role="props.type === 'error' ? 'alert' : 'status'"
      :aria-live="props.type === 'error' ? 'assertive' : 'polite'"
    >
      <div v-if="props.type === 'loading'" class="skeleton" aria-hidden="true">
        <span class="skeleton-orbit" />
        <span class="skeleton-line wide" />
        <span class="skeleton-line" />
      </div>
      <span v-else class="status-symbol" aria-hidden="true">{{ props.type === 'error' ? '!' : '—' }}</span>
      <h2>{{ props.title || t(`status.${props.type}`) }}</h2>
      <p class="oe-dim">
        {{ props.description || t(`status.${props.type}Description`) }}
      </p>
      <button v-if="props.type === 'error'" type="button" @click="emit('retry')">
        {{ t('common.retry') }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.status-wrap {
  position: absolute;
  inset: 0;
  z-index: 30;
  display: grid;
  place-items: center;
  padding: 80px 20px;
  background: radial-gradient(circle at 50% 45%, rgba(20, 39, 68, 0.38), rgba(5, 7, 13, 0.88));
}
.status-wrap.is-embedded {
  position: relative;
  inset: auto;
  padding: 24px 0;
  background: none;
}
.status-card {
  width: min(360px, 100%);
  padding: 28px;
  text-align: center;
}
.status-card h2 {
  margin: 14px 0 8px;
  font-size: 18px;
  font-weight: 600;
}
.status-card p {
  margin: 0;
  font-size: 13px;
  line-height: 1.7;
}
.status-card button {
  margin-top: 20px;
  padding: 8px 22px;
  border: 1px solid var(--accent);
  border-radius: 999px;
  background: rgba(77, 163, 255, 0.12);
  color: var(--text);
}
.status-symbol {
  display: inline-grid;
  place-items: center;
  width: 38px;
  height: 38px;
  border: 1px solid var(--border);
  border-radius: 50%;
  color: var(--accent);
  font-size: 20px;
}
.is-error .status-symbol {
  color: var(--danger);
  border-color: rgba(255, 93, 93, 0.4);
}
.skeleton {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}
.skeleton-orbit {
  width: 64px;
  height: 64px;
  margin-bottom: 6px;
  border: 1px solid rgba(77, 163, 255, 0.2);
  border-top-color: var(--accent);
  border-radius: 50%;
  animation: spin 1.2s linear infinite;
}
.skeleton-line {
  width: 58%;
  height: 8px;
  border-radius: 999px;
  background: linear-gradient(90deg, rgba(255,255,255,0.04), rgba(255,255,255,0.12), rgba(255,255,255,0.04));
  background-size: 200% 100%;
  animation: shimmer 1.6s ease infinite;
}
.skeleton-line.wide {
  width: 82%;
}
@keyframes spin {
  to { transform: rotate(360deg); }
}
@keyframes shimmer {
  to { background-position: -200% 0; }
}
@media (prefers-reduced-motion: reduce) {
  .skeleton-orbit,
  .skeleton-line {
    animation: none;
  }
}
</style>
