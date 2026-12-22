import { ref } from 'vue'
import { messages, type Lang } from './messages'
import { appMessages } from './appMessages'

const STORAGE_KEY = 'scenario3d-locale'

export const locale = ref<Lang>('zh')

export function initLocale(): void {
  const saved = localStorage.getItem(STORAGE_KEY)
  if (saved === 'zh' || saved === 'en') locale.value = saved
}

export function setLocale(l: Lang): void {
  locale.value = l
  localStorage.setItem(STORAGE_KEY, l)
}

export function toggleLocale(): void {
  setLocale(locale.value === 'zh' ? 'en' : 'zh')
}

/** 按点分 key 读取当前语言文案；缺失时回退中文、再回退 key 本身 */
export function t(key: string): string {
  const table = messages[locale.value]
  const extra = appMessages[locale.value]
  return extra[key] ?? table[key] ?? appMessages.zh[key] ?? messages.zh[key] ?? key
}
