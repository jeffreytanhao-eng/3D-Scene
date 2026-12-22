export type MarsActId = 'launch' | 'orbit' | 'rover'

/**
 * “向火星出发”三幕时长。
 * 影院分镜步骤时长与 3D 场景内部时间线共用同一份配置，保证画面动作与字幕同步。
 */
export const MARS_ACT_MS: Record<MarsActId, number> = {
  launch: 16000,
  orbit: 16000,
  rover: 26000
}
