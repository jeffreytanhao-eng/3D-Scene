import * as THREE from 'three'
import { APOLLO_ACT_MS, type ApolloActId } from '@/scenes/apollo'
import { createCelestialMesh, createEarthClouds, createRoundPointTexture } from './celestial'
import { METER } from './apolloModels'
import { loadLunarModuleModel } from './apolloLunarModule'
import { loadApolloRocketModel, type ApolloRocketModel, type SlaPanel } from './apolloModelLoader'
import { visibleBoundingSphere, type PauseLookLimits, type PauseLookSphere } from './pauseLook'

const EARTH_RADIUS = 0.62
const MOON_RADIUS = 0.3
const EARTH_CENTER = new THREE.Vector3(-1.75, 0, 0)
const MOON_CENTER = new THREE.Vector3(1.6, 0.42, 0)
const ORBIT_RADIUS = 0.42
const UP = new THREE.Vector3(0, 1, 0)
/** 发射场方向：朝向镜头一侧，保证起飞过程可见 */
const PAD_DIR = new THREE.Vector3(0.5, 0.42, 0.76).normalize()
/** 静海着陆点方向：朝向镜头，落在月球圆面偏下位置 */
const LAND_DIR = new THREE.Vector3(-0.34, 0.16, 0.93).normalize()
/** 登月舱在场景中略微放大，保证远景镜头里仍能辨认 */
const LM_DISPLAY_SCALE = 2.4
/** 登月舱总高（场景单位）：官方模型按 7.04 m 等比缩放到同一显示尺寸 */
const LM_HEIGHT = 7.04 * METER * LM_DISPLAY_SCALE
/** 指令/服务舱总长（场景单位），与模型加载器归一后的长度一致 */
const CSM_LENGTH = 11.3 * METER
/** 指令舱在月球轨道上等待会合的位置角 */
const CSM_ANGLE = 1.02
/** 绕自身 X 轴翻转 180°：用于登月舱/上升级与指令舱头对头对接 */
const FLIP = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI)

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value))
}

/** 平滑插值：用于镜头与动作的加减速 */
function smooth(value: number): number {
  const t = clamp01(value)
  return t * t * (3 - 2 * t)
}

function lerp(from: number, to: number, k: number): number {
  return from + (to - from) * k
}

/** 等距圆柱贴图：把经纬度换算成球面上的单位方向（与 Three 球体 UV 对应） */
function geoDirection(latitude: number, longitude: number): THREE.Vector3 {
  const phi = ((longitude + 180) / 360) * Math.PI * 2
  const theta = ((90 - latitude) / 180) * Math.PI
  return new THREE.Vector3(
    -Math.cos(phi) * Math.sin(theta),
    Math.cos(theta),
    Math.sin(phi) * Math.sin(theta)
  )
}

interface FadeMaterial {
  material: THREE.Material
  baseOpacity: number
}

interface Debris {
  group: THREE.Object3D
  velocity: THREE.Vector3
  spin: THREE.Vector3
  age: number
  materials: FadeMaterial[]
}

/** 分离部件：抛离后先漂移一小段，再在约 2 秒内渐隐消失 */
const DEBRIS_FADE_START = 0.6
const DEBRIS_FADE_END = 2.8

interface Visibility {
  stage1: boolean
  stage2: boolean
  s4b: boolean
  sla: boolean
  tower: boolean
  csm: boolean
  lm: boolean
  ascent: boolean
}

/**
 * 阿波罗十一号四幕场景：地球发射 → 奔月与登月舱着陆 → 月面停留 → 上升会合返航。
 * 背景只保留地球与月球（沿用太阳系真实贴图），其余天体远离画面。
 */
export class ApolloScene {
  /** 每帧交给渲染适配器的相机目标 */
  readonly cameraGoal = new THREE.Vector3()
  readonly lookGoal = new THREE.Vector3()
  /** 全部模型加载完成（渲染适配器会等待它，避免首帧出现旧模型） */
  readonly ready: Promise<void>

