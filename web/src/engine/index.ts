import type { EngineKind, SceneDriver, SceneOptions } from './types'

/** 创建 Three.js 场景驱动（按需动态加载，避免拖大首屏） */
export async function createDriver(_kind: EngineKind, options: SceneOptions = {}): Promise<SceneDriver> {
  const { ThreeAdapter } = await import('./drivers/ThreeAdapter')
  return new ThreeAdapter(options)
}
