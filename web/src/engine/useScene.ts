import { onBeforeUnmount, onMounted, ref } from 'vue'
import { createDriver } from './index'
import type { EngineKind, SceneDriver, SceneOptions } from './types'

export type SceneStatus = 'loading' | 'ready' | 'error'

/** 挂载 3D 引擎，并统一管理加载、失败重试与销毁生命周期。 */
export function useScene(kind: EngineKind, options: SceneOptions = {}) {
  const container = ref<HTMLElement | null>(null)
  const status = ref<SceneStatus>('loading')
  const error = ref('')
  let driver: SceneDriver | null = null
  let disposed = false

  async function mount(): Promise<void> {
    if (!container.value || disposed) return
    status.value = 'loading'
    error.value = ''
    driver?.dispose()
    driver = null

    try {
      const nextDriver = await createDriver(kind, options)
      if (disposed) {
        nextDriver.dispose()
        return
      }
      driver = nextDriver
      await nextDriver.mount(container.value)
      if (disposed) {
        nextDriver.dispose()
        return
      }
      nextDriver.resize()
      status.value = 'ready'
    } catch (cause) {
      if (disposed) return
      console.error('Failed to mount scene', cause)
      driver?.dispose()
      driver = null
      error.value = cause instanceof Error ? cause.message : String(cause)
      status.value = 'error'
    }
  }

  onMounted(() => void mount())

  onBeforeUnmount(() => {
    disposed = true
    driver?.dispose()
    driver = null
  })

  return {
    container,
    status,
    error,
    retry: mount,
    getDriver: () => driver
  }
}