  private rocket!: ApolloRocketModel
  private lm!: THREE.Group
  private ascent!: THREE.Group
  private ascentHeight: number
  private readonly transfer: THREE.CatmullRomCurve3
  private readonly descentCurve: THREE.CatmullRomCurve3
  private liftCurve: THREE.CatmullRomCurve3
  private returnCurve: THREE.CatmullRomCurve3
  private readonly ringU: THREE.Vector3
  private readonly ringV: THREE.Vector3
  private readonly landing: THREE.Vector3
  private readonly transferLine: THREE.Line
  private readonly orbitLine: THREE.Line
  private readonly descentLine: THREE.Line
  private readonly returnLine: THREE.Line
  private readonly launchPlume: THREE.Sprite
  private readonly descentPlume: THREE.Sprite
  private readonly ascentPlume: THREE.Sprite

  private phase: ApolloActId = 'launch'
  private time = 0
  private debris: Debris[] = []
  private dropped = { stage1: false, stage2: false, tower: false, sla: false, s4b: false, ascent: false }
  /** 结尾巡航：保持返航大景，只做缓慢滚转与镜头推进，飞船与地球的距离不变 */
  private cruiseBase?: { position: THREE.Vector3; quaternion: THREE.Quaternion }
  private cruiseTime = 0
  private cruiseRoll = 0

  constructor(private readonly scene: THREE.Scene) {
    // 地球与月球：与太阳系页同源贴图，等比放大并各自缓慢自转
    const earth = createCelestialMesh('earth', EARTH_RADIUS, 96)
    earth.position.copy(EARTH_CENTER)
    // 把贴图转到美国佛罗里达（肯尼迪航天中心 39A）正对发射场方向，让火箭从真实地点起飞
    earth.quaternion.setFromUnitVectors(geoDirection(28.6, -80.6), PAD_DIR)
    earth.add(createEarthClouds(EARTH_RADIUS))
    const atmosphere = new THREE.Mesh(
      new THREE.SphereGeometry(EARTH_RADIUS * 1.025, 48, 32),
      new THREE.MeshBasicMaterial({ color: 0x4b8fe0, transparent: true, opacity: 0.14, side: THREE.BackSide })
    )
    earth.add(atmosphere)
    scene.add(earth)

    const moon = createCelestialMesh('moon', MOON_RADIUS, 96)
    moon.position.copy(MOON_CENTER)
    scene.add(moon)

    // 月球轨道平面：让轨道线从镜头方向看接近正圆
    const ringNormal = new THREE.Vector3(0.16, 0.5, 0.85).normalize()
    const entryDir = new THREE.Vector3(-0.78, 0.34, 0.3).normalize()
    const ringU = entryDir.clone().addScaledVector(ringNormal, -entryDir.dot(ringNormal)).normalize()
    this.ringU = ringU
    this.ringV = new THREE.Vector3().crossVectors(ringNormal, ringU).normalize()
    // 入轨点必须落在环月轨道面上，并与环月切向平滑衔接；否则转移末段会偏离轨道线
    const orbitEntry = MOON_CENTER.clone().addScaledVector(ringU, ORBIT_RADIUS)
    const entryApproach = orbitEntry.clone().addScaledVector(this.orbitTangent(0), -0.55)

    // 地月转移轨道：从发射台起飞，绕地球加速后平滑切入环月轨道
    const pad = EARTH_CENTER.clone().addScaledVector(PAD_DIR, EARTH_RADIUS)
    this.transfer = new THREE.CatmullRomCurve3([
      pad,
      pad.clone().add(new THREE.Vector3(0.01, 0.1, 0.02)),
      pad.clone().add(new THREE.Vector3(0.08, 0.32, 0.06)),
      new THREE.Vector3(-0.72, 0.95, 0.34),
      new THREE.Vector3(0.1, 1.3, 0.3),
      new THREE.Vector3(0.92, 1.06, 0.18),
      entryApproach,
      orbitEntry
    ])

    this.landing = MOON_CENTER.clone().addScaledVector(LAND_DIR, MOON_RADIUS + 0.0016)
    const descentStart = MOON_CENTER.clone().addScaledVector(LAND_DIR, 0.44).addScaledVector(ringU, 0.07)
    const descentMid = MOON_CENTER.clone().addScaledVector(LAND_DIR, 0.355).addScaledVector(ringU, 0.025)
    this.descentCurve = new THREE.CatmullRomCurve3([descentStart, descentMid, this.landing])

    // 上升级从月面起飞，追到轨道上的指令舱；随后指令舱独自返回地球
    this.ascentHeight = 3.5 * METER * LM_DISPLAY_SCALE
    this.liftCurve = this.buildLiftCurve()
    this.returnCurve = this.buildReturnCurve()

    this.transferLine = this.createPathLine(this.transfer.getPoints(180))
    this.orbitLine = this.createPathLine(this.ringPoints())
    this.descentLine = this.createPathLine(this.descentCurve.getPoints(70))
    this.returnLine = this.createPathLine(this.returnCurve.getPoints(140))

    this.launchPlume = this.createPlume(0.075)
    this.descentPlume = this.createPlume(0.05)
    this.ascentPlume = this.createPlume(0.045)

    this.ready = this.loadModels()
  }

