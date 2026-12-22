import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { ApolloScene } from '../ApolloScene'
import { MarsScene } from '../MarsScene'
import type { PauseLookLimits } from '../pauseLook'
import { createRoundPointTexture } from '../celestial'
import type {
  CameraTarget,
  SceneDriver,
  SceneOptions,
  SceneRuntime
} from '../types'

/** Three 适配器：承载历史任务分镜与场景包自定义运行时。 */
export class ThreeAdapter implements SceneDriver {
  private renderer?: THREE.WebGLRenderer
  private scene?: THREE.Scene
  private camera?: THREE.PerspectiveCamera
  private controls?: OrbitControls
  private raf = 0
  private host?: HTMLElement
  private clock = new THREE.Clock()
  private targetCamera = new THREE.Vector3(0, 1.2, 3.2)
  private fadeNode?: THREE.Mesh
  private baseEnv?: THREE.Group

  private cameraGoal?: THREE.Vector3
  private lookGoal?: THREE.Vector3
  private portraitGoal = new THREE.Vector3()
  private animationPaused = false
  private apollo?: ApolloScene
  private mars?: MarsScene
  /** 场景包提供的自定义运行时；内置任务场景不会赋值 */
  private packRuntime?: SceneRuntime
  /** 分镜结束后交还镜头控制，允许缩放与拖拽 */
  private freeControls?: OrbitControls
  private freeLook = false
  private freeLimits?: PauseLookLimits
  private freeBaseDistance = 0
  /** 暂停期间的自由观察镜头（与结束自由观察互不干扰） */
  private pauseLook = false
  private pauseControls?: OrbitControls
  private pauseLimits?: PauseLookLimits
  private pauseBaseDistance = 0
  private pauseReturning = false
  private pauseReturnStart = 0
  private readonly cameraLook = new THREE.Vector3()
  /** 自适应分辨率：基础像素比 × 渲染缩放（0.75~1），只降不升 */
  private basePixelRatio = 1
  private renderScale = 1
  private frameAvg = 1 / 60
  private perfCooldown = 0
  private perfGrace = 0

  constructor(private options: SceneOptions = {}) {}

