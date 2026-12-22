import * as THREE from 'three'
import { MARS_ACT_MS, type MarsActId } from '@/scenes/mars'
import { createCelestialMesh, createEarthClouds, createRoundPointTexture } from './celestial'
import { MARS_METER } from './marsModels'
import { buildTianwenDescent, buildTianwenOrbiter, type TianwenDescentParts } from './tianwenModels'
import {
  LANDER_DECK_TOP_Y,
  LANDER_HINGE_Y,
  LANDER_HINGE_Z,
  LANDER_RAMP_ANGLE,
  LANDER_RAMP_END_Y,
  LANDER_RAMP_LENGTH
} from './marsLander'
import { loadLongMarch5Model, loadZhurongModel, type LongMarch5Model } from './marsModelLoader'
import { visibleBoundingSphere, type PauseLookLimits, type PauseLookSphere } from './pauseLook'

const EARTH_RADIUS = 0.58
const MARS_RADIUS = 0.31
const EARTH_CENTER = new THREE.Vector3(-2.0, -0.1, 0)
const MARS_CENTER = new THREE.Vector3(1.72, 0.42, 0)
const ORBIT_RADIUS = 0.46
const UP = new THREE.Vector3(0, 1, 0)
/** 文昌航天发射场：北纬 19.6°、东经 110.95° */
const PAD_DIR = new THREE.Vector3(0.48, 0.4, 0.78).normalize()
/** 乌托邦平原南部着陆区：朝向镜头一侧，便于观察 */
const LAND_DIR = new THREE.Vector3(-0.32, 0.14, 0.94).normalize()
/** 着陆区附近已压平地形，平台直接落在基准球面上并留一点离地间隙 */
const LANDING_RADIUS = MARS_RADIUS + 0.0006
/** 各模型的显示比例：长五接近真实比例，探测器与火星车适度放大以便辨认 */
const ROCKET_SCALE = MARS_METER * 1.8
const ORBITER_SCALE = MARS_METER * 3
const LANDER_SCALE = MARS_METER * 2.0
/** 祝融号在平台上的行驶终点（平台局部坐标，米） */
const ROVER_DRIVE_END = 9.4
const RAMP_END_Z = LANDER_HINGE_Z + LANDER_RAMP_LENGTH * Math.cos(LANDER_RAMP_ANGLE)
const RAMP_SLOPE = Math.tan(LANDER_RAMP_ANGLE)

/** 第三幕关键节点（归一化进度）：着陆腿展开后快速完成动力减速、悬停与触地 */
const ROVER_SEP = 0.04
const CHUTE_START = 0.075
const CHUTE_FULL = 0.105
const HEAT_SEP = 0.14
const BACKSEP = 0.205
const HOVER_START = 0.30
const FINAL_START = 0.33
const LANDED = 0.36
const DRIVE_START = 0.40
const DRIVE_END = 0.83
const PULL_START = 0.83
const ROVER_ACT_SECONDS = MARS_ACT_MS.rover / 1000

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value))
}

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
  boosters: boolean
  core: boolean
  upper: boolean
  fairing: boolean
  orbiter: boolean
  shell: boolean
  platform: boolean
  rover: boolean
}

/** 平台局部坐标中，车体中心沿 +Z 行驶到 z 处时轮底所在的高度（米） */
function roverSurfaceHeight(z: number): number {
  if (z <= LANDER_HINGE_Z) return LANDER_DECK_TOP_Y
  if (z <= RAMP_END_Z) {
    return LANDER_HINGE_Y - (z - LANDER_HINGE_Z) * RAMP_SLOPE
  }
  return lerp(LANDER_RAMP_END_Y, 0.02, smooth((z - RAMP_END_Z) / 0.5))
}

/**
 * “向火星出发”三幕场景：文昌发射 → 奔火与环绕火星 → 着陆与祝融号巡视。
 * 背景只保留地球与火星（沿用太阳系真实贴图），其余天体远离画面。
 */
export class MarsScene {
  /** 每帧交给渲染适配器的相机目标 */
  readonly cameraGoal = new THREE.Vector3()
  readonly lookGoal = new THREE.Vector3()
  /** 镜头 up 方向：发射/环绕段用世界向上，着陆段改为当地天顶，保证平台与地平线端正 */
  readonly upGoal = new THREE.Vector3(0, 1, 0)
  /** 全部模型加载完成（渲染适配器会等待它，避免首帧出现旧模型） */
  readonly ready: Promise<void>

  private rocket!: LongMarch5Model
  private readonly orbiter: THREE.Group
  private readonly descent: TianwenDescentParts
  private rover!: THREE.Group
  private readonly transfer: THREE.CatmullRomCurve3
  private readonly descentCurve: THREE.CatmullRomCurve3
  private readonly ringU: THREE.Vector3
  private readonly ringV: THREE.Vector3
  private readonly landing: THREE.Vector3
  private readonly transferLine: THREE.Line
  private readonly orbitLine: THREE.Line
  private readonly descentLine: THREE.Line
  private readonly launchPlume: THREE.Sprite
  private readonly capturePlume: THREE.Sprite

