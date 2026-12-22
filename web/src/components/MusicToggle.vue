<script setup lang="ts">
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import { t } from '@/i18n'
import { musicEnabled, setMusicEnabled } from '@/audio/musicPlayer'

const route = useRoute()
const playing = musicEnabled
const busy = ref(false)

/** 背景音乐开关：页面打开默认开启，此处用于手动静音或重新开启 */
async function toggle(): Promise<void> {
  if (busy.value) return
  busy.value = true
  try {
    await setMusicEnabled(!playing.value)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <button
    type="button"
    class="music-toggle"
    :class="{ playing, immersive: route.name === 'theater-scene' }"
    :aria-pressed="playing"
    :aria-label="playing ? t('audio.mute') : t('audio.play')"
    :title="playing ? t('audio.mute') : t('audio.play')"
    @click="toggle"
  >
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M9 18.5a2.5 2.5 0 1 1-2-2.45V5.2l11-2v11.05a2.5 2.5 0 1 1-2-2.45V6.1L9 7.5v11Z" />
      <path v-if="!playing" class="slash" d="M4 20 20 4" />
    </svg>
  </button>
</template>

<style scoped>
.music-toggle {
  position: fixed;
  right: 18px;
  bottom: 18px;
  z-index: 35;
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border: 1px solid var(--border);
  border-radius: 50%;
  background: rgba(6, 12, 22, .72);
  backdrop-filter: blur(8px);
  color: var(--text-dim);
  transition: color .2s, border-color .2s, transform .2s;
}
.music-toggle:hover { color: var(--text); border-color: var(--accent); transform: scale(1.04); }
.music-toggle.playing { color: var(--accent); border-color: var(--accent); }
.music-toggle svg { width: 18px; height: 18px; fill: currentColor; }
.music-toggle .slash { fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; }
@media (max-width: 640px) {
  .music-toggle { right: 9px; bottom: calc(11px + env(safe-area-inset-bottom, 0px)); z-index: 46; width: 32px; height: 32px; }
  /* 沉浸剧场底部空间留给字幕与播放控制，音乐开关移到右上角 */
  .music-toggle.immersive {
    top: calc(var(--host-top-inset) + 12px);
    right: 12px;
    bottom: auto;
  }
}
</style>
