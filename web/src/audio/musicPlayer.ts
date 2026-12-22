import { ref } from 'vue'
import globalTrack from './Weightless Void.mp3'
import missionTrack from './Departure Point.mp3'
import momentsTrack from './Beyond the Event Horizon.mp3'
import marsTrack from './Beyond the Event Horizon - Mars.mp3'
import prologueTrack from './The Storm Is Coming.mp3'

export type MusicTrack = 'ambient' | 'mission' | 'moments' | 'mars' | 'prologue'

const SOURCES: Record<MusicTrack, string> = {
  ambient: globalTrack,
  mission: missionTrack,
  moments: momentsTrack,
  mars: marsTrack,
  prologue: prologueTrack
}
/** 背景音量刻意压低，只做环境垫底，不抢解说 */
const VOLUMES: Record<MusicTrack, number> = { ambient: 0.18, mission: 0.26, moments: 0.24, mars: 0.24, prologue: 0.26 }
const TRACKS: MusicTrack[] = ['ambient', 'mission', 'moments', 'mars', 'prologue']

/** 音乐总开关状态，供右下角按钮与场景切换共用 */
export const musicEnabled = ref(false)

interface TrackState {
  audio: HTMLAudioElement
  /** 该音轨上正在进行的音量渐变，同一时刻只允许一个 */
  timer?: number
}

const states = new Map<MusicTrack, TrackState>()
let current: MusicTrack = 'ambient'

function stateOf(track: MusicTrack): TrackState {
  let state = states.get(track)
  if (!state) {
    const audio = new Audio()
    audio.loop = true
    audio.preload = 'none'
    audio.volume = 0
    state = { audio }
    states.set(track, state)
  }
  return state
}

/** 仅在真正需要播放时才设置音频地址，避免音乐关闭时预下载整首 mp3 */
function ensureSource(state: TrackState, track: MusicTrack): void {
  if (!state.audio.src) {
    state.audio.preload = 'auto'
    state.audio.src = SOURCES[track]
  }
}

/** 结束该音轨上未完成的渐变，避免多个定时器同时改写同一个音量 */
function clearFade(state: TrackState): void {
  if (state.timer !== undefined) {
    window.clearInterval(state.timer)
    state.timer = undefined
  }
}

/**
 * 把音轨淡到目标音量。
 * 关键约束：同一音轨始终只有一个渐变任务；淡出结束时一定停播，
 * 否则快速切换场景会让两首背景音同时响、音量互相覆盖。
 */
function fadeTo(track: MusicTrack, target: number, duration = 900): void {
  if (target <= 0 && !states.has(track)) return
  const state = stateOf(track)
  clearFade(state)
  const audio = state.audio
  if (target > 0) {
    ensureSource(state, track)
    if (audio.paused) void audio.play().catch(() => undefined)
  }
  const start = audio.volume
  const span = target - start
  if (duration <= 0 || Math.abs(span) < 0.01) {
    audio.volume = target
    if (target === 0) audio.pause()
    return
  }
  const steps = Math.max(1, Math.round(duration / 40))
  let index = 0
  state.timer = window.setInterval(() => {
    index += 1
    audio.volume = Math.max(0, Math.min(1, start + span * (index / steps)))
    if (index >= steps) {
      clearFade(state)
      audio.volume = target
      if (target === 0) audio.pause()
    }
  }, 40)
}

/** 切换曲目：目标音轨淡入，其它音轨一律淡出并停播；fadeMs 控制渐变时长 */
export function playTrack(track: MusicTrack, fadeMs = 900): void {
  if (track === current) {
    // 连续播放跨场景时同一音轨会先淡出再重新淡入
    if (musicEnabled.value) fadeTo(track, VOLUMES[track], fadeMs)
    return
  }
  current = track
  for (const key of TRACKS) {
    if (key === track) continue
    // 未创建的音轨不必淡出，省掉一次无谓的音频下载
    if (!states.has(key)) continue
    fadeTo(key, 0, fadeMs)
  }
  // 音乐关闭时不创建新音轨，避免进入场景就下载整首 mp3
  if (musicEnabled.value) fadeTo(track, VOLUMES[track], fadeMs)
}

/** 连续播放场景结束时的音乐淡出 */
export function fadeOutMusic(duration = 250): void {
  if (!states.has(current)) return
  fadeTo(current, 0, duration)
}

let enableTask: Promise<boolean> | null = null

/** 打开/关闭背景音乐，返回是否成功开始播放 */
export async function setMusicEnabled(enabled: boolean): Promise<boolean> {
  if (!enabled) {
    musicEnabled.value = false
    fadeTo(current, 0, 700)
    return true
  }
  // 并发调用（自动播放、首次手势与按钮点击）共用同一个播放任务，避免状态互相覆盖
  if (enableTask) return enableTask
  const existing = states.get(current)
  if (musicEnabled.value && existing && !existing.audio.paused) return true
  enableTask = (async () => {
    const state = stateOf(current)
    ensureSource(state, current)
    try {
      await state.audio.play()
    } catch {
      musicEnabled.value = false
      fadeTo(current, 0, 0)
      return false
    }
    // 播放成功后才标记开启，避免等待期间切场景造成状态漂移
    musicEnabled.value = true
    fadeTo(current, VOLUMES[current])
    return true
  })()
  try {
    return await enableTask
  } finally {
    enableTask = null
  }
}
