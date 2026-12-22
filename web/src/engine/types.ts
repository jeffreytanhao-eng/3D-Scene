import type * as THREE from 'three'

export type EngineKind = 'space'

export interface PauseLookSphere {
  center: THREE.Vector3
  radius: number
}

export interface PauseLookLimits {
  spheres: PauseLookSphere[]
  minDistance: number
  maxDistance: number
  minY?: number
}

/** 场景运行时契约：由场景包提供，渲染适配器只依赖本接口，不感知具体场景。 */
export interface SceneRuntime {
  /** 每帧交给渲染适配器的相机目标 */
  readonly cameraGoal: THREE.Vector3
  readonly lookGoal: THREE.Vector3
  /** 可选的相机上方向目标（用于特殊镜头滚转） */
  readonly upGoal?: THREE.Vector3
  /** 可选：置为 true 时适配器在下一帧直接切镜到 cameraGoal/lookGoal，用于换场硬切 */
  cameraCut?: boolean
  /** 资源就绪后再淡入，避免黑屏后突然出现；不提供表示同步就绪 */
  ready?: Promise<void>
  /** 幕次切换，phase 即分镜步骤 id */
  setPhase(phase: string): void
  /** 可选：播放器真实时间轴进度（0–1），用于低帧率/首帧编译卡顿时保持动画与字幕同步 */
  setProgress?(progress: number): void
  update(dt: number): void
  dispose(): void
  /** 可选：注入渲染器用于提前编译着色器/上传贴图，避免分镜首次出现时卡顿 */
  attachRenderer?(renderer: THREE.WebGLRenderer): void
  /** 可选：场景自带天空与光照时隐藏适配器默认的星空、环境光与平行光 */
  hideBaseEnvironment?: boolean
  /** 可选：暂停与结束自由观察时的碰撞约束 */
  getPauseLookLimits?(): PauseLookLimits
  /** 可选：暂停时对可见目标做射线检测，返回目标 id（未命中返回 null） */
  pickAt?(camera: THREE.Camera, ndc: THREE.Vector2): string | null
}

export interface SceneOptions {
  missionId?: 'apollo11' | 'tianwen1'
  /** 场景包自定义运行时；未提供时沿用内置任务场景逻辑 */
  runtime?: (scene: THREE.Scene) => Promise<SceneRuntime>
  /** 场景包声明的自由观察缩放范围 */
  freeLook?: { minDistance: number; maxDistance: number }
}

export interface CameraTarget {
  distance?: number
}

/** 场景驱动统一接口，导演播放器只依赖本接口。 */
export interface SceneDriver {
  mount(el: HTMLElement): Promise<void>
  setCamera(target: CameraTarget, durationMs?: number): void
  fade(to: number): void
  setAnimationPaused(paused: boolean): void
  setMissionPhase(phase: string): void
  /** 当前步骤的真实进度（0–1），供按时间轴驱动的自定义场景包使用 */
  setProgress?(progress: number): void
  /** 分镜结束后把镜头交还给用户：允许滚轮缩放与拖拽旋转 */
  setFreeLook?(enabled: boolean): void
  /** 暂停期间允许用户拖拽旋转与滚轮缩放观察场景，继续播放时交还镜头 */
  setPauseLook?(enabled: boolean): void
  /** 暂停时点选画面目标：返回目标 id，未命中返回 null */
  pick?(clientX: number, clientY: number): string | null
  resize(): void
  dispose(): void
}