  private phase: MarsActId = 'launch'
  private time = 0
  private debris: Debris[] = []
  private dropped = { boosters: false, core: false, fairing: false, upper: false }

  constructor(private readonly scene: THREE.Scene) {
    // 地球：贴图转到文昌正对发射方向，火箭从海南起飞
    const earth = createCelestialMesh('earth', EARTH_RADIUS, 96)
    earth.position.copy(EARTH_CENTER)
    earth.quaternion.setFromUnitVectors(geoDirection(19.6, 110.95), PAD_DIR)
    earth.add(createEarthClouds(EARTH_RADIUS))
    const atmosphere = new THREE.Mesh(
      new THREE.SphereGeometry(EARTH_RADIUS * 1.025, 48, 32),
      new THREE.MeshBasicMaterial({ color: 0x4b8fe0, transparent: true, opacity: 0.14, side: THREE.BackSide })
    )
    earth.add(atmosphere)
    scene.add(earth)

    // 着陆区地表压平，避免平台被随机起伏埋住或悬空
    const mars = createCelestialMesh('mars', MARS_RADIUS, 192, { direction: LAND_DIR, radius: 0.16 })
    mars.position.copy(MARS_CENTER)
    scene.add(mars)

    // 地火转移轨道：从文昌起飞，绕地球加速后奔向火星
    const pad = EARTH_CENTER.clone().addScaledVector(PAD_DIR, EARTH_RADIUS)
    const orbitEntry = MARS_CENTER.clone()
      .addScaledVector(new THREE.Vector3(-0.78, 0.34, 0.3).normalize(), ORBIT_RADIUS)
    this.transfer = new THREE.CatmullRomCurve3([
      pad,
      pad.clone().add(new THREE.Vector3(0.01, 0.1, 0.03)),
      pad.clone().add(new THREE.Vector3(0.07, 0.34, 0.07)),
      new THREE.Vector3(-1.0, 0.98, 0.32),
      new THREE.Vector3(0.0, 1.36, 0.3),
      new THREE.Vector3(0.95, 1.16, 0.2),
      orbitEntry
    ])

    // 火星轨道平面：从镜头方向看接近正圆
    const ringNormal = new THREE.Vector3(0.16, 0.5, 0.85).normalize()
    const ringU = orbitEntry.clone().sub(MARS_CENTER).normalize()
    ringU.addScaledVector(ringNormal, -ringU.dot(ringNormal)).normalize()
    this.ringU = ringU
    this.ringV = new THREE.Vector3().crossVectors(ringNormal, ringU).normalize()

    // 落点固定在压平的着陆区上
    this.landing = MARS_CENTER.clone().addScaledVector(LAND_DIR, LANDING_RADIUS)
    const descentStart = MARS_CENTER.clone().addScaledVector(LAND_DIR, 0.4).addScaledVector(ringU, 0.06)
    const descentMid = MARS_CENTER.clone().addScaledVector(LAND_DIR, 0.33).addScaledVector(ringU, 0.02)
    this.descentCurve = new THREE.CatmullRomCurve3([descentStart, descentMid, this.landing])

    // 环绕器与着陆过程模型：按已确认的细化模型直接构建，不再使用旧占位模型
    this.orbiter = buildTianwenOrbiter(ORBITER_SCALE)
    scene.add(this.orbiter)

    this.descent = buildTianwenDescent(LANDER_SCALE)
    this.descent.root.visible = false
    scene.add(this.descent.root)

    this.transferLine = this.createPathLine(this.transfer.getPoints(180))
    this.orbitLine = this.createPathLine(this.ringPoints())
    this.descentLine = this.createPathLine(this.descentCurve.getPoints(70))

    this.launchPlume = this.createPlume(0.075, 0xffd7a0)
    this.capturePlume = this.createPlume(0.05, 0x9fd0ff)

    this.ready = this.loadModels()
  }

  /** 直接加载最终使用的长征五号与祝融号模型，加载完成后才启动播放 */
  private async loadModels(): Promise<void> {
    const [rocket, rover] = await Promise.all([loadLongMarch5Model(ROCKET_SCALE), loadZhurongModel(LANDER_SCALE)])
    if (!rocket) throw new Error('长征五号模型加载失败')
    if (!rover) throw new Error('祝融号模型加载失败')
    this.rocket = rocket
    this.addRocket(rocket)
    this.rover = rover
    this.rover.visible = false
    this.scene.add(this.rover)
    this.update(0)
  }

