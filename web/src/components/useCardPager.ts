import { computed, ref, watch } from 'vue'

/**
 * 侧边卡片的分幕浏览器。
 * 播放中卡片跟随当前幕；暂停或播放结束后，用户可用左右箭头自由翻阅所有卡片。
 */
export function useCardPager(
  stepId: () => string,
  acts: () => string[] | undefined,
  browsable: () => boolean
) {
  const list = computed(() => {
    const items = acts()
    return items && items.length > 0 ? items : [stepId()]
  })
  const index = ref(0)

  /** 播放推进时同步索引，保证暂停瞬间停在正在播放的那一幕 */
  watch(
    stepId,
    (id) => {
      const next = list.value.indexOf(id)
      if (next >= 0) index.value = next
    },
    { immediate: true }
  )

  /** 恢复播放后把索引拉回当前幕，避免下次暂停时停在旧位置 */
  watch(browsable, (on) => {
    if (on) return
    const current = list.value.indexOf(stepId())
    if (current >= 0) index.value = current
  })

  const activeStepId = computed(() => {
    if (!browsable()) return stepId()
    return list.value[index.value] ?? stepId()
  })
  const canPrev = computed(() => browsable() && index.value > 0)
  const canNext = computed(() => browsable() && index.value < list.value.length - 1)

  function prev(): void {
    if (canPrev.value) index.value -= 1
  }

  function next(): void {
    if (canNext.value) index.value += 1
  }

  return { activeStepId, canPrev, canNext, prev, next }
}
