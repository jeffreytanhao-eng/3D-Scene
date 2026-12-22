import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import './styles/global.scss'
import { initLocale } from './i18n'

// 发布新版本后旧页面持有旧入口时按需加载的分包会 404，自动刷新一次恢复。
function recoverStaleChunk(): void {
  const key = 'scenario3d-stale-chunk-reload'
  try {
    const last = Number(sessionStorage.getItem(key) || 0)
    if (Date.now() - last < 15000) return
    sessionStorage.setItem(key, String(Date.now()))
  } catch {
    return
  }
  window.location.reload()
}

window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault()
  recoverStaleChunk()
})

router.onError((error) => {
  const message = String(error?.message || error)
  if (/Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i.test(message)) {
    recoverStaleChunk()
  }
})

const app = createApp(App)
app.use(router)
initLocale()
app.mount('#app')
