<script setup lang="ts">
import { t } from '@/i18n'

/** 侧边卡片左右翻页箭头：暂停或播放结束后显示 */
defineProps<{ canPrev: boolean; canNext: boolean }>()
const emit = defineEmits<{ prev: []; next: [] }>()
</script>

<template>
  <button
    type="button"
    class="act-arrow prev"
    :disabled="!canPrev"
    :aria-label="t('theater.prevCard')"
    @click="emit('prev')"
  >‹</button>
  <button
    type="button"
    class="act-arrow next"
    :disabled="!canNext"
    :aria-label="t('theater.nextCard')"
    @click="emit('next')"
  >›</button>
</template>

<style scoped>
.act-arrow {
  position: absolute;
  top: 50%;
  z-index: 26;
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  padding: 0;
  border: 1px solid rgba(120, 170, 230, .45);
  border-radius: 50%;
  background: rgba(8, 12, 20, .88);
  color: #cfe2f5;
  font-size: 17px;
  line-height: 1;
  cursor: pointer;
  transform: translateY(-50%);
}
.act-arrow:hover:not(:disabled) { border-color: var(--accent); color: #fff; }
.act-arrow:disabled { opacity: .3; cursor: default; }
.act-arrow.prev { left: -13px; }
.act-arrow.next { right: -13px; }
@media (max-width: 700px) {
  .act-arrow { width: 26px; height: 26px; font-size: 15px; }
  .act-arrow.prev { left: -8px; }
  .act-arrow.next { right: -8px; }
}
</style>
