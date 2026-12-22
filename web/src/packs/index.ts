import { BUILTIN_PACKS } from './legacy'
import { packDiagnostics, registerScenePack } from './registry'
import type { ScenePack } from './types'

/** 场景包总开关：置为 false 时只保留两个内置航天任务场景。 */
export const SCENE_PACKS_ENABLED = true

if (SCENE_PACKS_ENABLED) {
  // 内置航天场景：只读适配，仅用于统计与排序，不改变其运行方式
  for (const pack of BUILTIN_PACKS) registerScenePack(pack, 'builtin')

  // 新增场景：web/src/packs/<packId>/index.ts 自动发现，无需改动任何中心文件
  const discovered = import.meta.glob<{ default: ScenePack }>('./*/index.ts', { eager: true })
  for (const [path, mod] of Object.entries(discovered)) {
    if (!mod || typeof mod.default !== 'object') {
      packDiagnostics.push({ id: path, source: path, errors: ['缺少默认导出的场景包'], warnings: [] })
      continue
    }
    registerScenePack(mod.default, path)
  }
}

export * from './registry'
export type { CardAct, CardSpec, DualCardSpec, ScenePack, TargetInfo, Text } from './types'