  private buildLiftCurve(): THREE.CatmullRomCurve3 {
    const dockBase = this.dockBasePoint()
    // 上升级从下降级顶部起飞，起点必须与月面停靠时的位置一致，避免穿入下降级
    const liftStart = this.landing.clone().addScaledVector(LAND_DIR, this.ascentHeight)
    const liftMid = MOON_CENTER.clone().addScaledVector(LAND_DIR, 0.34).addScaledVector(this.ringU, 0.09)
    return new THREE.CatmullRomCurve3([liftStart, liftMid, dockBase])
  }

  private buildReturnCurve(): THREE.CatmullRomCurve3 {
    return new THREE.CatmullRomCurve3([
      this.orbitPoint(CSM_ANGLE),
      new THREE.Vector3(0.9, 0.98, 0.22),
      new THREE.Vector3(0.05, 1.2, 0.26),
      new THREE.Vector3(-0.95, 0.85, 0.3),
      EARTH_CENTER.clone().addScaledVector(PAD_DIR, EARTH_RADIUS * 1.9)
    ])
  }

  /** 上升级与指令舱对接时，上升级底部所在的点（其顶部正好贴到指令舱前端） */
  private dockBasePoint(): THREE.Vector3 {
    const dockPoint = this.orbitPoint(CSM_ANGLE)
    const dockTangent = this.orbitTangent(CSM_ANGLE)
    return dockPoint.clone().addScaledVector(dockTangent, CSM_LENGTH + this.ascentHeight)
  }

  private addRocket(rocket: ApolloRocketModel): void {
    this.scene.add(rocket.stage1, rocket.stage2, rocket.s4b, rocket.csm, rocket.tower)
    for (const panel of rocket.slaPanels) this.scene.add(panel.group)
  }

  setPhase(phase: string): void {
    const next: ApolloActId = phase === 'descend' || phase === 'surface' || phase === 'return' ? phase : 'launch'
    if (next === this.phase && next !== 'launch') return
    this.phase = next
    this.time = 0
    this.debris = []
    if (this.rocket) {
      const groups: THREE.Object3D[] = [
        this.rocket.tower, this.rocket.stage1, this.rocket.stage2, this.rocket.s4b,
        ...this.rocket.slaPanels.map((panel) => panel.group), this.ascent
      ]
      for (const group of groups) this.resetFade(group)
    }
    this.dropped = { stage1: false, stage2: false, tower: false, sla: false, s4b: false, ascent: false }
    this.cruiseBase = undefined
    this.cruiseTime = 0
    this.cruiseRoll = 0
  }

  /** 直接加载最终使用的箭体与登月舱模型，不再渲染任何程序化占位模型 */
  private async loadModels(): Promise<void> {
    const [rocket, lunar] = await Promise.all([loadApolloRocketModel(), loadLunarModuleModel(LM_HEIGHT)])
    if (!rocket) throw new Error('阿波罗箭体模型加载失败')
    if (!lunar) throw new Error('阿波罗登月舱模型加载失败')
    this.rocket = rocket
    this.addRocket(rocket)
    this.lm = lunar.descent
    this.ascent = lunar.ascent
    this.scene.add(this.lm, this.ascent)
    this.ascentHeight = lunar.ascentBaseY

    // 上升级高度变化后，重新生成会合与返航轨道
    this.liftCurve = this.buildLiftCurve()
    this.returnCurve = this.buildReturnCurve()
    this.returnLine.geometry.dispose()
    this.returnLine.geometry = new THREE.BufferGeometry().setFromPoints(this.returnCurve.getPoints(140))
    this.returnLine.computeLineDistances()
    this.update(0)
  }

