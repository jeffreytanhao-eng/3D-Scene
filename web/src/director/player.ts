import { reactive } from 'vue'
import type { SceneDriver } from '@/engine/types'
import { locale } from '@/i18n'
import type { SceneDef, SceneStep, SceneStepAction } from './schema'

export type DirectorStatus = 'idle' | 'playing' | 'interrupted' | 'ended'

export interface DirectorState {
  status: DirectorStatus
  stepIndex: number
  progress: number
}

/** 自动分镜状态机：start 从头播放；interrupt 记录当前进度，resume 从打断处继续。 */
export class DirectorPlayer {
  readonly state = reactive<DirectorState>({
    status: 'idle',
    stepIndex: 0,
    progress: 0
  })
  private stepTimer?: number
  private readonly actionTimers: number[] = []
  private progressFrame = 0
  private stepStartedAt = 0
  /** 被打断时当前步骤已播放的毫秒数，用于续播 */
  private pausedAt = 0

  constructor(readonly definition: SceneDef, private getDriver: () => SceneDriver | null) {}

  get currentStep(): SceneStep {
    return this.definition.steps[this.state.stepIndex]
  }

  start(): void {
    if (!this.getDriver()) return
    this.clearSchedule()
    this.state.stepIndex = 0
    this.state.progress = 0
    this.state.status = 'playing'
    this.pausedAt = 0
    this.getDriver()?.setPauseLook?.(false)
    this.getDriver()?.setAnimationPaused(false)
    this.getDriver()?.setFreeLook?.(false)
    this.runCurrentStep()
  }

  interrupt(): void {
    if (this.state.status !== 'playing') return
    // 记录当前步骤内的播放进度，供“继续播放”从中断处接续
    this.pausedAt = Math.min(this.currentStep.durationMs, performance.now() - this.stepStartedAt)
    this.clearSchedule()
    this.getDriver()?.setFreeLook?.(false)
    this.getDriver()?.setAnimationPaused(true)
    this.getDriver()?.setPauseLook?.(true)
    this.state.status = 'interrupted'
  }

  /** 暂停后是否可回看前一段 */
  canReplayPrevious(): boolean {
    if (this.state.status !== 'interrupted') return false
    return this.state.stepIndex > 0 || this.pausedAt > 1500
  }

  /**
   * 暂停后回看前一段：距当前段起点超过 2.5 秒时先回到本段开头重看；
   * 否则跳到上一段（chapters，缺省用字幕分段）或上一步开头，并立即继续播放。
   */
  replayPrevious(): void {
    if (this.state.status !== 'interrupted') return
    const step = this.currentStep
    const marks = step.chapters?.length
      ? step.chapters
      : step.segments?.length
        ? step.segments.map((segment) => segment.atMs)
        : [0]
    const elapsed = Math.max(0, this.pausedAt)
    let index = 0
    for (let i = 0; i < marks.length; i += 1) {
      if (elapsed >= marks[i]) index = i
    }
    let target = marks[index]
    let previousStep = false
    if (elapsed - target <= 2500) {
      if (index > 0) target = marks[index - 1]
      else if (this.state.stepIndex > 0) previousStep = true
    }
    if (previousStep) {
      this.state.stepIndex -= 1
      this.state.progress = 0
      this.pausedAt = 0
      target = 0
    } else {
      this.pausedAt = target
    }
    this.state.status = 'playing'
    this.getDriver()?.setFreeLook?.(false)
    this.getDriver()?.setPauseLook?.(false)
    this.getDriver()?.setAnimationPaused(false)
    this.runCurrentStep(target)
  }

  /** 继续播放：从被打断的位置接着走完当前步骤，再自动进入后续步骤 */
  resume(): void {
    if (this.state.status !== 'interrupted') return
    this.state.status = 'playing'
    this.getDriver()?.setFreeLook?.(false)
    this.getDriver()?.setPauseLook?.(false)
    this.getDriver()?.setAnimationPaused(false)
    this.runCurrentStep(this.pausedAt)
  }

  /** 字幕：优先按步骤内分段（依 elapsed 切换），再回退到步骤 caption / narration。
   *  读取 state.progress 以触发每帧重算，保证分段按时切换；暂停时冻结在被打断的分段。 */
  caption(): string {
    void this.state.progress
    const step = this.currentStep
    let elapsed = 0
    if (this.state.status === 'playing') elapsed = performance.now() - this.stepStartedAt
    else if (this.state.status === 'interrupted') elapsed = Math.max(0, this.pausedAt)
    else if (this.state.status === 'ended') elapsed = step.durationMs
    if (step.segments?.length) {
      let active = step.segments[0]
      for (const segment of step.segments) {
        if (elapsed >= segment.atMs) active = segment
      }
      return active.caption[locale.value] ?? active.caption.zh
    }
    return step.caption?.[locale.value] ?? step.caption?.zh ?? step.narration[locale.value]
  }

  private runCurrentStep(fromMs = 0): void {
    if (this.state.status !== 'playing') return
    const driver = this.getDriver()
    if (!driver) return
    const step = this.currentStep
    this.state.progress = Math.min(1, fromMs / step.durationMs)
    this.stepStartedAt = performance.now() - fromMs
    // 续播时不重置场景阶段，避免 3D 画面从头开始
    if (fromMs === 0) driver.setMissionPhase(step.id)
    for (const action of step.actions) {
      const at = Math.max(0, action.atMs ?? 0)
      const delay = at - fromMs
      if (delay <= 0) {
        this.applyAction(driver, action)
      } else {
        const id = window.setTimeout(() => this.applyAction(driver, action), delay)
        this.actionTimers.push(id)
      }
    }
    this.stepTimer = window.setTimeout(() => this.advance(), step.durationMs - fromMs)
    this.tickProgress()
  }

  private advance(): void {
    if (this.state.status !== 'playing') return
    if (this.state.stepIndex >= this.definition.steps.length - 1) {
      this.state.progress = 1
      this.getDriver()?.setProgress?.(1)
      this.state.status = 'ended'
      // 阿波罗登月结尾保留返航巡航镜头；场景包可通过 end.keepAnimating 决定是否继续动画
      if (this.definition.id !== 'apollo11') this.getDriver()?.setAnimationPaused(true)
      return
    }
    this.state.stepIndex += 1
    this.runCurrentStep()
  }

  private tickProgress = (): void => {
    if (this.state.status !== 'playing') return
    const elapsed = performance.now() - this.stepStartedAt
    this.state.progress = Math.min(1, elapsed / this.currentStep.durationMs)
    this.getDriver()?.setProgress?.(this.state.progress)
    this.progressFrame = requestAnimationFrame(this.tickProgress)
  }

  private applyAction(driver: SceneDriver, action: SceneStepAction): void {
    if (action.type === 'camera') driver.setCamera(action.target, action.durationMs)
    else if (action.type === 'fade') driver.fade(action.to)
  }

  private clearSchedule(): void {
    if (this.stepTimer) window.clearTimeout(this.stepTimer)
    this.stepTimer = undefined
    for (const id of this.actionTimers) window.clearTimeout(id)
    this.actionTimers.length = 0
    cancelAnimationFrame(this.progressFrame)
  }

  dispose(): void {
    this.clearSchedule()
    this.getDriver()?.setAnimationPaused(true)
  }
}
