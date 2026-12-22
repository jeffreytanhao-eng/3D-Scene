export type ApolloActId = 'launch' | 'descend' | 'surface' | 'return'

/**
 * 阿波罗十一号四幕时长。
 * 影院分镜步骤时长与 3D 场景内部时间线共用同一份配置，保证画面动作与字幕同步。
 */
export const APOLLO_ACT_MS: Record<ApolloActId, number> = {
  launch: 15000,
  descend: 18000,
  surface: 12000,
  return: 17000
}