  update(dt: number): void {
    const duration = APOLLO_ACT_MS[this.phase] / 1000
    this.time = Math.min(this.time + dt, duration)
    const progress = duration > 0 ? this.time / duration : 1

    // 地球与月球保持固定朝向：地球贴图上的佛州发射场、月球上的静海着陆点才不会漂移
    this.updateDebris(dt)

    if (this.phase === 'return' && this.time >= duration) {
      if (!this.cruiseBase) {
        this.updateReturn(1)
        this.cruiseBase = { position: this.rocket.csm.position.clone(), quaternion: this.rocket.csm.quaternion.clone() }
      }
      this.updateCruise(dt)
      return
    }

    if (this.phase === 'launch') this.updateLaunch(progress)
    else if (this.phase === 'descend') this.updateDescend(progress)
    else if (this.phase === 'surface') this.updateSurface(progress)
    else this.updateReturn(progress)
  }

  /** 返航结束后的常驻镜头：飞船持续向地球方向“飞行”，但位置与地球距离固定，只保留运动感。 */
  private updateCruise(dt: number): void {
    const base = this.cruiseBase
    if (!base) return
    this.cruiseTime += dt
    const t = this.cruiseTime

    // 飞船：原位缓慢滚转并轻微起伏，像在无动力滑行
    this.cruiseRoll += dt * 0.1
    const roll = new THREE.Quaternion().setFromAxisAngle(UP, this.cruiseRoll)
    const csm = this.rocket.csm
    csm.position.copy(base.position).addScaledVector(UP, Math.sin(t * 0.45) * 0.008)
    csm.quaternion.copy(base.quaternion).multiply(roll)

    // 镜头：保持结尾的地月大景，缓慢前推并轻微横移，用视差体现移动感
    const advance = 0.04 * (0.5 - 0.5 * Math.cos(t * 0.09))
    const sway = Math.sin(t * 0.11) * 0.06
    this.cameraGoal.set(0.2, 1.8, 3.6)
      .multiplyScalar(1 - advance)
      .addScaledVector(new THREE.Vector3(1, 0, 0), sway)
    this.lookGoal.set(-0.05, 0.32, 0)
  }

  /** 第一幕：土星五号从地球起飞，逃逸塔抛离，一二级依次分离，末级带着飞船奔向月球。 */
  private updateLaunch(u: number): void {
    const climb = Math.pow(clamp01((u - 0.05) / 0.95), 0.9)
    const travel = 0.72 * climb
    const position = this.transfer.getPoint(travel)
    const tangent = this.transfer.getTangent(travel).normalize()
    const quaternion = new THREE.Quaternion().setFromUnitVectors(UP, tangent)

    const sepTower = u >= 0.11
    const sep1 = u >= 0.38
    const sep2 = u >= 0.60
    const rocket = this.rocket
    this.setVisibility({
      stage1: true, stage2: true, s4b: true, sla: true, csm: true,
      tower: true, lm: false, ascent: false
    })

    if (!sepTower) {
      this.pose(rocket.tower, position, quaternion, rocket.offsets.tower)
    } else if (!this.dropped.tower) {
      this.dropped.tower = true
      const side = new THREE.Vector3().crossVectors(tangent, UP).normalize()
      this.drop(
        rocket.tower,
        position,
        quaternion,
        rocket.offsets.tower,
        tangent.clone().multiplyScalar(0.05).addScaledVector(side, 0.085),
        new THREE.Vector3(0.6, 0.35, 0.5)
      )
    }

    if (!sep1) {
      this.pose(rocket.stage1, position, quaternion, 0)
    } else if (!this.dropped.stage1) {
      this.dropped.stage1 = true
      this.drop(
        rocket.stage1,
        position,
        quaternion,
        0,
        tangent.clone().multiplyScalar(-0.075),
        new THREE.Vector3(0.32, 0.2, 0.42)
      )
    }
    if (!sep2) {
      this.pose(rocket.stage2, position, quaternion, rocket.offsets.stage2)
    } else if (!this.dropped.stage2) {
      this.dropped.stage2 = true
      this.drop(
        rocket.stage2,
        position,
        quaternion,
        rocket.offsets.stage2,
        tangent.clone().multiplyScalar(-0.07),
        new THREE.Vector3(0.26, 0.18, 0.36)
      )
    }
    this.pose(rocket.s4b, position, quaternion, rocket.offsets.s4b)
    for (const panel of rocket.slaPanels) this.posePanel(panel, position, quaternion)
    this.pose(rocket.csm, position, quaternion, rocket.offsets.csm)

    const activeOffset = sep2 ? rocket.offsets.s4b : sep1 ? rocket.offsets.stage2 : 0
    this.placePlume(this.launchPlume, position, quaternion, activeOffset - 0.004, u > 0.06 && u < 0.995)
    this.descentPlume.visible = false
    this.ascentPlume.visible = false

    this.transferLine.visible = true
    this.orbitLine.visible = false
    this.descentLine.visible = false
    this.returnLine.visible = false

    const distance = lerp(0.75, 2.05, smooth(clamp01(u / 0.9)))
    this.aim(position, distance, new THREE.Vector3(0.52, 0.34, 0.9).normalize())
  }

