import { t, locale } from '@/i18n'
import { messages } from '@/i18n/messages'
import type { SceneDef } from '@/director/schema'
import type { SceneOptions } from '@/engine/types'
import { legacyDefinition } from './legacy'
import type { ScenePack, Text } from './types'

export interface PackDiagnostic {
  id: string
  source?: string
  errors: string[]
  warnings: string[]
}

const registry = new Map<string, ScenePack>()
const sources = new Map<string, string>()

/** 注册阶段的诊断信息，供 scene:check 与开发期排查读取 */
export const packDiagnostics: PackDiagnostic[] = []

const TRACKS = new Set(['ambient', 'mission', 'moments', 'mars'])
const ID_PATTERN = /^[a-z][a-zA-Z0-9]*$/

function isText(value: unknown): value is Text {
  if (typeof value === 'string' && value.trim().length > 0) return true
  if (!value || typeof value !== 'object') return false
  if ('i18n' in (value as Record<string, unknown>)) {
    const key = (value as { i18n?: unknown }).i18n
    return typeof key === 'string' && key.trim().length > 0
  }
  const pair = value as { zh?: unknown; en?: unknown }
  return typeof pair.zh === 'string' && pair.zh.trim().length > 0 &&
    typeof pair.en === 'string' && pair.en.trim().length > 0
}

/** 校验场景包完整性：只做静态契约检查，不加载任何 3D 资源 */
export function validatePack(pack: ScenePack): string[] {
  const errors: string[] = []
  if (!pack || typeof pack !== 'object') return ['场景包不是对象']
  if (!pack.id || !ID_PATTERN.test(pack.id)) errors.push('id 必须是 camelCase 且以字母开头')
  if ((pack.engine as string) !== 'space') errors.push('engine 必须是 space')
  if (typeof pack.accent !== 'string' || !pack.accent) errors.push('缺少 accent 主题色')
  if (typeof pack.order !== 'number' || Number.isNaN(pack.order)) errors.push('order 必须是数字')
  if (!isText(pack.title)) errors.push('title 需为字符串、内联双语或 i18n key')
  if (!isText(pack.tag)) errors.push('tag 需为字符串、内联双语或 i18n key')
  if (!Array.isArray(pack.steps) || pack.steps.length === 0) errors.push('steps 不能为空')
  if (pack.runtime !== undefined && typeof pack.runtime !== 'function') errors.push('runtime 必须是函数')
  if (pack.audio?.track !== undefined && !TRACKS.has(pack.audio.track)) {
    errors.push(`audio.track 仅支持 ${[...TRACKS].join(' / ')}`)
  }

  const stepIds = new Set<string>()
  for (const step of pack.steps ?? []) {
    if (!step.id) errors.push('分镜步骤缺少 id')
    else if (stepIds.has(step.id)) errors.push(`分镜步骤 id 重复：${step.id}`)
    else stepIds.add(step.id)
    if (!(step.durationMs > 0)) errors.push(`分镜步骤 ${step.id} 的 durationMs 必须大于 0`)
    if (!step.narration || !step.narration.zh) errors.push(`分镜步骤 ${step.id} 缺少中文解说`)
  }

  for (const actId of Object.keys(pack.card?.acts ?? {})) {
    if (!stepIds.has(actId)) errors.push(`卡片幕次 ${actId} 在分镜里不存在`)
  }
  return errors
}

function injectText(key: string, text: Text): void {
  if (typeof text === 'string') {
    messages.zh[key] = text
    messages.en[key] = text
    return
  }
  // 已存在 i18n key 的文本沿用原表，不覆盖
  if ('i18n' in text) return
  messages.zh[key] = text.zh
  messages.en[key] = text.en
}

export function packTitleKey(id: string): string {
  return `pack.${id}.title`
}

export function packTagKey(id: string): string {
  return `pack.${id}.tag`
}

/** 注册场景包。校验不通过只记录诊断并返回 false，不影响其它场景的加载与运行。 */
export function registerScenePack(pack: ScenePack, source?: string): boolean {
  const errors = validatePack(pack)
  if (errors.length > 0) {
    packDiagnostics.push({ id: pack?.id ?? 'unknown', source, errors, warnings: [] })
    return false
  }
  if (registry.has(pack.id)) {
    packDiagnostics.push({ id: pack.id, source, errors: [`场景包 id 重复：${pack.id}`], warnings: [] })
    return false
  }
  registry.set(pack.id, pack)
  if (source) sources.set(pack.id, source)
  injectText(packTitleKey(pack.id), pack.title)
  injectText(packTagKey(pack.id), pack.tag)
  return true
}

export function getPack(id: string): ScenePack | undefined {
  return registry.get(id)
}

export function getPackSource(id: string): string | undefined {
  return sources.get(id)
}

/** 场景包列表；默认隐藏 enabled=false 的包 */
export function listPacks(options: { includeDisabled?: boolean; includeBuiltin?: boolean } = {}): ScenePack[] {
  const { includeDisabled = false, includeBuiltin = true } = options
  return [...registry.values()]
    .filter((pack) => (includeBuiltin || !pack.builtin) && (includeDisabled || pack.enabled !== false))
    .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id))
}

/** 按当前语言解析文本 */
export function packText(text: Text | undefined): string {
  if (!text) return ''
  if (typeof text === 'string') return text
  if ('i18n' in text) return t(text.i18n)
  return locale.value === 'en' ? text.en : text.zh
}

/** 把场景包转换成导演可消费的 SceneDef（标题走注册时注入的 i18n key） */
export function toSceneDefinition(pack: ScenePack): SceneDef {
  return {
    id: pack.id,
    engine: pack.engine,
    titleKey: packTitleKey(pack.id),
    tagKey: packTagKey(pack.id),
    accent: pack.accent,
    steps: pack.steps
  }
}

/** 解析剧场路由使用的场景定义。内置任务场景永远返回 scripts.ts 里的原对象。 */
export function resolveSceneDefinition(id: string): SceneDef | undefined {
  const builtin = legacyDefinition(id)
  if (builtin) return builtin
  const pack = getPack(id)
  if (!pack || pack.builtin) return undefined
  return toSceneDefinition(pack)
}

/** 把场景包的能力声明翻译成引擎选项 */
export function packSceneOptions(pack: ScenePack): SceneOptions {
  return {
    runtime: pack.runtime,
    freeLook: pack.camera?.freeLook
  }
}
