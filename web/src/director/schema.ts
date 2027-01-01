import type { CameraTarget, EngineKind } from '../engine/types.js'

export interface NarrationText {
  zh: string
  en: string
  audio?: string
}

export type SceneAction =
  | { type: 'camera'; target: CameraTarget; durationMs?: number }
  | { type: 'fade'; to: number }

/** 步骤内动作：在基础动作上增加步骤内延迟（atMs，相对步骤开始）与渐变时长（durationMs） */
export type SceneStepAction = SceneAction & { atMs?: number; durationMs?: number }

/** 步骤内分段字幕：到达 atMs 时切换到该段 caption，覆盖步骤级 caption / narration */
export interface SceneSegment {
  atMs: number
  caption: { zh: string; en?: string }
}

export interface SceneStep {
  id: string
  durationMs: number
  narration: NarrationText
  caption?: { zh: string; en?: string }
  actions: SceneStepAction[]
  segments?: SceneSegment[]
  /** 粗分段起点（毫秒，升序，含 0）：供暂停后的“回看前一段”定位；缺省按 segments 或整步处理 */
  chapters?: number[]
}

export interface SceneDef {
  id: string
  engine: EngineKind
  titleKey: string
  tagKey: string
  accent: string
  steps: SceneStep[]
}