  /**
   * 第二幕：飞船以“指令/服务舱 + 登月舱”对接组合体飞抵月球并进入环月轨道（历史上 S-IVB
   * 与适配段在奔月前就已抛离）；进入轨道后登月舱才与指令舱分离，翻转并点燃下降发动机落向静海。
   */
  private updateDescend(u: number): void {
    const arrive = 0.22
    const sep = 0.3
    const angle = 0.9 * smooth(clamp01((u - arrive) / (1 - arrive)))

    let position: THREE.Vector3
    let quaternion: THREE.Quaternion
    if (u < arrive) {
      const travel = 0.72 + 0.28 * smooth(clamp01(u / arrive))
      position = this.transfer.getPoint(travel)
      const transferQuaternion = new THREE.Quaternion().setFromUnitVectors(
        UP,
        this.transfer.getTangent(travel).normalize()
      )
      // 接近月球时逐渐转入环月轨道切向：转移轨道末段切向指向月面，若继续沿切向摆放对接组合体，
      // 指令舱与登月舱会插入月球。提前对齐轨道切向并平滑过渡，避免穿模与到达时的姿态跳变。
      const orbitQuaternion = new THREE.Quaternion().setFromUnitVectors(UP, this.orbitTangent(0))
      const align = smooth(clamp01((travel - 0.82) / 0.18))
      quaternion = transferQuaternion.slerp(orbitQuaternion, align)
    } else {
      position = this.orbitPoint(angle)
      quaternion = new THREE.Quaternion().setFromUnitVectors(UP, this.orbitTangent(angle))
    }

    const separated = u >= sep
    const rocket = this.rocket
    this.setVisibility({
      stage1: false, stage2: false, s4b: false, sla: false, tower: false,
      csm: true, lm: true, ascent: true
    })

    // 分离前：指令舱与登月舱保持头对头对接，一起沿地月转移轨道飞行并进入环月轨道
    const csmSettle = separated ? smooth(clamp01((u - sep) / 0.1)) : 0
    this.pose(rocket.csm, position, quaternion, rocket.offsets.csm * (1 - csmSettle))

    const attach = position.clone().add(this.localUp(quaternion, rocket.offsets.csm + CSM_LENGTH))
    const dockedQuaternion = quaternion.clone().multiply(FLIP)
    const dockedPosition = attach.clone().add(this.localUp(quaternion, LM_HEIGHT))
    let lmPosition = dockedPosition
    let lmQuaternion = dockedQuaternion
    if (separated) {
      const descentProgress = smooth(clamp01((u - sep) / (0.88 - sep)))
      const target = this.descentCurve.getPoint(descentProgress)
      const targetQuaternion = new THREE.Quaternion().setFromUnitVectors(
        UP,
        target.clone().sub(MOON_CENTER).normalize()
      )
      const blend = smooth(clamp01((u - sep) / 0.1))
      lmPosition = new THREE.Vector3().lerpVectors(dockedPosition, target, blend)
      lmQuaternion = dockedQuaternion.clone().slerp(targetQuaternion, blend)
    }
    this.lm.position.copy(lmPosition)
    this.lm.quaternion.copy(lmQuaternion)
    this.ascent.position.copy(lmPosition).add(this.localUp(lmQuaternion, this.ascentHeight))
    this.ascent.quaternion.copy(lmQuaternion)

    this.launchPlume.visible = false
    this.placePlume(this.descentPlume, lmPosition, lmQuaternion, -0.006, separated && u < 0.88)
    this.ascentPlume.visible = false

    this.transferLine.visible = u < arrive
    this.orbitLine.visible = true
    this.descentLine.visible = separated
    this.returnLine.visible = false

    const distance = u < 0.8
      ? lerp(1.25, 0.92, smooth(u / 0.8))
      : lerp(0.92, 0.26, smooth((u - 0.8) / 0.2))
    const subject = u < 0.72
      ? MOON_CENTER.clone()
      : MOON_CENTER.clone().lerp(this.landing, smooth((u - 0.72) / 0.28))
    this.aim(subject, distance, new THREE.Vector3(0.34, 0.24, 0.95).normalize(), 0.16)
  }

