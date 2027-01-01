import type * as THREE from 'three'
import type { SceneStep } from '@/director/schema'
import type { EngineKind, SceneRuntime } from '@/engine/types'

export type { SceneRuntime }

/**
 * 双语文本：直接写字符串、内联双语，或沿用既有 i18n key。
 * 场景推荐使用内联双语，注册时会自动展开成 pack.<id>.* 命名空间。
 */
export type Text = string | { zh: string; en: string } | { i18n: string }

export interface CardAct {
  /** 双卡对决模式的阵营标签，例如 U.S. NAVY / IJN */
  sideTag?: Text
  /** 双卡对决模式的配色阵营：us 蓝 / ijn 红 */
  tone?: 'us' | 'ijn'
  eyebrow?: Text
  title?: Text
  meta?: Text
  parts?: Text[]
  params?: { label: Text; value: Text }[]
  /** 引用 pack.models 里的构建函数；scale 为相对取景基准的显示倍率，motion 控制卡片展示镜头 */
  model?: { key: string; hint?: Text; scale?: number; motion?: 'rotate' | 'scan' | 'zoom' }
  photo?: { src: string; caption?: Text; credit?: Text }
  crew?: { name: Text; role: Text; photo: string; accent?: string }[]
  quote?: Text
}

export interface CardSpec {
  layout?: 'single'
  side: 'right' | 'left'
  /** key 为分镜步骤 id，切幕时自动换内容 */
  acts: Record<string, CardAct>
}

/** 双主角卡：同一幕并排展示双方阵营主角（例如美军 ↔ 日军） */
export interface DualCardStage {
  /** 幕内进度阈值（0–1），达到后该分镜的双方卡片替换基础卡片 */
  at: number
  /** 该分镜隐藏双卡（纯画面段落）；后续分镜未再声明 hidden 时恢复显示 */
  hidden?: boolean
  left?: CardAct
  right?: CardAct
}

export interface DualCardSpec {
  layout: 'dual'
  side: 'right' | 'left'
  acts: Record<string, { left: CardAct; right: CardAct; stages?: DualCardStage[] }>
}

/** 暂停点选目标（军舰、飞机、地标等）的详情说明 */
export interface TargetInfo {
  name: Text
  /** 舰种 / 机型 / 地标类型 */
  type: Text
  meta?: Text
  faction: 'us' | 'ijn' | 'neutral'
  sideTag?: Text
  /** 引用 pack.models 里的展示模型（小窗实时 3D 预览） */
  modelKey?: string
  summary: Text
  specs?: { label: Text; value: Text }[]
}

export interface ScenePack {
  /** 路由参数，项目沿用 camelCase 风格 */
  id: string
  version: string
  engine: EngineKind
  accent: string
  /** 剧场入口/连续播放排序，数字小的靠前 */
  order: number
  title: Text
  tag: Text
  /** 分镜时间线，沿用既有 SceneStep 契约 */
  steps: SceneStep[]

  /** 由内置场景适配而来，不参与“新场景追加到菜单”的逻辑 */
  builtin?: boolean
  /** 是否在入口展示，默认 true */
  enabled?: boolean

  /** 分镜结束时的收尾行为 */
  end?: { keepAnimating?: boolean; freeLook?: boolean }
  camera?: {
    position?: [number, number, number]
    lookAt?: [number, number, number]
    freeLook?: { minDistance: number; maxDistance: number }
  }

  /** 需要自定义 3D 动画时提供；动态 import，避免拖大首屏 */
  runtime?: (scene: THREE.Scene) => Promise<SceneRuntime>

  card?: CardSpec | DualCardSpec
  audio?: {
    track?: 'ambient' | 'mission' | 'moments' | 'mars' | 'prologue'
    /** 按幕 id 覆盖背景音乐，例如中途岛序幕使用专属曲目 */
    stepTracks?: Record<string, 'ambient' | 'mission' | 'moments' | 'mars' | 'prologue'>
  }
  /** 卡片模型构建函数表：可同步返回程序化模型，也可异步加载 GLB，每次必须返回新实例 */
  models?: Record<string, () => THREE.Object3D | Promise<THREE.Object3D>>
  /** 暂停点选目标详情表：key 为运行时 pickAt 返回的目标 id */
  targets?: Record<string, TargetInfo>
}
