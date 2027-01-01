<script setup lang="ts">
import { t } from '@/i18n'
import type { DirectorStatus } from '@/director/player'

const props = defineProps<{
  status: DirectorStatus
  step: number
  total: number
  progress: number
  loop: boolean
  continuous: boolean
  canRewind: boolean
}>()
const emit = defineEmits<{ start: []; stop: []; 'replay-prev': []; 'toggle-loop': []; 'toggle-continuous': []; next: [] }>()
</script>

<template>
  <div class="controls oe-panel">
    <RouterLink to="/" class="back">← {{ t('app.backHome') }}</RouterLink>
    <div class="step">
      <span>{{ props.step }} / {{ props.total }}</span>
      <div class="track"><span :style="{ width: `${props.progress * 100}%` }" /></div>
    </div>
    <span v-if="props.status === 'interrupted'" class="state interrupted">{{ t('director.interrupted') }}</span>
    <span v-else-if="props.status === 'ended'" class="state">{{ t('director.ended') }}</span>
    <span v-else-if="props.status === 'playing'" class="state">{{ t('director.playing') }}</span>
    <button v-if="props.status === 'playing'" type="button" class="stop" @click="emit('stop')">{{ t('director.stop') }}</button>
    <div class="actions">
      <button
        type="button"
        class="loop continuous"
        :class="{ active: props.continuous }"
        :aria-pressed="props.continuous"
        @click="emit('toggle-continuous')"
      >{{ t('director.continuous') }}</button>
      <button
        type="button"
        class="loop"
        :class="{ active: props.loop }"
        :aria-pressed="props.loop"
        @click="emit('toggle-loop')"
      >{{ t('director.loop') }}</button>
      <button
        v-if="props.status === 'interrupted'"
        type="button"
        class="replay"
        :disabled="!props.canRewind"
        @click="emit('replay-prev')"
      >{{ t('director.replayPrev') }}</button>
      <button type="button" class="start" @click="emit('start')">{{ t('director.restart') }}</button>
      <button type="button" class="next" @click="emit('next')">{{ t('director.next') }}</button>
    </div>
  </div>
</template>

<style scoped>
.controls {
  position: absolute;
  right: 20px;
  bottom: 48px;
  left: 20px;
  z-index: 30;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 10px 12px;
  background: rgba(8, 12, 20, .88);
}
.back { color: var(--text-dim); font-size: 12px; white-space: nowrap; }
.step { display: flex; align-items: center; gap: 9px; min-width: 140px; }
.step > span { color: var(--text-dim); font-size: 10px; white-space: nowrap; }
.track { width: 100px; height: 3px; overflow: hidden; border-radius: 999px; background: rgba(255,255,255,.1); }
.track span { display: block; height: 100%; background: var(--accent); transition: width .1s linear; }
.state { color: var(--text-dim); font-size: 11px; }
.state.interrupted { color: var(--warn); }
.stop, .start, .loop, .next, .replay {
  padding: 7px 11px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: rgba(255,255,255,.04);
  color: var(--text-dim);
  white-space: nowrap;
  font-size: 11px;
}
.actions { display: flex; align-items: center; gap: 10px; margin-left: auto; }
.start { border-color: rgba(77,163,255,.5); color: var(--text); }
.replay { border-color: rgba(110,231,183,.55); color: #d7ffef; }
.replay:disabled { opacity: .38; cursor: default; }
.loop.active {
  border-color: rgba(77,163,255,.8);
  background: rgba(77,163,255,.16);
  color: var(--text);
}
.continuous.active {
  border-color: rgba(110,231,183,.8);
  background: rgba(110,231,183,.14);
  color: #d7ffef;
}
button:hover, .back:hover { color: var(--text); border-color: var(--accent); }
@media (max-width: 700px) {
  .controls {
    right: 8px;
    bottom: calc(8px + env(safe-area-inset-bottom, 0px));
    left: 8px;
    display: grid;
    grid-template-columns: auto auto 1fr;
    grid-template-areas:
      'back stop actions'
      'step step step';
    align-items: center;
    gap: 4px 6px;
    padding: 6px 8px;
  }
  .back { grid-area: back; padding: 3px 2px; font-size: 10px; }
  .stop { grid-area: stop; }
  .actions { grid-area: actions; justify-content: flex-end; gap: 4px; margin-left: 0; }
  .step { grid-area: step; width: 100%; min-width: 0; gap: 6px; }
  .step > span { font-size: 9px; }
  .track { flex: 1; width: auto; height: 2px; }
  .state { display: none; }
  .stop, .start, .loop, .next, .replay { padding: 4px 6px; border-radius: 6px; font-size: 10px; }
}
</style>