  /** 第三幕：登月舱停在月面，镜头贴着月面缓慢环绕。 */
  private updateSurface(u: number): void {
    const up = this.landing.clone().sub(MOON_CENTER).normalize()
    const quaternion = new THREE.Quaternion().setFromUnitVectors(UP, up)
    this.setVisibility({
      stage1: false, stage2: false, s4b: false, sla: false, tower: false,
      csm: true, lm: true, ascent: true
    })

    this.lm.position.copy(this.landing)
    this.lm.quaternion.copy(quaternion)
    this.ascent.position.copy(this.landing).add(this.localUp(quaternion, this.ascentHeight))
    this.ascent.quaternion.copy(quaternion)

    const orbitAngle = 0.9 + u * 0.12
    this.pose(
      this.rocket.csm,
      this.orbitPoint(orbitAngle),
      new THREE.Quaternion().setFromUnitVectors(UP, this.orbitTangent(orbitAngle)),
      0
    )

    this.launchPlume.visible = false
    this.descentPlume.visible = false
    this.ascentPlume.visible = false
    this.transferLine.visible = false
    this.orbitLine.visible = true
    this.descentLine.visible = false
    this.returnLine.visible = false

    // 相机绕月面缓慢移动，用月面弧线做背景
    const side = new THREE.Vector3().crossVectors(up, UP).normalize()
    const side2 = new THREE.Vector3().crossVectors(up, side).normalize()
    const swing = 0.55 + u * 0.7
    const direction = up.clone().multiplyScalar(0.42)
      .addScaledVector(side, Math.cos(swing) * 0.9)
      .addScaledVector(side2, Math.sin(swing) * 0.9)
      .normalize()
    this.aim(
      this.landing.clone().addScaledVector(up, 0.007),
      lerp(0.085, 0.062, smooth(u)),
      direction,
      0.14
    )
  }

  /** 第四幕：上升级离开月面与指令舱会合对接，随后指令舱启程返回地球。 */
  private updateReturn(u: number): void {
    const dock = 0.4
    const returnStart = 0.46
    const lift = smooth(clamp01((u - 0.04) / (dock - 0.04)))
    const dockBase = this.dockBasePoint()
    const dockQuaternion = new THREE.Quaternion().setFromUnitVectors(UP, this.orbitTangent(CSM_ANGLE))
    const dockedFlip = dockQuaternion.clone().multiply(FLIP)

    const liftPosition = this.liftCurve.getPoint(lift)
    const radial = liftPosition.clone().sub(MOON_CENTER).normalize()
    const radialQuaternion = new THREE.Quaternion().setFromUnitVectors(UP, radial)
    const ascentQuaternion = radialQuaternion.clone().slerp(dockedFlip, smooth(clamp01((lift - 0.72) / 0.28)))
    const ascentPosition = u < dock ? liftPosition : dockBase.clone()
    const ascentPose = u < dock ? ascentQuaternion : dockedFlip.clone()

    this.setVisibility({
      stage1: false, stage2: false, s4b: false, sla: false, tower: false,
      csm: true, lm: true, ascent: true
    })

    if (u >= 0.5 && !this.dropped.ascent) {
      // 对接完成后上升级被抛弃，留在月球轨道附近
      this.dropped.ascent = true
      this.ascent.position.copy(ascentPosition)
      this.ascent.quaternion.copy(ascentPose)
      const tangent = this.orbitTangent(CSM_ANGLE)
      this.drop(
        this.ascent,
        ascentPosition,
        ascentPose,
        0,
        tangent.clone().multiplyScalar(-0.035),
        new THREE.Vector3(0.2, 0.3, 0.25)
      )
    } else if (!this.dropped.ascent) {
      this.ascent.position.copy(ascentPosition)
      this.ascent.quaternion.copy(ascentPose)
    }

    // 下降级始终留在月面
    this.lm.position.copy(this.landing)
    this.lm.quaternion.copy(new THREE.Quaternion().setFromUnitVectors(UP, LAND_DIR))

    const csm = this.rocket.csm
    if (u < returnStart) {
      csm.position.copy(this.orbitPoint(CSM_ANGLE))
      csm.quaternion.copy(dockQuaternion)
    } else {
      const home = smooth(clamp01((u - returnStart) / (1 - returnStart)))
      csm.position.copy(this.returnCurve.getPoint(home))
      csm.quaternion.copy(
        new THREE.Quaternion().setFromUnitVectors(UP, this.returnCurve.getTangent(home).normalize())
      )
    }

    this.launchPlume.visible = false
    this.descentPlume.visible = false
    this.placePlume(this.ascentPlume, ascentPosition, ascentPose, -0.004, u > 0.06 && u < 0.44)

    this.transferLine.visible = false
    this.orbitLine.visible = true
    this.descentLine.visible = false
    this.returnLine.visible = u >= returnStart

    const focus = u < returnStart ? ascentPosition : csm.position
    this.aim(focus, lerp(0.3, 0.52, lift), new THREE.Vector3(0.55, 0.4, 0.85).normalize(), 0.14)
    // 结尾拉远到地月同框，飞船沿返回轨道飞向地球
    const pull = smooth(clamp01((u - 0.46) / 0.42))
    this.cameraGoal.lerp(new THREE.Vector3(0.2, 1.8, 3.6), pull)
    this.lookGoal.lerp(new THREE.Vector3(-0.05, 0.32, 0), pull)
  }