  private addRocket(rocket: LongMarch5Model): void {
    this.scene.add(rocket.core, rocket.upper)
    for (const booster of rocket.boosters) this.scene.add(booster.group)
    for (const half of rocket.fairingHalves) this.scene.add(half.group)
  }

  setPhase(phase: string): void {
    const next: MarsActId = phase === 'orbit' || phase === 'rover' ? phase : 'launch'
    if (next === this.phase && next !== 'launch') return
    this.phase = next
    this.time = 0
    this.debris = []
    if (this.rocket) {
      const groups: THREE.Object3D[] = [
        this.rocket.core, this.rocket.upper,
        ...this.rocket.boosters.map((item) => item.group),
        ...this.rocket.fairingHalves.map((item) => item.group)
      ]
      for (const group of groups) this.resetFade(group)
    }
    this.dropped = { boosters: false, core: false, fairing: false, upper: false }
  }

  update(dt: number): void {
    const duration = MARS_ACT_MS[this.phase] / 1000
    this.time = Math.min(this.time + dt, duration)
    const progress = duration > 0 ? this.time / duration : 1

    // 地球与火星保持固定朝向：文昌发射场与乌托邦着陆点不会随贴图漂移
    this.updateDebris(dt)

    if (this.phase === 'launch') this.updateLaunch(progress)
    else if (this.phase === 'orbit') this.updateOrbit(progress)
    else this.updateRover(progress)
  }

  /** 第一幕：长征五号从文昌起飞，助推器、芯一级、整流罩与上面级依次分离，随后只有天问一号独自奔向火星。 */
  private updateLaunch(u: number): void {
    this.upGoal.copy(UP)
    const climb = Math.pow(clamp01((u - 0.04) / 0.96), 0.9)
    const travel = 0.7 * climb
    const position = this.transfer.getPoint(travel)
    const tangent = this.transfer.getTangent(travel).normalize()
    const quaternion = new THREE.Quaternion().setFromUnitVectors(UP, tangent)

    const sepBoosters = u >= 0.36
    const sepCore = u >= 0.52
    const sepFairing = u >= 0.78
    const sepUpper = u >= 0.82
    const rocket = this.rocket
    this.setVisibility({
      boosters: true, core: true, upper: true, fairing: true,
      orbiter: sepFairing, shell: false, platform: false, rover: false
    })

    // 芯一级
    if (!sepCore) {
      this.posePart(rocket.core, position, quaternion)
    } else if (!this.dropped.core) {
      this.dropped.core = true
      this.dropAt(
        rocket.core,
        position,
        quaternion,
        tangent.clone().multiplyScalar(-0.075),
        new THREE.Vector3(0.28, 0.18, 0.34)
      )
    }

    // 四枚助推器：各自沿径向向外抛离
    for (const booster of rocket.boosters) {
      const basePosition = position.clone().add(booster.offset.clone().applyQuaternion(quaternion))
      if (!sepBoosters) {
        booster.group.position.copy(basePosition)
        booster.group.quaternion.copy(quaternion)
      } else if (!this.dropped.boosters) {
        const outward = booster.offset.clone().setY(0)
        if (outward.lengthSq() < 1e-12) outward.set(1, 0, 0)
        outward.applyQuaternion(quaternion).normalize()
        this.dropAt(
          booster.group,
          basePosition,
          quaternion,
          tangent.clone().multiplyScalar(-0.045).addScaledVector(outward, 0.055),
          new THREE.Vector3(0.35, 0.25, 0.45)
        )
      }
    }
    if (sepBoosters) this.dropped.boosters = true

    // 上面级：整流罩抛离后短暂工作，随后与天问一号分离并渐隐，不再带着圆筒段飞向火星
    if (!sepUpper) {
      const upperPosition = position.clone().add(this.localUp(quaternion, rocket.offsets.upper))
      this.posePart(rocket.upper, upperPosition, quaternion)
    } else if (!this.dropped.upper) {
      this.dropped.upper = true
      const upperPosition = position.clone().add(this.localUp(quaternion, rocket.offsets.upper))
      const backward = new THREE.Vector3(0, -1, 0).applyQuaternion(quaternion)
      this.dropAt(
        rocket.upper,
        upperPosition,
        quaternion,
        tangent.clone().multiplyScalar(-0.03).addScaledVector(backward, 0.012),
        new THREE.Vector3(0.16, 0.1, 0.22)
      )
    }

    // 整流罩两半
    for (const half of rocket.fairingHalves) {
      const basePosition = position.clone().add(half.offset.clone().applyQuaternion(quaternion))
      if (!sepFairing) {
        half.group.position.copy(basePosition)
        half.group.quaternion.copy(quaternion)
      } else if (!this.dropped.fairing) {
        const outward = half.offset.clone().setY(0)
        if (outward.lengthSq() < 1e-12) outward.set(1, 0, 0)
        outward.applyQuaternion(quaternion).normalize()
        this.dropAt(
          half.group,
          basePosition,
          quaternion,
          tangent.clone().multiplyScalar(-0.028).addScaledVector(outward, 0.06),
          new THREE.Vector3(0.32, 0.22, 0.38)
        )
      }
    }
    if (sepFairing) this.dropped.fairing = true

    // 整流罩抛离后露出天问一号；上面级分离后镜头跟随天问一号继续飞向火星
    let orbiterPosition = position.clone()
    if (sepFairing) {
      orbiterPosition = position.clone().add(this.localUp(quaternion, rocket.offsets.orbiter + 1.15 * ORBITER_SCALE))
      this.posePart(this.orbiter, orbiterPosition, quaternion)
    }

    const activeOffset = sepCore ? rocket.offsets.upper : 0
    this.placePlume(this.launchPlume, position, quaternion, activeOffset - 0.002, u > 0.05 && !sepUpper)
    this.capturePlume.visible = false

    this.transferLine.visible = true
    this.orbitLine.visible = false
    this.descentLine.visible = false

    const baseDistance = lerp(0.5, 2.15, smooth(clamp01(u / 0.9)))
    const sepUpperProgress = clamp01((u - 0.82) / 0.12)
    const distance = lerp(baseDistance, 1.25, smooth(sepUpperProgress))
    const focus = position.clone().lerp(orbiterPosition, smooth(clamp01((u - 0.82) / 0.05)))
    this.aim(focus, distance, new THREE.Vector3(0.5, 0.34, 0.9).normalize(), 0.16)
  }

