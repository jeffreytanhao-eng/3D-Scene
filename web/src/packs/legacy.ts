import type { SceneDef } from '@/director/schema'
import { SCENE_DEFS } from '@/scenes/scripts'
import type { ScenePack } from './types'

/** 内置航天任务场景的只读适配层，仅用于注册表统计与入口排序。 */
const ORDER: Record<string, number> = {
  apollo11: 10,
  tianwen1: 20
}

const definitions = new Map<string, SceneDef>(SCENE_DEFS.map((def) => [def.id, def]))

export const BUILTIN_PACKS: ScenePack[] = SCENE_DEFS.map((def) => ({
  id: def.id,
  version: '1.0.0',
  engine: def.engine,
  accent: def.accent,
  order: ORDER[def.id] ?? 99,
  title: { i18n: def.titleKey },
  tag: { i18n: def.tagKey },
  steps: def.steps,
  builtin: true,
  enabled: true
}))

/** 取内置场景的原始定义；非内置场景返回 undefined */
export function legacyDefinition(id: string): SceneDef | undefined {
  return definitions.get(id)
}

export function isBuiltinScene(id: string): boolean {
  return definitions.has(id)
}