  private setVisibility(state: Visibility): void {
    this.rocket.stage1.visible = state.stage1
    this.rocket.stage2.visible = state.stage2
    this.rocket.s4b.visible = state.s4b
    for (const panel of this.rocket.slaPanels) panel.group.visible = state.sla
    this.rocket.tower.visible = state.tower
    this.rocket.csm.visible = state.csm
    this.lm.visible = state.lm
    this.ascent.visible = state.ascent
  }

  private pose(group: THREE.Object3D, position: THREE.Vector3, quaternion: THREE.Quaternion, offsetY: number): void {
    group.position.copy(position).add(this.localUp(quaternion, offsetY))
    group.quaternion.copy(quaternion)
  }

  private posePanel(panel: SlaPanel, position: THREE.Vector3, quaternion: THREE.Quaternion): void {
    panel.group.position.copy(position).add(panel.offset.clone().applyQuaternion(quaternion))
    panel.group.quaternion.copy(quaternion)
  }

  private localUp(quaternion: THREE.Quaternion, offsetY: number): THREE.Vector3 {
    return new THREE.Vector3(0, offsetY, 0).applyQuaternion(quaternion)
  }

  private drop(
    group: THREE.Object3D,
    position: THREE.Vector3,
    quaternion: THREE.Quaternion,
    offsetY: number,
    velocity: THREE.Vector3,
    spin: THREE.Vector3
  ): void {
    this.pose(group, position, quaternion, offsetY)
    group.visible = true
    this.debris.push({ group, velocity, spin, age: 0, materials: this.prepareFade(group) })
  }

  /** 为分离部件准备独立的淡出材质，避免影响仍在使用中的其它部件 */
  private prepareFade(group: THREE.Object3D): FadeMaterial[] {
    let entries = group.userData.fadeMaterials as FadeMaterial[] | undefined
    if (!entries) {
      entries = []
      const cache = new Map<THREE.Material, THREE.Material>()
      const cloneMaterial = (source: THREE.Material): THREE.Material => {
        let copy = cache.get(source)
        if (!copy) {
          copy = source.clone()
          copy.transparent = true
          copy.opacity = source.opacity
          cache.set(source, copy)
          entries!.push({ material: copy, baseOpacity: source.opacity })
        }
        return copy
      }
      group.traverse((child) => {
        if (!(child instanceof THREE.Mesh)) return
        child.material = Array.isArray(child.material)
          ? child.material.map(cloneMaterial)
          : cloneMaterial(child.material)
      })
      group.userData.fadeMaterials = entries
    } else {
      for (const entry of entries) entry.material.opacity = entry.baseOpacity
    }
    return entries
  }