  /** 第二幕：天问一号独自飞抵火星，环绕器实施捕获后绕火星飞行，镜头以火星为中心。 */
  private updateOrbit(u: number): void {
    this.upGoal.copy(UP)
    const arrive = 0.26

    let position: THREE.Vector3
    let quaternion: THREE.Quaternion
    let tangentQuat: THREE.Quaternion
    if (u < arrive) {
      const travel = 0.7 + 0.3 * smooth(u / arrive)
      position = this.transfer.getPoint(travel)
      tangentQuat = new THREE.Quaternion().setFromUnitVectors(UP, this.transfer.getTangent(travel).normalize())
      quaternion = tangentQuat
    } else {
      const angle = 0.9 * smooth((u - arrive) / (1 - arrive))
      position = this.orbitPoint(angle)
      tangentQuat = new THREE.Quaternion().setFromUnitVectors(UP, this.orbitTangent(angle))
      quaternion = this.orbiterOrbitQuaternion(position)
    }

    const deployed = u >= arrive
    const rocket = this.rocket
    this.setVisibility({
      boosters: false, core: false,
      upper: false, fairing: false,
      orbiter: true, shell: false, platform: false, rover: false
    })

    // 巡航段只有天问一号：从堆叠位置平滑归位到转移轨道末端，抵达时正好接入环火轨道
    const cruiseOffset = (rocket.offsets.orbiter + 1.15 * ORBITER_SCALE) * (1 - smooth(u / arrive))
    const orbiterPosition = deployed
      ? position
      : position.clone().add(this.localUp(tangentQuat, cruiseOffset))
    this.posePart(this.orbiter, orbiterPosition, quaternion)

    this.launchPlume.visible = false
    this.placePlume(this.capturePlume, position, tangentQuat, -0.012, deployed && u < arrive + 0.12)

    this.transferLine.visible = u < arrive
    this.orbitLine.visible = true
    this.descentLine.visible = false

    const focus = deployed ? MARS_CENTER.clone() : orbiterPosition.clone().lerp(MARS_CENTER, 0.4)
    const distance = deployed
      ? lerp(1.05, 0.95, smooth((u - arrive) / (1 - arrive)))
      : lerp(1.25, 1.05, smooth(u / arrive))
    this.aim(focus, distance, new THREE.Vector3(0.34, 0.24, 0.94).normalize(), 0.16)
  }