  async mount(el: HTMLElement): Promise<void> {
    this.host = el
    const w = el.clientWidth || window.innerWidth
    const h = el.clientHeight || window.innerHeight

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    renderer.setSize(w, h)
    this.basePixelRatio = Math.min(window.devicePixelRatio || 1, 2)
    this.renderScale = 1
    this.frameAvg = 1 / 60
    this.perfCooldown = 0
    this.perfGrace = 3
    renderer.setPixelRatio(this.basePixelRatio)
    renderer.setClearColor(0x05070d, 1)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 0.9
    el.appendChild(renderer.domElement)
    this.renderer = renderer

    const scene = new THREE.Scene()
    this.scene = scene

    const camera = new THREE.PerspectiveCamera(50, w / h, 0.001, 2000)
    camera.position.copy(this.targetCamera)
    this.camera = camera

    const baseEnv = new THREE.Group()
    this.baseEnv = baseEnv
    baseEnv.add(new THREE.AmbientLight(0x8899bb, 0.6))
    baseEnv.add(this.createStarfield())
    const sun = new THREE.DirectionalLight(0xffffff, 2.2)
    sun.position.set(5, 3, 5)
    baseEnv.add(sun)
    scene.add(baseEnv)

    if (this.options.missionId) {
      // 历史任务分镜：阿波罗登月与向火星出发，镜头都由场景自身调度
      if (this.options.missionId === 'apollo11') {
        this.apollo = new ApolloScene(scene)
        await this.apollo.ready
        this.fitPortraitGoal(this.apollo.cameraGoal, this.apollo.lookGoal, camera.position)
        this.cameraLook.copy(this.apollo.lookGoal)
        camera.lookAt(this.cameraLook)
      } else {
        this.mars = new MarsScene(scene)
        await this.mars.ready
        this.fitPortraitGoal(this.mars.cameraGoal, this.mars.lookGoal, camera.position)
        this.cameraLook.copy(this.mars.lookGoal)
        camera.lookAt(this.cameraLook)
      }
    } else if (this.options.runtime) {
      // 场景包自定义运行时：动画与镜头由包自身调度
      const runtime = await this.options.runtime(scene)
      this.packRuntime = runtime
      runtime.attachRenderer?.(renderer)
      if (runtime.hideBaseEnvironment) this.baseEnv.visible = false
      if (runtime.ready) await runtime.ready
      this.fitPortraitGoal(runtime.cameraGoal, runtime.lookGoal, camera.position)
      this.cameraLook.copy(runtime.lookGoal)
      camera.lookAt(this.cameraLook)
    }

    // 任务分镜结束时把镜头交还给用户（滚轮缩放、拖拽旋转）
    const orbit = new OrbitControls(camera, renderer.domElement)
    orbit.enableDamping = true
    orbit.dampingFactor = 0.08
    const free = this.options.freeLook
    orbit.minDistance = free?.minDistance ?? (this.options.missionId === 'tianwen1' ? 0.012 : 0.02)
    orbit.maxDistance = free?.maxDistance ?? (this.options.missionId === 'tianwen1' ? 0.75 : 8)
    orbit.enabled = false
    this.freeControls = orbit

    const fade = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 1, depthTest: false })
    )
    fade.position.set(0, 0, -1)
    fade.scale.set(10, 10, 1)
    fade.renderOrder = 999
    camera.add(fade)
    scene.add(camera)
    this.fadeNode = fade
    requestAnimationFrame(() => this.fade(0))

    window.addEventListener('resize', this.onResize)
    this.clock.start()
    this.animate()
  }

  private createStarfield(): THREE.Points {
    const count = 4000
    const positions = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      const r = 70 + Math.random() * 400
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta)
      positions[i * 3 + 1] = r * Math.cos(phi)
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta)
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    const mat = new THREE.PointsMaterial({
      color: 0xbfd4f2,
      size: 0.52,
      sizeAttenuation: true,
      map: createRoundPointTexture(),
      transparent: true,
      alphaTest: 0.02,
      depthWrite: false
    })
    return new THREE.Points(geo, mat)
  }

  private animate = () => {
    this.raf = requestAnimationFrame(this.animate)
    const rawDt = this.clock.getDelta()
    const dt = Math.min(rawDt, 0.1)

    // 结束后交还镜头：即使动画已暂停，也要继续响应缩放与拖拽
    if (this.freeLook) this.updateFreeLook()

    if (this.animationPaused) {
      if (this.pauseLook) this.updatePauseLook()
      if (this.renderer && this.scene && this.camera) {
        this.syncTheaterClipPlanes()
        this.renderer.render(this.scene, this.camera)
      }
      return
    }

    this.mars?.update(dt)
    this.apollo?.update(dt)
    this.packRuntime?.update(dt)
    if (this.camera) {
      const mission = this.apollo ?? this.mars ?? this.packRuntime
      if (mission && !this.freeLook && !this.pauseLook) {
        // 帧率无关的指数平滑（60fps 下约等于旧版 0.08 / 0.10 插值，低帧率时不拖尾）
        const posAlpha = 1 - Math.exp(-dt * 4.8)
        const lookAlpha = 1 - Math.exp(-dt * 6.3)
        const goal = this.fitPortraitGoal(mission.cameraGoal, mission.lookGoal, this.portraitGoal)
        if ('cameraCut' in mission && mission.cameraCut) {
          this.camera.position.copy(goal)
          this.cameraLook.copy(mission.lookGoal)
          this.camera.up.set(0, 1, 0)
          mission.cameraCut = false
        } else {
          if ('upGoal' in mission && mission.upGoal) this.camera.up.lerp(mission.upGoal, posAlpha).normalize()
          else this.camera.up.lerp(new THREE.Vector3(0, 1, 0), posAlpha).normalize()
          this.camera.position.lerp(goal, posAlpha)
          this.cameraLook.lerp(mission.lookGoal, lookAlpha)
        }
        // 暂停自由观察后恢复播放：回位过程中继续保持防穿模，避免直线插值穿过天体或模型
        if (this.pauseReturning && this.pauseLimits) {
          this.pushOutOfObstacles(this.camera.position, this.pauseLimits)
          const elapsed = performance.now() - this.pauseReturnStart
          const tolerance = Math.max(0.002, this.pauseBaseDistance * 0.04)
          if (elapsed > 2500 || this.camera.position.distanceTo(goal) < tolerance) {
            this.pauseReturning = false
            this.pauseLimits = undefined
          }
        }
        this.camera.lookAt(this.cameraLook)
      } else if (!mission) {
        this.camera.position.lerp(this.targetCamera, 0.06)
        this.camera.lookAt(0, 0, 0)
      }
    }

    if (this.renderer && this.scene && this.camera) {
      // 竖屏拉远后同步扩展远裁面，避免大尺度场景被裁成黑屏
      this.syncTheaterClipPlanes()
      // 必须在渲染前调整像素比：setPixelRatio 会重建画布缓冲区，若在渲染后调用会出现一帧空白闪烁
      this.adaptResolution(rawDt)
      this.renderer.render(this.scene, this.camera)
    }
  }

  /**
   * 仅在持续掉帧时降低渲染分辨率，不做自动回升，避免周期性缩放与闪屏。
   */
  private adaptResolution(rawDt: number): void {
    if (!this.renderer) return
    if (!Number.isFinite(rawDt) || rawDt <= 0 || rawDt > 0.12) return
    if (this.perfGrace > 0) {
      this.perfGrace -= rawDt
      return
    }
    this.frameAvg = this.frameAvg * 0.9 + rawDt * 0.1
    if (this.perfCooldown > 0) {
      this.perfCooldown -= rawDt
      return
    }
    if (this.frameAvg > 0.03 && this.renderScale > 0.75) {
      const step = this.frameAvg > 0.05 ? 0.15 : 0.1
      this.renderScale = Math.max(0.75, this.renderScale - step)
      this.renderer.setPixelRatio(this.basePixelRatio * this.renderScale)
      this.frameAvg = 1 / 60
      this.perfCooldown = 3
    }
  }

  private onResize = () => this.resize()

  /**
   * 竖屏（手机）下水平视野明显变窄，横向构图会被裁切。
   * 宽高比小于 1 时以 1.5 参考宽高比等比拉远镜头（保持目标点不变）。
   */
  private fitPortraitGoal(goal: THREE.Vector3, look: THREE.Vector3, out: THREE.Vector3): THREE.Vector3 {
    const aspect = this.camera?.aspect ?? 1
    if (aspect >= 1) return out.copy(goal)
    const scale = Math.min(3.8, 1.5 / aspect)
    return out.copy(goal).sub(look).multiplyScalar(scale).add(look)
  }

  /**
   * 按镜头距离动态扩展远裁面，并同步抬高近裁面保持深度精度；
   * 转场遮罩挂在相机前 1 单位处，近裁面抬高后需同步前移并放大，避免被裁掉。
   */
  private syncTheaterClipPlanes(): void {
    if (!this.camera) return
    const distance = this.camera.position.distanceTo(this.cameraLook)
    const far = distance > 1000 ? Math.max(2000, distance * 2.2 + 400) : 2000
    // 场景包镜头距离多在数十至数百单位：按距离抬高近裁面，避免 near=0.001 时深度精度不足导致模型/地面闪烁
    const near = this.packRuntime
      ? Math.min(2, Math.max(0.05, distance * 0.01))
      : distance > 1400 ? Math.max(0.001, distance * 0.002) : 0.001
    if (this.camera.far !== far || this.camera.near !== near) {
      this.camera.near = near
      this.camera.far = far
      this.camera.updateProjectionMatrix()
    }
    if (this.fadeNode) {
      const z = near > 0.01 ? -(near * 2) : -1
      const scale = near > 0.01 ? Math.max(10, Math.abs(z) * 1.2) : 10
      if (this.fadeNode.position.z !== z) {
        this.fadeNode.position.z = z
        this.fadeNode.scale.set(scale, scale, 1)
      }
    }
  }

  setCamera(target: CameraTarget, _durationMs = 600): void {
    const distance = target.distance ?? 3.2
    this.targetCamera = new THREE.Vector3(0, distance * 0.35, distance)
  }

  setProgress(progress: number): void {
    this.packRuntime?.setProgress?.(progress)
  }

  setMissionPhase(phase: string): void {
    this.mars?.setPhase(phase)
    this.apollo?.setPhase(phase)
    this.packRuntime?.setPhase(phase)
    // 切换幕次时刷新回位保护所用的碰撞体；未在回位则清理上一幕约束
    if (this.pauseReturning && this.camera) {
      const base = this.resolveLookConfig(this.cameraLook)
      this.pauseLimits = base.limits
    } else {
      this.pauseLimits = undefined
    }
  }

  /** 分镜结束后把镜头交还给用户：与暂停时相同的旋转/缩放与防穿模约束 */
  setFreeLook(enabled: boolean): void {
    const wasActive = this.freeLook
    this.freeLook = enabled
    const controls = this.freeControls
    if (!enabled) {
      if (controls) controls.enabled = false
      if (wasActive && this.freeLimits) {
        this.pauseReturning = true
        this.pauseReturnStart = performance.now()
        this.pauseLimits = this.freeLimits
        this.pauseBaseDistance = this.freeBaseDistance
      }
      this.freeLimits = undefined
      return
    }
    this.pauseReturning = false
    this.pauseLimits = undefined
    if (this.pauseLook) {
      this.pauseLook = false
      this.pauseControls?.dispose()
      this.pauseControls = undefined
    }
    if (!controls || !this.camera) return
    const pivot = this.cameraLook.clone()
    const config = this.resolveLookConfig(pivot)
    controls.enableDamping = true
    controls.dampingFactor = 0.08
    controls.enablePan = false
    controls.rotateSpeed = 0.8
    controls.zoomSpeed = 0.9
    controls.minDistance = config.minDistance
    controls.maxDistance = config.maxDistance
    controls.target.copy(pivot)
    controls.enabled = true
    this.freeLimits = config.limits
    this.freeBaseDistance = config.baseDistance
    this.camera.lookAt(controls.target)
    controls.update()
  }

  private updateFreeLook(): void {
    const controls = this.freeControls
    const camera = this.camera
    if (!controls || !camera || !controls.enabled) return
    controls.update()
    if (this.freeLimits) this.pushOutOfObstacles(camera.position, this.freeLimits)
    camera.lookAt(controls.target)
    this.cameraLook.copy(controls.target)
  }

  /** 暂停期间允许拖拽旋转与滚轮缩放；继续播放时关闭控制并平滑回位 */
  setPauseLook(enabled: boolean): void {
    if (!this.camera || !this.renderer) return
    if (enabled === this.pauseLook) return
    if (enabled) {
      if (this.freeLook) return
      this.enablePauseLook()
    } else {
      this.disablePauseLook()
    }
  }

  /** 根据当前注视点、镜头距离与场景碰撞体，计算暂停/结束自由观察的统一限制 */
  private resolveLookConfig(pivot: THREE.Vector3): {
    limits: PauseLookLimits
    baseDistance: number
    minDistance: number
    maxDistance: number
  } {
    const camera = this.camera
    const baseDistance = Math.max(camera ? camera.position.distanceTo(pivot) : 1, 1e-4)
    const mission = this.apollo ?? this.mars ?? this.packRuntime
    const provider = mission as unknown as { getPauseLookLimits?: () => PauseLookLimits } | undefined
    const limits = provider?.getPauseLookLimits?.() ?? { spheres: [], minDistance: 0.01, maxDistance: 2000 }
    // 拉近时保留一定距离，避免以偏右的注视点为轴把主体顶出画面
    const minDistance = Math.min(baseDistance, Math.max(limits.minDistance, baseDistance * 0.35))
    const maxDistance = Math.max(minDistance, Math.min(limits.maxDistance, baseDistance * 2.4))
    return { limits, baseDistance, minDistance, maxDistance }
  }

  private enablePauseLook(): void {
    const camera = this.camera
    const renderer = this.renderer
    if (!camera || !renderer) return
    const pivot = this.cameraLook.clone()
    const config = this.resolveLookConfig(pivot)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.08
    controls.enablePan = false
    controls.rotateSpeed = 0.8
    controls.zoomSpeed = 0.9
    controls.minDistance = config.minDistance
    controls.maxDistance = config.maxDistance
    controls.target.copy(pivot)
    controls.update()

    this.pauseControls = controls
    this.pauseLimits = config.limits
    this.pauseBaseDistance = config.baseDistance
    this.pauseLook = true
    this.pauseReturning = false
  }

  private disablePauseLook(): void {
    if (!this.pauseLook) return
    this.pauseLook = false
    this.pauseControls?.dispose()
    this.pauseControls = undefined
    if (this.pauseLimits) {
      this.pauseReturning = true
      this.pauseReturnStart = performance.now()
    }
  }

  private updatePauseLook(): void {
    const controls = this.pauseControls
    const camera = this.camera
    if (!controls || !camera) return
    controls.update()
    if (this.pauseLimits) this.pushOutOfObstacles(camera.position, this.pauseLimits)
    camera.lookAt(controls.target)
    this.cameraLook.copy(controls.target)
  }

  /** 暂停时把屏幕坐标转换为射线交给场景包，由运行时判定命中的舰机目标 */
  pick(clientX: number, clientY: number): string | null {
    const runtime = this.packRuntime
    const camera = this.camera
    const canvas = this.renderer?.domElement
    if (!runtime?.pickAt || !camera || !canvas) return null
    const rect = canvas.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return null
    camera.updateMatrixWorld()
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    )
    return runtime.pickAt(camera, ndc)
  }

  /** 把相机推出所有禁入球体并抬到地面之上，避免旋转/缩放穿入天体与主体模型 */
  private pushOutOfObstacles(position: THREE.Vector3, limits: PauseLookLimits): void {
    for (const sphere of limits.spheres) {
      const dx = position.x - sphere.center.x
      const dy = position.y - sphere.center.y
      const dz = position.z - sphere.center.z
      const radius = sphere.radius
      const distSq = dx * dx + dy * dy + dz * dz
      if (distSq >= radius * radius) continue
      const dist = Math.sqrt(distSq)
      if (dist < 1e-6) {
        position.set(sphere.center.x, sphere.center.y + radius, sphere.center.z)
      } else {
        const scale = radius / dist
        position.set(sphere.center.x + dx * scale, sphere.center.y + dy * scale, sphere.center.z + dz * scale)
      }
    }
    if (limits.minY !== undefined && position.y < limits.minY) position.y = limits.minY
  }

  setAnimationPaused(paused: boolean): void {
    this.animationPaused = paused
  }

  fade(to: number): void {
    if (!this.fadeNode) return
    const mat = this.fadeNode.material as THREE.MeshBasicMaterial
    mat.opacity = Math.max(0, Math.min(1, to))
    this.fadeNode.visible = mat.opacity > 0.001
  }

  resize(): void {
    if (!this.renderer || !this.camera || !this.host) return
    const w = this.host.clientWidth || window.innerWidth
    const h = this.host.clientHeight || window.innerHeight
    this.renderer.setSize(w, h)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
  }

  dispose(): void {
    cancelAnimationFrame(this.raf)
    window.removeEventListener('resize', this.onResize)
    this.controls?.dispose()
    this.freeControls?.dispose()
    this.pauseControls?.dispose()
    this.packRuntime?.dispose()
    this.scene?.traverse((object) => {
      if (object instanceof THREE.Mesh || object instanceof THREE.Points || object instanceof THREE.Line) {
        object.geometry.dispose()
        const materials = Array.isArray(object.material) ? object.material : [object.material]
        for (const material of materials) {
          if ('map' in material && material.map instanceof THREE.Texture) material.map.dispose()
          material.dispose()
        }
      }
    })
    this.renderer?.dispose()
    this.renderer?.domElement.parentElement?.removeChild(this.renderer.domElement)
    this.renderer = undefined
    this.scene = undefined
    this.camera = undefined
  }
}