  private resetFade(group: THREE.Object3D): void {
    const entries = group.userData.fadeMaterials as FadeMaterial[] | undefined
    if (!entries) return
    for (const entry of entries) entry.material.opacity = entry.baseOpacity
  }

  private updateDebris(dt: number): void {
    for (const item of this.debris) {
      item.age += dt
      item.group.position.addScaledVector(item.velocity, dt)
      item.group.rotateX(item.spin.x * dt)
      item.group.rotateY(item.spin.y * dt)
      item.group.rotateZ(item.spin.z * dt)
      const k = 1 - smooth(clamp01((item.age - DEBRIS_FADE_START) / (DEBRIS_FADE_END - DEBRIS_FADE_START)))
      for (const entry of item.materials) entry.material.opacity = entry.baseOpacity * k
    }
  }

  private placePlume(plume: THREE.Sprite, position: THREE.Vector3, quaternion: THREE.Quaternion, offsetY: number, visible: boolean): void {
    plume.position.copy(position).add(this.localUp(quaternion, offsetY))
    plume.visible = visible
    if (!visible) return
    const flicker = 0.85 + Math.random() * 0.3
    const base = plume.userData.base as number
    plume.scale.set(base * flicker, base * 2.1 * flicker, 1)
  }

  private createPlume(size: number): THREE.Sprite {
    const material = new THREE.SpriteMaterial({
      map: createRoundPointTexture(),
      color: 0xffd7a0,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
    const sprite = new THREE.Sprite(material)
    sprite.scale.set(size, size * 2.1, 1)
    sprite.userData.base = size
    sprite.visible = false
    this.scene.add(sprite)
    return sprite
  }

  private createPathLine(points: THREE.Vector3[]): THREE.Line {
    const geometry = new THREE.BufferGeometry().setFromPoints(points)
    const line = new THREE.Line(
      geometry,
      new THREE.LineDashedMaterial({
        color: 0xa8c6ff,
        dashSize: 0.032,
        gapSize: 0.026,
        transparent: true,
        opacity: 0.42
      })
    )
    line.computeLineDistances()
    this.scene.add(line)
    return line
  }

  private ringPoints(): THREE.Vector3[] {
    const points: THREE.Vector3[] = []
    for (let index = 0; index <= 160; index += 1) {
      points.push(this.orbitPoint((index / 160) * Math.PI * 2))
    }
    return points
  }

  private orbitPoint(angle: number): THREE.Vector3 {
    return MOON_CENTER.clone()
      .addScaledVector(this.ringU, Math.cos(angle) * ORBIT_RADIUS)
      .addScaledVector(this.ringV, Math.sin(angle) * ORBIT_RADIUS)
  }

  private orbitTangent(angle: number): THREE.Vector3 {
    return this.ringU.clone().multiplyScalar(-Math.sin(angle))
      .addScaledVector(this.ringV, Math.cos(angle))
      .normalize()
  }

  /** 暂停自由观察时的镜头约束：不穿入地球/月球，也不穿过当前可见的箭体、飞船与登月舱 */
  getPauseLookLimits(): PauseLookLimits {
    const spheres: PauseLookSphere[] = [
      { center: EARTH_CENTER.clone(), radius: EARTH_RADIUS * 1.025 + 0.02 },
      { center: MOON_CENTER.clone(), radius: MOON_RADIUS + 0.006 }
    ]
    const parts: THREE.Object3D[] = [
      this.rocket.stage1,
      this.rocket.stage2,
      this.rocket.s4b,
      this.rocket.csm,
      this.rocket.tower,
      ...this.rocket.slaPanels.map((panel) => panel.group),
      this.lm,
      this.ascent
    ]
    for (const part of parts) {
      const sphere = visibleBoundingSphere(part, 1.06)
      if (sphere) spheres.push(sphere)
    }
    return { spheres, minDistance: 0.012, maxDistance: 9 }
  }

  /** 镜头对准主体，并把画面主体略向左偏，为右侧信息卡留出空间 */
  private aim(subject: THREE.Vector3, distance: number, direction: THREE.Vector3, shift = 0.15): void {
    this.cameraGoal.copy(subject).addScaledVector(direction, distance)
    const forward = direction.clone().negate()
    const right = new THREE.Vector3().crossVectors(forward, UP).normalize()
    this.lookGoal.copy(subject).addScaledVector(right, distance * shift)
  }
}