  /** 第三幕：着陆巡视器与环绕器分离，进入舱开伞下降、抛大底、背罩分离后动力减速着陆，祝融号驶上火星表面，结尾拉远见地球。 */
  private updateRover(u: number): void {
    const up = LAND_DIR.clone()
    // 分离后环绕器沿轨道加速离开，避免近距离跟拍时环绕器占满前景
    const sepDrift = smooth(clamp01((u - ROVER_SEP) / 0.03))
    const orbitAngle = 0.9 + u * 0.16 + sepDrift * 0.42
    const orbiterPosition = this.orbitPoint(orbitAngle)
    const sepOrbiterPosition = this.orbitPoint(0.9 + ROVER_SEP * 0.16)
    this.posePart(this.orbiter, orbiterPosition, this.orbiterOrbitQuaternion(orbiterPosition))

    const separated = u >= ROVER_SEP
    const landed = u >= LANDED
    const driveT = clamp01((u - DRIVE_START) / (DRIVE_END - DRIVE_START))

    // 结尾拉远大景时环绕器与轨道线不再入画，避免遮挡地球与着陆区
    const showOrbiter = u < PULL_START
    this.setVisibility({
      boosters: false, core: false, upper: false, fairing: false,
      orbiter: showOrbiter, shell: separated,
      platform: landed, rover: landed
    })

    this.launchPlume.visible = false
    this.capturePlume.visible = false
    this.transferLine.visible = false
    this.orbitLine.visible = showOrbiter
    this.descentLine.visible = separated && !landed

    const forward = new THREE.Vector3(0, 0, 1).projectOnPlane(up).normalize()
    const right = new THREE.Vector3().crossVectors(up, forward).normalize()
    const landedBasis = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, forward))
    const d = this.descent

    // 下降段：根节点沿下降曲线运动，局部 +Y 始终指向当地天顶
    let descentPosition: THREE.Vector3 | null = null
    let descentUp = up.clone()
    if (separated && !landed) {
      const progress = smooth(clamp01((u - ROVER_SEP) / (LANDED - ROVER_SEP)))
      const target = this.descentCurve.getPoint(progress)
      const attach = sepOrbiterPosition
      const blend = smooth(clamp01(progress / 0.22))
      const position = new THREE.Vector3().lerpVectors(attach, target, blend)
      descentPosition = position
      const radial = position.clone().sub(MARS_CENTER).normalize()
      const localForward = forward.clone().projectOnPlane(radial).normalize()
      const localRight = new THREE.Vector3().crossVectors(radial, localForward).normalize()
      descentUp = radial
      d.root.position.copy(position)
      d.root.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(localRight, radial, localForward))
    } else if (landed) {
      d.root.position.copy(this.landing)
      d.root.quaternion.copy(landedBasis)
    } else {
      d.root.position.copy(sepOrbiterPosition)
      d.root.quaternion.copy(landedBasis)
    }

    if (landed) {
      this.upGoal.copy(up)
    } else if (separated) {
      const roll = smooth(clamp01((u - ROVER_SEP) / (CHUTE_START - ROVER_SEP)))
      this.upGoal.copy(UP).lerp(descentUp, roll).normalize()
    } else {
      this.upGoal.copy(UP)
    }

    // 进入段气动加热光晕
    const glowFade = clamp01(1 - (u - CHUTE_START) / 0.05)
    d.entryGlow.visible = separated && !landed && u < CHUTE_FULL + 0.01
    if (d.entryGlow.visible) {
      d.entryGlow.material.opacity = (0.72 + 0.12 * Math.sin(this.time * 26)) * glowFade
      const glowScale = 4.7 + 0.35 * Math.sin(this.time * 31)
      d.entryGlow.scale.set(glowScale, glowScale * 0.88, 1)
    }

    // 降落伞：弹出充气展开，背罩分离后收拢飘离
    const chuteP = clamp01((u - CHUTE_START) / (CHUTE_FULL - CHUTE_START))
    d.chuteGroup.visible = separated && !landed && u >= CHUTE_START
    if (d.chuteGroup.visible) {
      const inflate = 1 + 0.05 * Math.sin(chuteP * Math.PI) - 0.92 * Math.pow(1 - chuteP, 3)
      const backDt = Math.max(0, (u - BACKSEP) * ROVER_ACT_SECONDS * 0.8)
      const collapse = 1 - 0.62 * smooth(backDt / 1.5)
      d.chuteGroup.scale.setScalar(Math.max(0.06, inflate * collapse))
      const sway = 1 - smooth(backDt / 1.2)
      d.chuteGroup.rotation.z = Math.sin(this.time * 2.3) * 0.055 * sway
      d.chuteGroup.rotation.x = Math.cos(this.time * 1.7) * 0.035 * sway
    }

    // 防热大底：抛离后翻滚下坠
    if (!landed) {
      d.heatshield.visible = true
      const heatDt = Math.max(0, (u - HEAT_SEP) * ROVER_ACT_SECONDS * 0.75)
      if (u <= HEAT_SEP) {
        d.heatshield.position.set(0, d.rimY, 0)
        d.heatshield.rotation.set(0, 0, 0)
      } else {
        d.heatshield.position.set(0.9 * heatDt, d.rimY - 3.1 * heatDt - 2.7 * heatDt * heatDt, 0.5 * heatDt)
        d.heatshield.rotation.set(1.3 * heatDt, 0.3 * heatDt, 0.8 * heatDt)
      }
    } else {
      d.heatshield.visible = false
    }

    // 背罩：与平台分离后带着降落伞向上后方飘离
    if (!landed) {
      d.backshell.visible = true
      const backDt = Math.max(0, (u - BACKSEP) * ROVER_ACT_SECONDS * 0.8)
      if (u <= BACKSEP) {
        d.backshell.position.set(0, d.rimY, 0)
        d.backshell.rotation.set(0, 0, 0)
      } else {
        d.backshell.position.set(-2.3 * backDt, d.rimY + 5.4 * backDt + 3.0 * backDt * backDt, 1.1 * backDt)
        d.backshell.rotation.set(0.11 * backDt, 0.07 * backDt, 0.2 * backDt)
      }
    } else {
      d.backshell.visible = false
    }

    // 舱内折叠着陆器 → 背罩分离后切换为四条着陆腿展开的平台；双坡道在触地后展开
    d.stowed.visible = separated && !landed && u >= HEAT_SEP && u < BACKSEP
    const platformVisible = separated && u >= BACKSEP
    d.platform.visible = platformVisible
    for (const ramp of d.ramps) ramp.visible = landed
    if (platformVisible) {
      const powered = landed ? 0 : 1
      d.platform.rotation.z = Math.sin(this.time * 2.1) * 0.016 * powered
      d.platform.rotation.x = Math.sin(this.time * 1.7 + 0.5) * 0.012 * powered
    } else {
      d.platform.rotation.set(0, 0, 0)
    }

    // 主发动机喷流：动力减速 → 短悬停 → 缓速触地
    let throttle = 0
    if (separated && !landed && u >= BACKSEP) {
      if (u < HOVER_START) throttle = 1
      else if (u < FINAL_START) throttle = 0.55
      else throttle = 0.4 * clamp01(1 - (u - (LANDED - 0.012)) / 0.012)
    }
    d.plume.visible = throttle > 0.015
    if (d.plume.visible) {
      const flicker = 0.9 + 0.08 * Math.sin(this.time * 41) + 0.04 * Math.sin(this.time * 67 + 1.2)
      d.plume.scale.set(0.72 + 0.28 * throttle, 0.55 + 0.55 * throttle * flicker, 0.72 + 0.28 * throttle)
      for (const mat of d.plumeMats) {
        const base = mat.userData.baseOpacity as number
        mat.opacity = base * (0.45 + 0.55 * throttle) * flicker
      }
    }

    // 触地扬尘
    const dustElapsed = landed ? (u - LANDED) * ROVER_ACT_SECONDS : -1
    for (const sprite of d.dusts) {
      if (dustElapsed < 0 || dustElapsed > 2.4) {
        sprite.visible = false
        continue
      }
      sprite.visible = true
      const angle = sprite.userData.angle as number
      const radius = (sprite.userData.radius as number) + dustElapsed * 2.7
      sprite.position.set(Math.sin(angle) * radius, 0.32 + dustElapsed * 0.16, Math.cos(angle) * radius)
      const sc = 2.8 + dustElapsed * 4.2
      sprite.scale.set(sc, sc * 0.62, 1)
      sprite.material.opacity = 0.82 * (1 - dustElapsed / 2.4)
    }

    // 祝融号从平台中央平稳驶向坡道，再沿坡道下滑到火星表面
    let roverZ = 0
    if (landed) {
      const eased = smooth(driveT)
      roverZ = eased * ROVER_DRIVE_END
      let surfaceY = roverSurfaceHeight(roverZ)
      if (roverZ <= RAMP_END_Z) {
        const hingeBlend = smooth(clamp01((roverZ - (LANDER_HINGE_Z - 0.35)) / 0.7))
        surfaceY = lerp(LANDER_DECK_TOP_Y, surfaceY, hingeBlend)
      }
      const pitchUp = smooth(clamp01((roverZ - (LANDER_HINGE_Z - 0.55)) / 0.9))
      const pitchDown = smooth(clamp01((roverZ - (RAMP_END_Z - 0.45)) / 0.9))
      let roverPitch = LANDER_RAMP_ANGLE * pitchUp * (1 - pitchDown)
      const envelope = clamp01(Math.sin(Math.PI * clamp01(driveT)))
      const bumpY = (0.018 * Math.sin(roverZ * 4.6) + 0.008 * Math.sin(roverZ * 9.3 + 0.7)) * envelope
      const bumpPitch = 0.01 * Math.sin(roverZ * 6.4 + 0.4) * envelope
      const bumpRoll = 0.014 * Math.sin(roverZ * 5.1 + 1.2) * envelope
      const roverY = surfaceY + bumpY
      roverPitch += bumpPitch
      const roverRoll = bumpRoll

      const scale = LANDER_SCALE
      const theta = (roverZ * scale) / LANDING_RADIUS
      const rotate = new THREE.Quaternion().setFromAxisAngle(right, theta)
      const radial = up.clone().applyQuaternion(rotate)
      const localForward = forward.clone().applyQuaternion(rotate)
      const basis = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, radial, localForward))
      const pitchQuat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), roverPitch)
      const rollQuat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), roverRoll)
      this.rover.position.copy(MARS_CENTER).addScaledVector(radial, LANDING_RADIUS + roverY * scale)
      this.rover.quaternion.copy(basis).multiply(pitchQuat).multiply(rollQuat)
    }

    // 相机：下降全程跟踪着陆平台；着陆后随祝融号行驶；结尾平滑拉远，让地球出现在远方
    const swing = 0.55 + u * 0.5
    if (!landed) {
      const focusRoot = descentPosition ?? orbiterPosition
      const localSide = new THREE.Vector3().crossVectors(descentUp, UP).normalize()
      const localSide2 = new THREE.Vector3().crossVectors(descentUp, localSide).normalize()
      const chuteFrame = smooth(clamp01((u - CHUTE_START) / (CHUTE_FULL - CHUTE_START)))
        * (1 - smooth(clamp01((u - (BACKSEP - 0.015)) / 0.05)))
      // 分离时先给环绕器与进入舱一个中景，随后快速推近跟拍进入舱
      const approach = smooth(clamp01((u - ROVER_SEP) / (CHUTE_START - ROVER_SEP)))
      const focusMeters = lerp(1.3, 7.0, chuteFrame)
      let distance = lerp(lerp(0.15, 0.036, approach), 0.085, chuteFrame)
      const afterSep = smooth(clamp01((u - (BACKSEP - 0.015)) / 0.055))
      distance = lerp(distance, 0.034, afterSep)
      distance = lerp(distance, 0.048, smooth(clamp01((u - HOVER_START) / (LANDED - HOVER_START))))
      // 背罩分离后压低机位，侧面看清着陆腿、主发动机喷流与触地扬尘
      const poweredFrame = smooth(clamp01((u - (BACKSEP - 0.015)) / (HOVER_START - BACKSEP + 0.015)))
      const elevation = lerp(lerp(0.5, 0.58, approach), 0.24, poweredFrame)
      const direction = descentUp.clone().multiplyScalar(elevation)
        .addScaledVector(localSide, Math.cos(swing) * 0.65)
        .addScaledVector(localSide2, Math.sin(swing) * 0.65)
        .normalize()
      const subject = focusRoot.clone().addScaledVector(descentUp, focusMeters * LANDER_SCALE)
      this.aim(subject, distance, direction, 0.14, this.upGoal)
      return
    }

    const side = new THREE.Vector3().crossVectors(up, UP).normalize()
    const side2 = new THREE.Vector3().crossVectors(up, side).normalize()
    const driveBlend = smooth(driveT)
    const landedDir = up.clone().multiplyScalar(lerp(0.75, 0.46, driveBlend))
      .addScaledVector(side, Math.cos(swing) * 0.65)
      .addScaledVector(side2, Math.sin(swing) * 0.65)
      .normalize()
    const travel = roverZ * LANDER_SCALE
    const landedSubject = this.landing.clone()
      .addScaledVector(forward, 0.007 + travel * 0.82)
      .addScaledVector(up, 0.0032)
    const landedDistance = lerp(0.048, 0.044, smooth(clamp01(u / 0.9)))
    const landedAim = this.computeAim(landedSubject, landedDistance, landedDir, 0.14, up)
    const pull = smooth(clamp01((u - PULL_START) / (1 - PULL_START)))
    if (pull > 0) {
      const wide = this.wideShot()
      this.cameraGoal.lerpVectors(landedAim.camera, wide.camera, pull)
      this.lookGoal.lerpVectors(landedAim.look, wide.look, pull)
      // 拉远路径沿地表弧线抬升，避免镜头穿入火星表面
      const offset = this.cameraGoal.clone().sub(MARS_CENTER)
      const minRadius = LANDING_RADIUS + 0.012
      if (offset.length() < minRadius) {
        this.cameraGoal.copy(MARS_CENTER).addScaledVector(offset.normalize(), minRadius)
      }
    } else {
      this.cameraGoal.copy(landedAim.camera)
      this.lookGoal.copy(landedAim.look)
    }
  }

  private setVisibility(state: Visibility): void {
    this.rocket.core.visible = state.core
    this.rocket.upper.visible = state.upper
    for (const booster of this.rocket.boosters) booster.group.visible = state.boosters
    for (const half of this.rocket.fairingHalves) half.group.visible = state.fairing
    this.orbiter.visible = state.orbiter
    this.descent.root.visible = state.shell
    this.descent.platform.visible = state.platform
    this.rover.visible = state.rover
  }

  /** 环绕器在环火轨道上的姿态：六面柱轴线沿轨道法线，太阳翼沿轨道切向，定向天线朝外 */
  private orbiterOrbitQuaternion(position: THREE.Vector3): THREE.Quaternion {
    const radial = position.clone().sub(MARS_CENTER).normalize()
    const axis = new THREE.Vector3().crossVectors(this.ringU, this.ringV).normalize()
    const zAxis = radial.clone().addScaledVector(axis, -radial.dot(axis)).normalize()
    const xAxis = new THREE.Vector3().crossVectors(axis, zAxis).normalize()
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAxis, axis, zAxis))
  }

  /** 暂停自由观察时的镜头约束：不穿入地球/火星，也不穿过当前可见的箭体、探测器与祝融号 */
  getPauseLookLimits(): PauseLookLimits {
    const spheres: PauseLookSphere[] = [
      { center: EARTH_CENTER.clone(), radius: EARTH_RADIUS + 0.004 },
      { center: MARS_CENTER.clone(), radius: MARS_RADIUS + 0.004 }
    ]
    const parts: THREE.Object3D[] = [
      this.rocket.core,
      this.rocket.upper,
      ...this.rocket.boosters.map((item) => item.group),
      ...this.rocket.fairingHalves.map((item) => item.group),
      this.orbiter,
      this.descent.root,
      this.rover
    ]
    for (const part of parts) {
      const sphere = visibleBoundingSphere(part, 1.06)
      if (sphere) spheres.push(sphere)
    }
    return { spheres, minDistance: 0.004, maxDistance: 5 }
  }

  /** 结尾拉远大景：镜头退到着陆区后上方，前景保留火星地表与平台/祝融号，地球出现在远处天空 */
  private wideShot(): { camera: THREE.Vector3; look: THREE.Vector3 } {
    const radial = LAND_DIR.clone()
    const toEarth = EARTH_CENTER.clone().sub(this.landing)
    // 地球方向在着陆点切平面上的投影，作为拉远的主轴
    const tangent = toEarth.clone().addScaledVector(radial, -toEarth.dot(radial)).normalize()
    const side = new THREE.Vector3().crossVectors(radial, tangent).normalize()
    const camera = this.landing.clone()
      .addScaledVector(tangent, -0.2)
      .addScaledVector(side, 0.04)
      .addScaledVector(radial, 0.03)
    const look = this.landing.clone()
      .addScaledVector(tangent, 0.6)
      .addScaledVector(side, -0.2)
      .addScaledVector(radial, 0.06)
    return { camera, look }
  }

  private posePart(group: THREE.Object3D, position: THREE.Vector3, quaternion: THREE.Quaternion): void {
    group.position.copy(position)
    group.quaternion.copy(quaternion)
  }

  private localUp(quaternion: THREE.Quaternion, offsetY: number): THREE.Vector3 {
    return new THREE.Vector3(0, offsetY, 0).applyQuaternion(quaternion)
  }

  private dropAt(
    group: THREE.Object3D,
    position: THREE.Vector3,
    quaternion: THREE.Quaternion,
    velocity: THREE.Vector3,
    spin: THREE.Vector3
  ): void {
    group.position.copy(position)
    group.quaternion.copy(quaternion)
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

  private createPlume(size: number, color: number): THREE.Sprite {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: createRoundPointTexture(),
      color,
      transparent: true,
      opacity: 0.86,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }))
    sprite.scale.set(size, size * 2.1, 1)
    sprite.userData.base = size
    sprite.visible = false
    this.scene.add(sprite)
    return sprite
  }

  private createPathLine(points: THREE.Vector3[]): THREE.Line {
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(points),
      new THREE.LineDashedMaterial({
        color: 0xffb18a,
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
    return MARS_CENTER.clone()
      .addScaledVector(this.ringU, Math.cos(angle) * ORBIT_RADIUS)
      .addScaledVector(this.ringV, Math.sin(angle) * ORBIT_RADIUS)
  }

  private orbitTangent(angle: number): THREE.Vector3 {
    return this.ringU.clone().multiplyScalar(-Math.sin(angle))
      .addScaledVector(this.ringV, Math.cos(angle))
      .normalize()
  }

  /** 计算镜头机位与注视点：主体略向左偏，为右侧信息卡留出空间 */
  private computeAim(
    subject: THREE.Vector3,
    distance: number,
    direction: THREE.Vector3,
    shift = 0.15,
    up: THREE.Vector3 = UP
  ): { camera: THREE.Vector3; look: THREE.Vector3 } {
    const camera = subject.clone().addScaledVector(direction, distance)
    const forward = direction.clone().negate()
    const right = new THREE.Vector3().crossVectors(forward, up).normalize()
    const look = subject.clone().addScaledVector(right, distance * shift)
    return { camera, look }
  }

  /** 镜头对准主体，并把画面主体略向左偏，为右侧信息卡留出空间 */
  private aim(
    subject: THREE.Vector3,
    distance: number,
    direction: THREE.Vector3,
    shift = 0.15,
    up: THREE.Vector3 = UP
  ): void {
    const result = this.computeAim(subject, distance, direction, shift, up)
    this.cameraGoal.copy(result.camera)
    this.lookGoal.copy(result.look)
  }
}
