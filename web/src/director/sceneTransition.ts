/** 连续播放跨场景时的短暂淡入标记：上一场景淡出并跳转后，下一场景挂载时消费一次 */
let pendingFadeIn = false

export function markSceneFadeIn(): void {
  pendingFadeIn = true
}

export function consumeSceneFadeIn(): boolean {
  const value = pendingFadeIn
  pendingFadeIn = false
  return value
}

/** 连续播放开关跨场景、跨刷新保持，直到用户手动关闭 */
const CONTINUOUS_KEY = 'scenario3d.theater.continuous'

export function readContinuousEnabled(): boolean {
  try {
    return window.localStorage.getItem(CONTINUOUS_KEY) === '1'
  } catch {
    return false
  }
}

export function saveContinuousEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(CONTINUOUS_KEY, enabled ? '1' : '0')
  } catch {
    // 存储不可用时仅当前场景内生效
  }
}
