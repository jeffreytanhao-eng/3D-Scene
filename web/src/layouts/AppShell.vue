<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { t, locale, toggleLocale } from '@/i18n'
import Watermark from '@/components/Watermark.vue'
import MusicToggle from '@/components/MusicToggle.vue'
import { musicEnabled, setMusicEnabled } from '@/audio/musicPlayer'

const route = useRoute()
const immersive = computed(() => route.name === 'theater-scene')

let musicArmCleanup: (() => void) | undefined

/**
 * 页面打开即默认尝试开启背景音乐。
 * 被浏览器的自动播放策略拦截时，持续监听首次交互并重试，
 * 直到真正开始播放或用户手动开启成功为止。
 */
function armAutoMusic(): void {
  const gestureEvents = ['pointerdown', 'touchstart', 'click', 'keydown', 'wheel'] as const
  let cleaned = false
  let poll = 0
  const cleanup = (): void => {
    if (cleaned) return
    cleaned = true
    for (const name of gestureEvents) window.removeEventListener(name, onGesture, true)
    window.clearInterval(poll)
    musicArmCleanup = undefined
  }
  const tryPlay = (): void => {
    if (cleaned) return
    void setMusicEnabled(true).then((ok) => { if (ok) cleanup() })
  }
  const onGesture = (event: Event): void => {
    if (cleaned) return
    const target = event.target instanceof Element ? event.target : null
    if (target?.closest('.music-toggle')) return
    tryPlay()
  }
  musicArmCleanup = cleanup
  for (const name of gestureEvents) window.addEventListener(name, onGesture, { capture: true, passive: true })
  poll = window.setInterval(() => { if (musicEnabled.value) cleanup() }, 250)
  tryPlay()
}

onMounted(() => {
  armAutoMusic()
})

onBeforeUnmount(() => {
  musicArmCleanup?.()
})
</script>

<template>
  <div class="app-shell">
    <header v-if="!immersive" class="topbar">
      <RouterLink to="/" class="brand" :aria-label="t('app.title')">
        <span class="brand-mark">3D</span>
        <span class="brand-text">
          <strong>{{ t('app.titleMain') }}</strong>
          <small>3D MOMENTS</small>
        </span>
      </RouterLink>
      <div class="topbar-actions">
        <nav class="topbar-nav">
          <RouterLink to="/" class="nav-link" :class="{ 'is-active': route.name === 'home' }">{{ t('app.navHome') }}</RouterLink>
          <RouterLink to="/showroom" class="nav-link" :class="{ 'is-active': route.name === 'showroom' }">{{ t('hall.nav') }}</RouterLink>
        </nav>
        <button type="button" class="lang-toggle" :aria-label="locale === 'zh' ? 'Switch to English' : '切换到中文'" @click="toggleLocale">
          {{ locale === 'zh' ? 'EN' : '中' }}
        </button>
      </div>
    </header>
    <RouterView :key="route.path" />
    <MusicToggle />
    <Watermark />
  </div>
</template>

<style scoped>
.app-shell { position: relative; width: 100%; height: 100%; overflow: hidden; }
.topbar {
  position: fixed;
  top: 0;
  right: 0;
  left: 0;
  z-index: 40;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px clamp(18px, 4vw, 56px);
  pointer-events: none;
  border-bottom: 1px solid rgba(120, 155, 200, .08);
  background: linear-gradient(180deg, rgba(5, 7, 13, .94), rgba(5, 7, 13, .72));
  -webkit-backdrop-filter: blur(14px);
  backdrop-filter: blur(14px);
}
.topbar > * { pointer-events: auto; }
.brand { display: inline-flex; align-items: center; gap: 11px; color: var(--text); }
.brand-mark {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  border: 1px solid rgba(126, 186, 255, .55);
  border-radius: 10px;
  background: linear-gradient(145deg, rgba(77, 163, 255, .24), rgba(15, 26, 44, .85));
  box-shadow: 0 0 22px rgba(77, 163, 255, .18), inset 0 0 12px rgba(77, 163, 255, .12);
  color: #dcebff;
  font-size: 15px;
  font-weight: 700;
  letter-spacing: .5px;
}
.brand-text { display: flex; flex-direction: column; line-height: 1.1; }
.brand-text strong { font-size: 17px; font-weight: 600; letter-spacing: .12em; }
.brand-text small { margin-top: 3px; color: var(--text-dim); font-size: 8px; letter-spacing: .28em; }
.topbar-actions { display: flex; align-items: center; gap: 10px; }
.topbar-nav { display: flex; align-items: center; gap: 6px; }
.nav-link {
  padding: 7px 13px;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: rgba(8, 12, 20, .55);
  color: var(--text-dim);
  font-size: 12px;
  white-space: nowrap;
  transition: color .2s, border-color .2s, background .2s;
}
.nav-link:hover { color: var(--text); border-color: var(--accent); }
.nav-link.is-active {
  border-color: rgba(126, 186, 255, .5);
  background: rgba(77, 163, 255, .14);
  color: #e6f2ff;
}
.lang-toggle {
  min-width: 44px;
  padding: 7px 12px;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: rgba(8, 12, 20, .55);
  color: var(--text-dim);
  font-size: 12px;
  transition: color .2s, border-color .2s;
}
.lang-toggle:hover { color: var(--text); border-color: var(--accent); }
@media (max-width: 700px) {
  .topbar { padding: 12px 14px; }
  .brand-mark { width: 32px; height: 32px; font-size: 13px; border-radius: 8px; }
  .brand-text strong { font-size: 15px; }
  .topbar-actions { gap: 7px; }
  .topbar-nav { gap: 4px; }
  .nav-link { padding: 6px 9px; font-size: 11px; }
  .lang-toggle { min-width: 38px; padding: 6px 8px; font-size: 11px; }
}
</style>
