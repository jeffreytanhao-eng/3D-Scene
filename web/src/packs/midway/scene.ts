import * as THREE from 'three'
import type { SceneRuntime } from '@/engine/types'
import { MIDWAY_ACT_MS, type MidwayActId } from './timeline'
import { createMidwayInstance } from './models'
import { MidwayFx } from './fx'
import { MidwayStage } from './stage'

type ShipKey = 'enterprise' | 'yorktown' | 'akagi' | 'kaga' | 'soryu' | 'hiryu'
type PlaneKey = 'pby' | 'zero' | 'kate' | 'wildcat' | 'tbd' | 'sbd' | 'val' | 'buffalo' | 'avenger' | 'b17e' | 'b26'
type FleetKey =
  | 'yamato' | 'nagato' | 'haruna' | 'hosho' | 'tone' | 'isuzu' | 'kagero' | 'ryujo'
  | 'hornet' | 'portland' | 'pensacola' | 'neworleans' | 'atlanta' | 'porter'

const SHIP_KEYS: ShipKey[] = ['enterprise', 'yorktown', 'akagi', 'kaga', 'soryu', 'hiryu']
const PLANE_POOL: Record<PlaneKey, number> = {
  pby: 1, zero: 20, kate: 8, wildcat: 4, tbd: 8, sbd: 10, val: 8,
  buffalo: 3, avenger: 2, b17e: 3, b26: 3
}

/** 序幕舰艇统一航向（约 85°）：让从 +Z 方向取景的镜头能看到舰体侧面而非舰艏正投影 */
const PROLOGUE_SHIP_YAW = 1.48

/** 序幕补充的双方舰艇（卡片取景模型之外的纯场景实例）：同名模型可多次实例化 */
const FLEET_EXTRAS: { id: string; key: FleetKey }[] = [
  { id: 'yamato', key: 'yamato' },
  { id: 'nagato', key: 'nagato' },
  { id: 'mutsu', key: 'nagato' },
  { id: 'haruna', key: 'haruna' },
  { id: 'kirishima', key: 'haruna' },
  { id: 'hosho', key: 'hosho' },
  { id: 'tone1', key: 'tone' },
  { id: 'tone2', key: 'tone' },
  { id: 'isuzu', key: 'isuzu' },
  { id: 'sendai', key: 'isuzu' },
  { id: 'kagero1', key: 'kagero' },
  { id: 'kagero2', key: 'kagero' },
  { id: 'kagero3', key: 'kagero' },
  { id: 'kagero4', key: 'kagero' },
  { id: 'kagero5', key: 'kagero' },
  { id: 'kagero6', key: 'kagero' },
  { id: 'kagero7', key: 'kagero' },
  { id: 'kagero8', key: 'kagero' },
  { id: 'kagero9', key: 'kagero' },
  { id: 'kagero10', key: 'kagero' },
  { id: 'kagero11', key: 'kagero' },
  { id: 'mainDd1', key: 'kagero' },
  { id: 'mainDd2', key: 'kagero' },
  { id: 'mainDd3', key: 'kagero' },
  { id: 'mainDd4', key: 'kagero' },
  { id: 'ryujo', key: 'ryujo' },
  { id: 'hornet', key: 'hornet' },
  { id: 'portland', key: 'portland' },
  { id: 'pensacola', key: 'pensacola' },
  { id: 'neworleans1', key: 'neworleans' },
  { id: 'neworleans2', key: 'neworleans' },
  { id: 'neworleans3', key: 'neworleans' },
  { id: 'atlanta', key: 'atlanta' },
  { id: 'porter1', key: 'porter' },
  { id: 'porter2', key: 'porter' },
  { id: 'porter3', key: 'porter' },
  { id: 'porter4', key: 'porter' },
  { id: 'porter5', key: 'porter' },
  { id: 'porter6', key: 'porter' }
]
const FLEET_LENGTH: Record<FleetKey, number> = {
  yamato: 26.3, nagato: 22.5, haruna: 22.2, hosho: 16.8, tone: 20.2, isuzu: 16.2,
  kagero: 11.85, ryujo: 18.0, hornet: 25.1, portland: 18.6, pensacola: 17.85,
  neworleans: 17.9, atlanta: 16.5, porter: 11.5
}

/** 同名模型实例对应的历史舰名 id（点选小窗据此显示具体舰艇简介） */
const FLEET_TARGET: Record<string, string> = {
  mutsu: 'mutsu', kirishima: 'kirishima',
  tone1: 'tone', tone2: 'chikuma',
  isuzu: 'nagara', sendai: 'sendai',
  kagero1: 'arashi', kagero2: 'hagikaze', kagero3: 'nowaki', kagero4: 'maikaze',
  kagero5: 'kazagumo', kagero6: 'makigumo', kagero7: 'yugumo',
  kagero8: 'isokaze', kagero9: 'urakaze', kagero10: 'tanikaze', kagero11: 'hamakaze',
  mainDd1: 'ayanami', mainDd2: 'isonami', mainDd3: 'shikinami', mainDd4: 'uranami',
  neworleans1: 'neworleans', neworleans2: 'minneapolis', neworleans3: 'astoria',
  porter1: 'phelps', porter2: 'worden', porter3: 'balch', porter4: 'porter',
  porter5: 'hammann', porter6: 'hughes'
}

type PrologueMode = 'ijnMain' | 'ijnKido' | 'midway' | 'usFleet'

interface FleetShipState {
  id: string
  root: THREE.Group
  len: number
}

const SHIP_HOME: Record<ShipKey, [number, number, number]> = {
  akagi: [2.5, 0, -6],
  kaga: [-8.5, 0, -8],
  soryu: [9.5, 0, 1.5],
  hiryu: [-3, 0, 10.5],
  enterprise: [8, 0, -72],
  yorktown: [-8, 0, -76]
}
const SHIP_LENGTH: Record<ShipKey, number> = {
  enterprise: 24.6, yorktown: 25.1, akagi: 26, kaga: 24.7, soryu: 22.7, hiryu: 22.8
}

interface ShipState {
  key: ShipKey
  root: THREE.Group
  body: THREE.Group
  len: number
  roll: number
  rollTarget: number
  sink: number
  sinkTarget: number
  burn: number
  emitTimer: number
  burnPoints: THREE.Vector3[]
}

interface CamKey { t: number; pos: [number, number, number]; look: [number, number, number] }

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v))
const smooth = (t: number): number => {
  const k = clamp01(t)
  return k * k * (3 - 2 * k)
}
const lerp = (a: number, b: number, k: number): number => a + (b - a) * k

function curveOf(points: [number, number, number][]): THREE.CatmullRomCurve3 {
  return new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])), false, 'centripetal')
}

/**
 * 中途岛海战 3D 舞台：海天环境、双方舰队、六幕分镜动画与镜头编排。
 * 所有模型按 1 单位 ≈ 10 米归一，航母舰艏与飞机机头均朝 +Z，便于统一使用 lookAt。
 */
export class MidwayScene implements SceneRuntime {
  readonly cameraGoal = new THREE.Vector3(24, 17, -34)
  readonly lookGoal = new THREE.Vector3(3, 2.2, -74)
  readonly hideBaseEnvironment = true
  readonly ready: Promise<void>

  private built = false
  private pendingAct: MidwayActId | null = null
  private act: MidwayActId = 'prelude'
  private spent = 0
  private elapsed = 0
  private stage: MidwayStage
  private fx: MidwayFx
  private ships = new Map<ShipKey, ShipState>()
  private fleet = new Map<string, FleetShipState>()
  private fleetWakes: THREE.Mesh[] = []
  private pools = new Map<PlaneKey, THREE.Group[]>()
  private planeGroup = new THREE.Group()
  private island: THREE.Group | null = null
  private islandBurnPoints: THREE.Vector3[] = []
  private airfield: THREE.Group | null = null
  private islandBurning = false
  private islandEmit = 0
  private flags = new Set<string>()
  private actData: Record<string, any> = {}
  private wakes: THREE.Mesh[] = []
  private envTarget: THREE.WebGLRenderTarget | null = null
  private wakeMat: THREE.MeshBasicMaterial | null = null
  private islandMats: THREE.Material[] = []
  private islandFires: THREE.Mesh[] = []
  private readonly pickRay = new THREE.Raycaster()

  constructor(private scene: THREE.Scene) {
    this.stage = new MidwayStage(scene)
    this.fx = new MidwayFx(scene)
    scene.add(this.planeGroup)
    this.ready = this.build()
  }

  private async build(): Promise<void> {
    // 舰队
    const shipInstances = await Promise.all(SHIP_KEYS.map((key) => createMidwayInstance(key)))
    this.wakeMat = new THREE.MeshBasicMaterial({
      map: this.fx.getWakeTexture(),
      transparent: true,
      opacity: 0.4,
      depthWrite: false
    })
    SHIP_KEYS.forEach((key, index) => {
      const root = new THREE.Group()
      const home = SHIP_HOME[key]
      root.position.set(home[0], home[1], home[2])
      const body = shipInstances[index]
      root.add(body)
      const len = SHIP_LENGTH[key]
      const wakeGeo = new THREE.PlaneGeometry(2.8, 16, 1, 1)
      const wake = new THREE.Mesh(wakeGeo, this.wakeMat!)
      wake.rotation.x = -Math.PI / 2
      wake.position.set(0, 0.04, -len / 2 - 7.2)
      wake.raycast = () => {}
      root.add(wake)
      root.userData.targetId = key
      this.wakes.push(wake)
      this.scene.add(root)
      this.ships.set(key, {
        key, root, body, len,
        roll: 0, rollTarget: 0, sink: 0, sinkTarget: 0, burn: 0, emitTimer: 0,
        burnPoints: [
          new THREE.Vector3(0, 2.5, len * 0.08),
          new THREE.Vector3(1.3, 2.35, -len * 0.16),
          new THREE.Vector3(-1.2, 2.25, len * 0.24)
        ]
      })
    })

    // 序幕补充舰艇（战列舰 / 巡洋舰 / 驱逐舰 / 轻型航母等）
    const fleetInstances = await Promise.all(FLEET_EXTRAS.map((def) => createMidwayInstance(def.key)))
    FLEET_EXTRAS.forEach((def, index) => {
      const root = new THREE.Group()
      const body = fleetInstances[index]
      root.add(body)
      const len = FLEET_LENGTH[def.key]
      const wakeGeo = new THREE.PlaneGeometry(Math.max(1.5, len * 0.11), len * 0.72, 1, 1)
      const wake = new THREE.Mesh(wakeGeo, this.wakeMat!)
      wake.rotation.x = -Math.PI / 2
      wake.position.set(0, 0.04, -len / 2 - len * 0.72 * 0.45)
      wake.raycast = () => {}
      root.add(wake)
      root.userData.targetId = FLEET_TARGET[def.id] ?? def.id
      root.visible = false
      this.fleetWakes.push(wake)
      this.scene.add(root)
      this.fleet.set(def.id, { id: def.id, root, len })
    })

    // 机群池
    for (const key of Object.keys(PLANE_POOL) as PlaneKey[]) {
      const count = PLANE_POOL[key]
      const instances = await Promise.all(Array.from({ length: count }, () => createMidwayInstance(key)))
      for (const inst of instances) {
        inst.visible = false
        inst.userData.targetId = key
        this.planeGroup.add(inst)
      }
      this.pools.set(key, instances)
    }

    this.buildIsland()
    this.buildAirfield()
    this.built = true
    const phase = this.pendingAct ?? 'prelude'
    this.pendingAct = null
    this.setPhase(phase)
  }

  /** 中途岛环礁的简化远景（仅第三幕正面出现，其余幕作远景氛围） */
  private buildIsland(): void {
    const island = new THREE.Group()
    island.position.set(-46, 0, 34)
    island.rotation.y = 0.35
    const add = (mesh: THREE.Mesh): THREE.Mesh => {
      island.add(mesh)
      this.islandMats.push(mesh.material as THREE.Material)
      return mesh
    }
    const sand = new THREE.MeshStandardMaterial({ color: 0xd8c9a3, roughness: 0.95, metalness: 0 })
    const grass = new THREE.MeshStandardMaterial({ color: 0x5f7350, roughness: 0.9 })
    const water = new THREE.MeshStandardMaterial({ color: 0x2e7f96, roughness: 0.25, metalness: 0.1 })
    const runway = new THREE.MeshStandardMaterial({ color: 0x8f8a7e, roughness: 0.9 })
    const dark = new THREE.MeshStandardMaterial({ color: 0x555b5c, roughness: 0.8 })

    const ring = add(new THREE.Mesh(new THREE.RingGeometry(2.3, 4.7, 44), sand))
    ring.rotation.x = -Math.PI / 2
    ring.position.y = 0.1
    const lagoon = add(new THREE.Mesh(new THREE.CircleGeometry(2.35, 36), water))
    lagoon.rotation.x = -Math.PI / 2
    lagoon.position.y = 0.06
    for (const [x, z, r] of [[2.6, 1.4, 1.15], [-2.4, -1.6, 1.0], [-1.6, 2.4, 0.8], [1.4, -2.6, 0.9]] as [number, number, number][]) {
      const patch = add(new THREE.Mesh(new THREE.CircleGeometry(r, 18), grass))
      patch.rotation.x = -Math.PI / 2
      patch.position.set(x, 0.14, z)
    }
    const strip = add(new THREE.Mesh(new THREE.PlaneGeometry(2.9, 0.42), runway))
    strip.rotation.x = -Math.PI / 2
    strip.rotation.z = 0.5
    strip.position.set(2.1, 0.18, 0.8)
    for (const [x, z, w, d, h] of [[2.6, 1.8, 0.5, 0.34, 0.3], [1.7, 0.2, 0.36, 0.36, 0.24], [3.0, 0.1, 0.3, 0.5, 0.2]] as [number, number, number, number, number][]) {
      const box = add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), dark))
      box.position.set(x, 0.1 + h / 2, z)
    }
    // 油库 / 机库火光（第三幕点亮）
    for (const [x, z] of [[2.4, 1.6], [1.2, -0.4], [3.1, 0.6]] as [number, number][]) {
      const fire = new THREE.Mesh(
        new THREE.SphereGeometry(0.34, 10, 8),
        new THREE.MeshBasicMaterial({ color: 0xff7a2a, transparent: true, opacity: 0.9 })
      )
      fire.position.set(x, 0.5, z)
      fire.visible = false
      island.add(fire)
      this.islandFires.push(fire)
    }
    island.userData.targetId = 'midway'
    island.updateMatrixWorld(true)
    this.islandBurnPoints = [
      new THREE.Vector3(2.4, 0.5, 1.6),
      new THREE.Vector3(1.2, 0.5, -0.4),
      new THREE.Vector3(3.1, 0.5, 0.6),
      new THREE.Vector3(-1.8, 0.6, -1.2)
    ].map((p) => island.localToWorld(p.clone()))
    this.island = island
    this.scene.add(island)
  }

  /** 序幕专用中途岛东岛机场沙盘：跑道、机库、油库与岸滩，仅在序幕“中途岛美军”分镜出现 */
  private buildAirfield(): void {
    const g = new THREE.Group()
    g.visible = false
    g.name = 'midwayAirfield'
    // 示意沙盘：按 0.68 缩到 170 m × 250 m 左右，让岸基飞机在镜头里清晰可辨（仍保持约 1 单位 = 10 米的机身比例）
    g.scale.setScalar(0.68)
    // 抬高到海面以上，避免近裁面 0.001 时与海面深度冲突导致沙岛/跑道被海面遮住
    g.position.y = 0.55
    const add = (mesh: THREE.Mesh): THREE.Mesh => {
      g.add(mesh)
      return mesh
    }
    const sand = new THREE.MeshStandardMaterial({ color: 0xcfc09a, roughness: 0.95, metalness: 0 })
    const grass = new THREE.MeshStandardMaterial({ color: 0x5f7350, roughness: 0.92, metalness: 0 })
    const shallow = new THREE.MeshStandardMaterial({ color: 0x2b6f8c, roughness: 0.35, metalness: 0.05, transparent: true, opacity: 0.32, depthWrite: false })
    const runway = new THREE.MeshStandardMaterial({ color: 0x726d62, roughness: 0.92, metalness: 0 })
    const strip = new THREE.MeshStandardMaterial({ color: 0x4d4a44, roughness: 0.94, metalness: 0 })
    const dark = new THREE.MeshStandardMaterial({ color: 0x4a5052, roughness: 0.82, metalness: 0.05 })
    const roof = new THREE.MeshStandardMaterial({ color: 0x775843, roughness: 0.88, metalness: 0 })

    const shoal = add(new THREE.Mesh(new THREE.CircleGeometry(1, 56), shallow))
    shoal.rotation.x = -Math.PI / 2
    shoal.scale.set(34, 46, 1)
    shoal.position.y = 0.03

    const land = add(new THREE.Mesh(new THREE.CircleGeometry(1, 56), sand))
    land.rotation.x = -Math.PI / 2
    land.scale.set(25, 37, 1)
    land.position.y = 0.1

    for (const [x, z, rx, rz] of [[-10, -12, 10, 15], [11, 6, 9, 17], [-8, 17, 9, 10], [2, -23, 12, 8]] as [number, number, number, number][]) {
      const patch = add(new THREE.Mesh(new THREE.CircleGeometry(1, 28), grass))
      patch.rotation.x = -Math.PI / 2
      patch.scale.set(rx, rz, 1)
      patch.position.set(x, 0.14, z)
    }

    // 东岛主跑道（沿 +Z，供 B-17E 起飞）与斜向辅助跑道
    const mainStrip = add(new THREE.Mesh(new THREE.PlaneGeometry(4.8, 44), runway))
    mainStrip.rotation.x = -Math.PI / 2
    mainStrip.position.set(0, 0.17, 0)
    const crossGeo = new THREE.PlaneGeometry(2.6, 24)
    crossGeo.rotateX(-Math.PI / 2)
    const cross = add(new THREE.Mesh(crossGeo, strip))
    cross.rotation.y = 0.58
    cross.position.set(5.2, 0.18, -2.5)

    // 跑道中线虚线
    const dashMat = new THREE.MeshStandardMaterial({ color: 0xd9d3c2, roughness: 0.85 })
    for (let i = -8; i <= 8; i += 1) {
      const dash = add(new THREE.Mesh(new THREE.PlaneGeometry(0.14, 1.5), dashMat))
      dash.rotation.x = -Math.PI / 2
      dash.position.set(0, 0.19, i * 2.4)
    }

    // 机库与营房
    const hangars: [number, number, number, number, number][] = [
      [-12, -8, 4.4, 7.2, 1.8], [-13, 2, 3.6, 5.6, 1.6], [12.5, -12, 3.8, 6.4, 1.7],
      [13, 14, 3.4, 5.2, 1.5], [-10, 22, 3.2, 4.6, 1.4]
    ]
    for (const [x, z, w, d, h] of hangars) {
      const body = add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), dark))
      body.position.set(x, 0.16 + h / 2, z)
      const top = add(new THREE.Mesh(new THREE.BoxGeometry(w * 1.04, 0.28, d * 1.04), roof))
      top.position.set(x, 0.16 + h + 0.12, z)
    }

    // 油库与塔台
    for (const [x, z, r, h] of [[-17, 12, 1.5, 1.1], [-17, 16.5, 1.5, 1.1], [-13.4, 14, 1.2, 0.95]] as [number, number, number, number][]) {
      const tank = add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 16), dark))
      tank.position.set(x, 0.16 + h / 2, z)
    }
    const towerBase = add(new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.4, 1.3), dark))
    towerBase.position.set(9.5, 1.3, 4)
    const towerTop = add(new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.8, 2.1), roof))
    towerTop.position.set(9.5, 2.8, 4)

    // 沙岛方向的水上飞机坡道
    const ramp = add(new THREE.Mesh(new THREE.PlaneGeometry(3.2, 8), strip))
    ramp.rotation.x = -Math.PI / 2
    ramp.rotation.z = -0.32
    ramp.position.set(-21, 0.13, 6)

    g.userData.targetId = 'midway'
    g.updateMatrixWorld(true)
    this.airfield = g
    this.scene.add(g)
  }

  attachRenderer(renderer: THREE.WebGLRenderer): void {
    // 生成接近天空色调的环境贴图，让舰机金属与漆面有柔和的反射
    const pmrem = new THREE.PMREMGenerator(renderer)
    const envScene = new THREE.Scene()
    const envMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          float h = clamp(vDir.y * 0.5 + 0.5, 0.0, 1.0);
          vec3 sky = mix(vec3(0.55, 0.68, 0.85), vec3(0.18, 0.36, 0.68), pow(h, 1.4));
          vec3 ground = vec3(0.08, 0.16, 0.26);
          vec3 col = mix(ground, sky, smoothstep(0.42, 0.62, h));
          col += vec3(1.0, 0.92, 0.8) * pow(max(vDir.y, 0.0), 6.0) * 0.6;
          gl_FragColor = vec4(col, 1.0);
        }
      `
    })
    envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 24, 12), envMat))
    this.envTarget = pmrem.fromScene(envScene, 0.04)
    this.scene.environment = this.envTarget.texture
    this.scene.environmentIntensity = 0.55
    envMat.dispose()
    pmrem.dispose()
  }

  private timelineProgress: number | null = null

  /** 播放器每帧同步真实时间轴进度，保证首帧编译卡顿或低帧率时舞台与字幕/卡片不漂移 */
  setProgress(progress: number): void {
    this.timelineProgress = clamp01(progress)
  }

  setPhase(phase: string): void {
    if (!(phase in MIDWAY_ACT_MS)) return
    const id = phase as MidwayActId
    if (!this.built) {
      this.pendingAct = id
      return
    }
    this.act = id
    this.timelineProgress = null
    this.spent = 0
    this.flags.clear()
    this.actData = {}
    this.stage.applyPalette(id)
    // 重置机群与舰船状态
    for (const list of this.pools.values()) {
      for (const obj of list) {
        obj.visible = false
        obj.rotation.set(0, 0, 0)
        obj.scale.setScalar(1)
      }
    }
    for (const ship of this.ships.values()) {
      const home = SHIP_HOME[ship.key]
      ship.root.visible = true
      ship.root.position.set(home[0], home[1], home[2])
      ship.root.rotation.set(0, 0, 0)
      ship.roll = 0
      ship.rollTarget = 0
      ship.sink = 0
      ship.sinkTarget = 0
      ship.burn = 0
      ship.emitTimer = 0
      ship.body.rotation.set(0, 0, 0)
      ship.body.position.set(0, 0, 0)
      ship.root.updateMatrixWorld(true)
      ship.body.updateMatrixWorld(true)
    }
    for (const extra of this.fleet.values()) {
      extra.root.visible = false
      extra.root.position.set(0, 0, 0)
      extra.root.rotation.set(0, 0, 0)
    }
    this.prologueMode = null
    this.islandBurning = false
    this.islandEmit = 0
    for (const fire of this.islandFires) fire.visible = false
    if (this.island) this.island.visible = true
    if (this.airfield) this.airfield.visible = false
    this.setupAct(id)
  }

  update(dt: number): void {
    if (!this.built) return
    // 上限放宽到 0.25s：低帧率（尤其无头/集成显卡）时舞台动画仍与播放器/字幕保持同一时间基准
    const step = Math.min(Math.max(dt, 0), 0.25)
    this.elapsed += step
    this.stage.update(step)
    this.fx.update(step)

    const duration = MIDWAY_ACT_MS[this.act] / 1000
    // 有播放器时间轴时以它为准；否则（测试/独立调用）退回按帧累计
    if (this.timelineProgress !== null) this.spent = this.timelineProgress * duration
    else this.spent += step
    const p = clamp01(this.spent / duration)

    this.updateShips(step)
    this.updateIsland(step)
    this.updateAct(this.act, step, p)
  }

  private updateShips(dt: number): void {
    for (const ship of this.ships.values()) {
      if (Math.abs(ship.rollTarget - ship.roll) > 0.0005) {
        ship.roll += (ship.rollTarget - ship.roll) * Math.min(1, dt * 1.1)
      }
      if (Math.abs(ship.sinkTarget - ship.sink) > 0.0005) {
        ship.sink += (ship.sinkTarget - ship.sink) * Math.min(1, dt * 0.4)
      }
      ship.body.rotation.set(0, 0, ship.roll)
      ship.body.position.y = -ship.sink

      if (ship.burn > 0) {
        ship.emitTimer -= dt
        if (ship.emitTimer <= 0) {
          ship.emitTimer = 0.14 + Math.random() * 0.12
          ship.body.updateMatrixWorld(true)
          const point = ship.burnPoints[Math.floor(Math.random() * ship.burnPoints.length)]
          const world = ship.body.localToWorld(point.clone())
          world.x += (Math.random() - 0.5) * 2.2
          world.z += (Math.random() - 0.5) * 4
          this.fx.spawn('smoke', world, {
            life: 3.4 + Math.random() * 2.2,
            size: 2.0 + Math.random() * 1.4,
            sizeEnd: 5.5 + Math.random() * 3,
            opacity: 0.62,
            color: Math.random() < 0.3 ? 0x3a3632 : 0x1e1f22,
            vel: [0.4 + Math.random() * 0.5, 1.1 + Math.random() * 0.9, -0.2],
            buoyancy: 0.25,
            spin: (Math.random() - 0.5) * 0.4
          })
          if (Math.random() < 0.55 * Math.min(1, ship.burn)) {
            this.fx.spawn('fire', world.clone().add(new THREE.Vector3(0, -0.3, 0)), {
              life: 0.55 + Math.random() * 0.45,
              size: 1.5 + Math.random() * 1.2,
              sizeEnd: 2.8 + Math.random() * 1.8,
              opacity: 0.85
            })
          }
        }
      }
    }
  }

  private updateIsland(dt: number): void {
    for (const fire of this.islandFires) {
      if (!fire.visible) continue
      const k = 0.9 + Math.sin(this.elapsed * 9 + fire.position.x * 5) * 0.15
      fire.scale.setScalar(k)
    }
    if (!this.islandBurning) return
    this.islandEmit -= dt
    if (this.islandEmit <= 0) {
      this.islandEmit = 0.35 + Math.random() * 0.25
      for (const point of this.islandBurnPoints) {
        if (Math.random() < 0.5) continue
        const pos = point.clone()
        pos.x += (Math.random() - 0.5) * 1.5
        pos.z += (Math.random() - 0.5) * 1.5
        this.fx.spawn('smoke', pos, {
          life: 4.2 + Math.random() * 2,
          size: 1.6 + Math.random(),
          sizeEnd: 4.6 + Math.random() * 2.4,
          opacity: 0.5,
          color: 0x262524,
          vel: [0.5 + Math.random() * 0.4, 1.0 + Math.random() * 0.5, -0.3],
          buoyancy: 0.15
        })
        if (Math.random() < 0.4) {
          this.fx.spawn('fire', pos, { life: 0.6, size: 1.0, sizeEnd: 1.7, opacity: 0.7 })
        }
      }
    }
  }

  // ---------------------------------------------------------------- 暂停点选

  /** 暂停时对可见舰船、飞机与中途岛做射线检测；远距离小目标用屏幕投影距离兜底 */
  pickAt(camera: THREE.Camera, ndc: THREE.Vector2): string | null {
    if (!this.built) return null
    const roots: THREE.Object3D[] = []
    for (const ship of this.ships.values()) if (ship.root.visible) roots.push(ship.root)
    for (const extra of this.fleet.values()) if (extra.root.visible) roots.push(extra.root)
    const planes: THREE.Object3D[] = []
    for (const list of this.pools.values()) {
      for (const plane of list) {
        if (!plane.visible) continue
        roots.push(plane)
        planes.push(plane)
      }
    }
    if (this.island && this.island.visible) roots.push(this.island)
    if (this.airfield && this.airfield.visible) roots.push(this.airfield)
    if (roots.length === 0) return null

    this.pickRay.setFromCamera(ndc, camera)
    for (const hit of this.pickRay.intersectObjects(roots, true)) {
      const id = this.targetIdOf(hit.object)
      if (id) return id
    }

    // 飞机在画面中很小，允许点在其附近
    const aspect = camera instanceof THREE.PerspectiveCamera ? camera.aspect : 1
    const projected = new THREE.Vector3()
    let bestId: string | null = null
    let bestDist = 0.07
    for (const plane of planes) {
      plane.getWorldPosition(projected)
      projected.project(camera)
      if (projected.z < -1 || projected.z > 1) continue
      const dist = Math.hypot((projected.x - ndc.x) * aspect, projected.y - ndc.y)
      if (dist < bestDist) {
        const id = this.targetIdOf(plane)
        if (id) {
          bestDist = dist
          bestId = id
        }
      }
    }
    return bestId
  }

  private targetIdOf(object: THREE.Object3D | null): string | null {
    let node: THREE.Object3D | null = object
    while (node) {
      const id: unknown = node.userData?.targetId
      if (typeof id === 'string') return id
      node = node.parent
    }
    return null
  }

  // ---------------------------------------------------------------- 通用工具

  private takePlane(key: PlaneKey): THREE.Group {
    const list = this.pools.get(key)
    if (!list || list.length === 0) throw new Error(`未找到机群池: ${key}`)
    for (const obj of list) {
      if (!obj.visible) {
        obj.visible = true
        return obj
      }
    }
    const fallback = list[list.length - 1]
    fallback.visible = true
    return fallback
  }

  private once(key: string): boolean {
    if (this.flags.has(key)) return false
    this.flags.add(key)
    return true
  }

  private setShipDamage(key: ShipKey, roll: number, sink: number, burn: number, instant = false): void {
    const ship = this.ships.get(key)
    if (!ship) return
    ship.rollTarget = roll
    ship.sinkTarget = sink
    ship.burn = Math.max(ship.burn, burn)
    ship.emitTimer = 0
    if (instant) {
      ship.roll = roll
      ship.sink = sink
      ship.body.rotation.set(0, 0, roll)
      ship.body.position.y = -sink
      ship.body.updateMatrixWorld(true)
    }
  }

  private seedBurn(key: ShipKey, count: number): void {
    const ship = this.ships.get(key)
    if (!ship) return
    ship.body.updateMatrixWorld(true)
    for (let i = 0; i < count; i += 1) {
      const point = ship.burnPoints[i % ship.burnPoints.length]
      const world = ship.body.localToWorld(point.clone())
      world.x += (Math.random() - 0.5) * 2.4
      world.z += (Math.random() - 0.5) * 4.5
      world.y += 1.2 + i * 0.55
      this.fx.spawn('smoke', world, {
        life: 3.5 + Math.random() * 2.5,
        size: 2.4 + Math.random() * 1.5,
        sizeEnd: 6 + Math.random() * 3,
        opacity: 0.55,
        color: 0x26262a,
        vel: [0.45, 1.0, -0.2],
        buoyancy: 0.2
      })
    }
  }

  private applyCameraKeys(p: number, keys: CamKey[]): { pos: THREE.Vector3; look: THREE.Vector3 } {
    const pos = new THREE.Vector3()
    const look = new THREE.Vector3()
    const first = keys[0]
    const last = keys[keys.length - 1]
    if (p <= first.t) {
      pos.set(...first.pos)
      look.set(...first.look)
      return { pos, look }
    }
    if (p >= last.t) {
      pos.set(...last.pos)
      look.set(...last.look)
      return { pos, look }
    }
    for (let i = 0; i < keys.length - 1; i += 1) {
      const a = keys[i]
      const b = keys[i + 1]
      if (p >= a.t && p <= b.t) {
        const k = smooth((p - a.t) / Math.max(0.0001, b.t - a.t))
        pos.set(lerp(a.pos[0], b.pos[0], k), lerp(a.pos[1], b.pos[1], k), lerp(a.pos[2], b.pos[2], k))
        look.set(lerp(a.look[0], b.look[0], k), lerp(a.look[1], b.look[1], k), lerp(a.look[2], b.look[2], k))
        break
      }
    }
    return { pos, look }
  }

  private aim(obj: THREE.Object3D, target: THREE.Vector3, roll = 0): void {
    obj.lookAt(target)
    if (roll) obj.rotateZ(roll)
  }

  private flyCurve(obj: THREE.Object3D, curve: THREE.CatmullRomCurve3, u: number, roll = 0): void {
    const t = clamp01(u)
    const pos = curve.getPointAt(t)
    const ahead = curve.getPointAt(Math.min(1, t + 0.012))
    if (ahead.distanceToSquared(pos) < 1e-6) {
      ahead.copy(curve.getPointAt(Math.max(0, t - 0.012)))
      obj.position.copy(pos)
      obj.lookAt(pos.clone().multiplyScalar(2).sub(ahead))
    } else {
      obj.position.copy(pos)
      obj.lookAt(ahead)
    }
    if (roll) obj.rotateZ(roll)
  }

  // ---------------------------------------------------------------- 分幕编排（下方实现）

  private setupAct(id: MidwayActId): void {
    if (id === 'prologue') this.setupPrologue()
    else if (id === 'prelude') this.setupPrelude()
    else if (id === 'contact') this.setupContact()
    else if (id === 'firstWave') this.setupFirstWave()
    else if (id === 'torpedo') this.setupTorpedo()
    else if (id === 'dive') this.setupDive()
    else this.setupEndgame()
  }

  private updateAct(id: MidwayActId, dt: number, p: number): void {
    if (id === 'prologue') this.updatePrologue(dt, p)
    else if (id === 'prelude') this.updatePrelude(dt, p)
    else if (id === 'contact') this.updateContact(dt, p)
    else if (id === 'firstWave') this.updateFirstWave(dt, p)
    else if (id === 'torpedo') this.updateTorpedo(dt, p)
    else if (id === 'dive') this.updateDive(dt, p)
    else this.updateEndgame(dt, p)
  }

  // ---------------------------------------------------------------- 序幕 · 山雨欲来

  private placeCarrier(key: ShipKey, x: number, z: number, yaw = 0): void {
    const ship = this.ships.get(key)
    if (!ship) return
    ship.root.visible = true
    ship.root.position.set(x, 0, z)
    ship.root.rotation.set(0, PROLOGUE_SHIP_YAW + yaw, 0)
    ship.root.updateMatrixWorld(true)
  }

  private placeFleet(id: string, x: number, z: number, yaw = 0): void {
    const ship = this.fleet.get(id)
    if (!ship) return
    ship.root.visible = true
    ship.root.position.set(x, 0, z)
    ship.root.rotation.set(0, PROLOGUE_SHIP_YAW + yaw, 0)
  }

  /**
   * 序幕三种编队（1 单位 = 10 米，间距按真实编队关系示意压缩，舰艇横向展开便于看清舰型）：
   * - ijnKido：南云机动部队——四艘航母成箱形队形，相距约 600–700 米；护卫舰艇在外圈约 1 公里展开
   * - midway：中途岛美军——单独展示东岛机场与岸基航空兵（舰船全部隐藏）
   * - usFleet：美军两支特混舰队各自成队——TF16（企业/大黄蜂）与 TF17（约克城）相隔约 2 公里
   */
  private applyFleetLayout(mode: PrologueMode): void {
    for (const ship of this.ships.values()) {
      ship.root.visible = false
      ship.root.position.set(0, 0, 0)
      ship.root.rotation.set(0, 0, 0)
    }
    for (const extra of this.fleet.values()) {
      extra.root.visible = false
    }
    if (mode === 'ijnMain') {
      // 山本主力部队（第一战队大和、长门、陆奥 + 凤翔 + 第三驱逐舰战队警戒）
      this.placeFleet('yamato', 0, -6, 0.02)
      this.placeFleet('nagato', 42, 16, 0.03)
      this.placeFleet('mutsu', -40, 18, 0.02)
      this.placeFleet('hosho', -88, -18, 0.03)
      this.placeFleet('sendai', 78, -26, 0.02)
      this.placeFleet('mainDd1', -102, 44, 0.02)
      this.placeFleet('mainDd2', -38, 62, 0.03)
      this.placeFleet('mainDd3', 32, 66, 0.02)
      this.placeFleet('mainDd4', 96, 34, 0.03)
    } else if (mode === 'ijnKido') {
      // 第一航空舰队：赤城、加贺（第一航空战队）、苍龙、飞龙（第二航空战队）箱形队列
      // 1 单位 = 10 米：航母相距约 600–700 米（约 2.5 个舰长），护航舰在外圈约 1 公里警戒
      this.placeCarrier('akagi', -35, -28, 0.02)
      this.placeCarrier('kaga', 37, -26, 0.03)
      this.placeCarrier('soryu', -36, 32, 0.02)
      this.placeCarrier('hiryu', 36, 36, 0.03)
      // 第三战队第二小队（榛名、雾岛）与第八战队（利根、筑摩）
      this.placeFleet('haruna', -80, -62, 0.03)
      this.placeFleet('kirishima', 82, -60, 0.03)
      this.placeFleet('tone1', -104, 6, 0.03)
      this.placeFleet('tone2', 106, 2, 0.03)
      // 第十驱逐舰战队旗舰长良 + 11 艘驱逐舰，环列外圈警戒
      this.placeFleet('isuzu', -5, -92, 0.02)
      this.placeFleet('kagero1', -22, -112, 0.02)
      this.placeFleet('kagero2', 22, -114, 0.03)
      this.placeFleet('kagero3', -100, -52, 0.02)
      this.placeFleet('kagero4', 103, -49, 0.03)
      this.placeFleet('kagero5', -118, 22, 0.02)
      this.placeFleet('kagero6', 120, 27, 0.02)
      this.placeFleet('kagero7', -102, 78, 0.03)
      this.placeFleet('kagero8', 105, 84, 0.03)
      this.placeFleet('kagero9', -58, 106, 0.02)
      this.placeFleet('kagero10', 61, 110, 0.02)
      this.placeFleet('kagero11', 0, 124, 0.02)
    } else if (mode === 'usFleet') {
      // 第16特混舰队（中心约 -85, 25）：企业号、大黄蜂号 + 4 巡洋舰、4 驱逐舰环形屏护
      this.placeCarrier('enterprise', -108, 4, 0.02)
      this.placeFleet('hornet', -55, 48, 0.02)
      this.placeFleet('neworleans1', -128, 14, 0.03)
      this.placeFleet('neworleans2', -118, 92, 0.03)
      this.placeFleet('pensacola', -78, -26, 0.03)
      this.placeFleet('atlanta', -36, 30, 0.02)
      this.placeFleet('porter1', -125, 60, 0.02)
      this.placeFleet('porter2', -62, -40, 0.02)
      this.placeFleet('porter3', -35, 80, 0.02)
      this.placeFleet('porter4', -92, 106, 0.02)
      // 第17特混舰队（中心约 90, 40，与第16特混舰队相隔约 1.8 公里）：约克城号 + 波特兰、阿斯托利亚 + 2 驱逐舰屏护
      this.placeCarrier('yorktown', 90, 40, 0.02)
      this.placeFleet('portland', 50, -2, 0.03)
      this.placeFleet('neworleans3', 126, -2, 0.03)
      this.placeFleet('porter5', 60, 82, 0.02)
      this.placeFleet('porter6', 122, 86, 0.02)
    }
  }

  private prologueMode: PrologueMode | null = null

  /** 南云机动部队上空护航零战：4 组三机编队，分别在不同方位/高度盘旋 */
  private setupKidoCap(): {
    obj: THREE.Group; cx: number; cz: number; r: number; y: number; speed: number; phase: number; slot: number
  }[] {
    const groups = [
      { cx: 42, cz: 62, r: 34, y: 26, speed: 0.16, phase: 0.3 }, // 东南侧
      { cx: -46, cz: 54, r: 30, y: 30, speed: -0.15, phase: 1.9 }, // 西南侧
      { cx: 40, cz: -26, r: 36, y: 22, speed: 0.14, phase: 3.4 }, // 东北侧（加贺/飞龙外侧）
      { cx: -38, cz: -28, r: 32, y: 38, speed: -0.13, phase: 4.8 } // 西北侧（赤城/苍龙外侧，高空）
    ]
    const list = groups.flatMap((g) =>
      [0, 1, 2].map((slot) => ({ obj: this.takePlane('zero'), ...g, slot }))
    )
    for (const item of list) item.obj.visible = false
    return list
  }

  private driveKidoCap(
    list: ReturnType<MidwayScene['setupKidoCap']>,
    visible: boolean
  ): void {
    const t = this.spent
    for (const item of list) {
      item.obj.visible = visible
      // 远景镜头下真实比例的零战只有几像素，编队段略微放大以看清三机编队，隐藏/换幕后恢复 1
      item.obj.scale.setScalar(visible ? 1.7 : 1)
      if (!visible) continue
      const a = item.phase + t * item.speed
      const sgn = Math.sign(item.speed)
      const dirx = -Math.sin(a) * sgn
      const dirz = Math.cos(a) * sgn
      const latx = dirz
      const latz = -dirx
      // 三机编队：长机在前，两架僚机分别在左右后方梯队位置
      const back = item.slot === 0 ? 0 : 3.0
      const side = item.slot === 1 ? 3.4 : item.slot === 2 ? -3.4 : 0
      const px = item.cx + Math.cos(a) * item.r - dirx * back + latx * side
      const pz = item.cz + Math.sin(a) * item.r - dirz * back + latz * side
      const lift = item.slot === 0 ? 0.4 : item.slot === 1 ? 0 : -0.15
      const py = item.y + 0.55 + lift + Math.sin(t * 0.6 + item.phase) * 0.25
      item.obj.position.set(px, py, pz)
      item.obj.lookAt(px + dirx, py, pz + dirz)
      item.obj.rotateZ(sgn * 0.18)
    }
  }

  private setupPrologue(): void {
    this.prologueMode = 'ijnMain'
    this.applyFleetLayout('ijnMain')
    this.actData = {
      zeros: this.spawnGuards(),
      midwayAir: this.setupMidwayAir(),
      kidoCap: this.setupKidoCap()
    }
  }

  /** 序幕中途岛分镜的岸基机群：跑道滑跑/停机 + 环绕机场/低空通场的岸基飞机 */
  private setupMidwayAir(): {
    obj: THREE.Group
    type: 'orbit' | 'parked' | 'rolling' | 'flyby'
    r: number; y: number; speed: number; phase: number; bank: number; cz: number
    x: number; z: number; yaw: number
  }[] {
    const base = { r: 0, y: 0, speed: 0, phase: 0, bank: 0, cz: 0, x: 0, z: 0, yaw: 0 }
    const orbit = (key: PlaneKey, r: number, y: number, speed: number, phase: number, bank: number, cz = 0) => ({
      ...base, obj: this.takePlane(key), type: 'orbit' as const, r, y, speed, phase, bank, cz
    })
    const parked = (key: PlaneKey, x: number, y: number, z: number, yaw: number) => ({
      ...base, obj: this.takePlane(key), type: 'parked' as const, x, y, z, yaw
    })
    const rolling = (key: PlaneKey, x: number, y: number, z: number, speed: number) => ({
      ...base, obj: this.takePlane(key), type: 'rolling' as const, x, y, z, speed
    })
    // 低空通场：新加入的 4 种岸基机型依次从镜头前横掠，确保看清机型
    const flyby = (key: PlaneKey, z: number, y: number, speed: number, offset: number) => ({
      ...base, obj: this.takePlane(key), type: 'flyby' as const, z, y, speed, phase: offset
    })
    const list = [
      // 跑道与停机坪（位置随机场 0.68 缩放）
      rolling('b17e', 0.68, 1.04, -14.3, 2.5),
      parked('b26', -6.5, 0.91, -4.1, 0.16),
      parked('wildcat', 5.6, 0.83, -7.1, -0.22),
      parked('buffalo', -6.0, 0.84, -9.5, 0.26),
      parked('sbd', 5.4, 0.87, -9.2, -0.18),
      // 机场上空盘旋的岸基机群
      orbit('pby', 40, 5.4, 0.11, 0.6, 0.15, 2.5),
      orbit('avenger', 21, 6.6, 0.34, 0.2, 0.28),
      orbit('wildcat', 15, 8.4, 0.5, 1.1, 0.32),
      orbit('buffalo', 18, 7.8, 0.46, 2.6, 0.34),
      orbit('sbd', 13, 6.2, 0.58, 0.8, 0.35),
      orbit('sbd', 23, 9.8, 0.42, 3.9, 0.33),
      orbit('b17e', 30, 12.2, 0.19, 2.0, 0.2, 4),
      orbit('b26', 25, 9.2, 0.24, 5.2, 0.24, -3),
      // 低空通场展示新机型：B-17E、B-26、复仇者、水牛
      flyby('b17e', -13.5, 5.8, 4.8, 14),
      flyby('b26', -16.0, 4.7, 5.4, 40),
      flyby('avenger', -11.0, 4.0, 6.2, 24),
      flyby('buffalo', -17.0, 3.7, 7.4, 4)
    ]
    for (const item of list) item.obj.visible = false
    return list
  }

  private driveMidwayAir(list: ReturnType<MidwayScene['setupMidwayAir']>, visible: boolean): void {
    const t = this.spent
    for (const item of list) {
      item.obj.visible = visible
      if (!visible) continue
      if (item.type === 'orbit') {
        const a = item.phase + t * item.speed
        const x = Math.cos(a) * item.r
        const z = item.cz + Math.sin(a) * item.r
        const y = item.y + 0.55 + Math.sin(t * 0.5 + item.phase) * 0.45
        item.obj.position.set(x, y, z)
        const tx = -Math.sin(a) * item.speed
        const tz = Math.cos(a) * item.speed
        item.obj.lookAt(x + tx, y, z + tz)
        item.obj.rotateZ(Math.sign(item.speed) * item.bank)
      } else if (item.type === 'parked') {
        item.obj.position.set(item.x, item.y, item.z)
        item.obj.rotation.set(0, item.yaw, 0)
      } else if (item.type === 'flyby') {
        const span = 68
        const x = ((t * item.speed + item.phase) % span) - span / 2
        item.obj.position.set(x, item.y + 0.55 + Math.sin(t * 0.8 + item.phase) * 0.15, item.z)
        item.obj.rotation.set(0, Math.PI / 2, Math.sin(t * 0.6 + item.phase) * 0.06)
      } else {
        const z = -14.3 + ((t * item.speed * 0.68) % 28.56)
        item.obj.position.set(item.x, item.y, z)
        item.obj.rotation.set(0, 0, 0)
      }
    }
  }

  private rangeCam(p: number, a: number, b: number, keys: CamKey[]): { pos: THREE.Vector3; look: THREE.Vector3 } {
    const u = clamp01((p - a) / Math.max(0.0001, b - a))
    return this.applyCameraKeys(u, keys)
  }

  private updatePrologue(_dt: number, p: number): void {
    // 60 秒序幕分五段：
    // 0–12s 山本主力部队（大和、长门、陆奥、凤翔与警戒舰）
    // 12–24s 南云机动部队（四艘舰队航母与护航舰艇，按真实比例拉开间距）
    // 24–36s 中途岛美军（东岛机场与岸基航空兵，新机型低空通场展示）
    // 36–48s 美军第16、第17特混舰队分别成队
    // 48–60s 双方指挥官与全景收束
    const mode: PrologueMode = p < 0.2 ? 'ijnMain' : p < 0.4 ? 'ijnKido' : p < 0.6 ? 'midway' : 'usFleet'
    if (mode !== this.prologueMode) {
      this.prologueMode = mode
      this.applyFleetLayout(mode)
    }
    if (this.island) this.island.visible = false
    if (this.airfield) this.airfield.visible = mode === 'midway'

    const guards = this.actData.zeros as ReturnType<MidwayScene['spawnGuards']>
    this.driveGuards(guards, this.spent)
    for (const g of guards) g.obj.visible = mode === 'ijnMain' || mode === 'ijnKido'
    const kidoCap = this.actData.kidoCap as ReturnType<MidwayScene['setupKidoCap']>
    this.driveKidoCap(kidoCap, mode === 'ijnKido')
    this.driveMidwayAir(this.actData.midwayAir, mode === 'midway')

    let cam: { pos: THREE.Vector3; look: THREE.Vector3 }
    if (p < 0.2) {
      // 山本主力部队：低角度贴近大和号横移，再拉远交代长门、陆奥、凤翔与警戒圈
      cam = this.rangeCam(p, 0, 0.2, [
        { t: 0, pos: [48, 28, 112], look: [0, 5, -2] },
        { t: 0.32, pos: [10, 14, 82], look: [0, 7, -6] },
        { t: 0.64, pos: [-30, 15, 86], look: [-6, 5, 0] },
        { t: 1, pos: [-88, 34, 135], look: [-10, 5, 8] }
      ])
    } else if (p < 0.4) {
      // 日军机动部队：从右舷外侧绕到左后方，展示四艘航母的箱形队列与 11 驱警戒圈
      cam = this.rangeCam(p, 0.2, 0.4, [
        { t: 0, pos: [195, 66, 230], look: [0, 4, 4] },
        { t: 0.32, pos: [168, 50, 232], look: [-3, 3, 0] },
        { t: 0.64, pos: [38, 42, 282], look: [0, 2, 4] },
        { t: 1, pos: [-176, 52, 228], look: [0, 3, 0] }
      ])
    } else if (p < 0.6) {
      // 中途岛东岛机场与岸基航空兵：先全景交代沙岛跑道，再压低镜头贴近停机坪、滑跑中的 B-17E 与低空通场的新机型
      cam = this.rangeCam(p, 0.4, 0.6, [
        { t: 0, pos: [42, 23, 50], look: [0, 3.8, 0] },
        { t: 0.3, pos: [24, 12, 28], look: [0, 3.0, -1] },
        { t: 0.55, pos: [-6.5, 4.2, 17], look: [0, 2.3, -4] },
        { t: 0.82, pos: [-4.0, 3.2, 5], look: [1.5, 1.8, -6] },
        { t: 1, pos: [-1.5, 4.0, 10], look: [0, 2.0, -2] }
      ])
    } else if (p < 0.8) {
      // 美军两支特混舰队：先看第16特混舰队，再横移到第17特混舰队
      cam = this.rangeCam(p, 0.6, 0.8, [
        { t: 0, pos: [-84, 46, 215], look: [-85, 4, 28] },
        { t: 0.34, pos: [-48, 36, 178], look: [-82, 3, 45] },
        { t: 0.58, pos: [8, 48, 218], look: [55, 3, 40] },
        { t: 0.78, pos: [88, 42, 190], look: [90, 4, 38] },
        { t: 1, pos: [148, 50, 202], look: [95, 3, 40] }
      ])
    } else {
      // 双方指挥官：镜头从约克城号一侧拉远，让两支分开机动的特混舰队同框
      cam = this.rangeCam(p, 0.8, 1, [
        { t: 0, pos: [195, 88, 250], look: [55, 4, 38] },
        { t: 0.5, pos: [18, 115, 300], look: [5, 3, 30] },
        { t: 1, pos: [-5, 128, 322], look: [0, 3, 26] }
      ])
    }
    const wobble = Math.sin(this.spent * 0.35) * 0.3
    this.cameraGoal.copy(cam.pos).add(new THREE.Vector3(0, wobble, 0))
    this.lookGoal.copy(cam.look)
  }

  // ---------------------------------------------------------------- 第一幕 · 战前设伏

  private spawnGuards(scale = 1): { obj: THREE.Group; r: number; y: number; speed: number; phase: number; cx: number; cz: number }[] {
    const defs = scale > 1
      ? [
          { r: 96, y: 23, speed: 0.138, phase: 0.4, cx: 0, cz: 20 },
          { r: 124, y: 27, speed: -0.112, phase: 2.3, cx: 0, cz: 10 },
          { r: 78, y: 19, speed: 0.165, phase: 4.1, cx: 10, cz: 30 }
        ]
      : [
          { r: 11.5, y: 8.2, speed: 0.38, phase: 0.4, cx: 2, cz: -4 },
          { r: 14.2, y: 9.6, speed: -0.31, phase: 2.3, cx: 0, cz: -6 },
          { r: 9.2, y: 7.3, speed: 0.46, phase: 4.1, cx: 4, cz: -1 }
        ]
    return defs.map((def) => ({ obj: this.takePlane('zero'), ...def }))
  }

  private driveGuards(guards: ReturnType<MidwayScene['spawnGuards']>, t: number): void {
    for (const g of guards) {
      const a = g.phase + t * g.speed
      g.obj.position.set(g.cx + Math.cos(a) * g.r, g.y + Math.sin(t * 0.6 + g.phase) * 0.3, g.cz + Math.sin(a) * g.r)
      const tx = -Math.sin(a) * g.speed
      const tz = Math.cos(a) * g.speed
      g.obj.lookAt(g.obj.position.x + tx, g.obj.position.y, g.obj.position.z + tz)
      g.obj.rotateZ(Math.sign(g.speed) * 0.16)
    }
  }

  private setupPrelude(): void {
    this.actData = { zeros: this.spawnGuards() }
  }

  private updatePrelude(_dt: number, p: number): void {
    const duration = MIDWAY_ACT_MS.prelude / 1000
    this.driveGuards(this.actData.zeros, this.spent)
    // 巡逻机在 26 秒内保持匀速，镜头从暮色中的美军编队缓缓推向日军机动部队
    const keys: CamKey[] = [
      { t: 0, pos: [15, 11, -46], look: [5, 2.2, -72] },
      { t: 0.34, pos: [3, 13, -33], look: [-1, 2.2, -73] },
      { t: 0.68, pos: [9, 9, 22], look: [2.4, 2.4, -6] },
      { t: 1, pos: [12, 6.5, 28], look: [2, 2.5, -6] }
    ]
    const { pos, look } = this.applyCameraKeys(p, keys)
    // 轻微的波浪起伏镜头，避免长时间静止
    const wobble = Math.sin(this.spent * 0.35) * 0.35
    this.cameraGoal.copy(pos).add(new THREE.Vector3(0, wobble, 0))
    this.lookGoal.copy(look)
    void duration
  }

  // ---------------------------------------------------------------- 第二幕 · 拂晓发现

  private setupContact(): void {
    const pby = this.takePlane('pby')
    const path = curveOf([[-16, 1.9, -50], [-4, 2.15, -30], [6, 2.8, -8], [16, 3.5, 14]])
    const interceptor = this.takePlane('zero')
    const interceptCurve = curveOf([[24, 8.2, 2], [10, 5.4, 5], [-3, 3.8, 10], [-16, 5.6, 21]])
    interceptor.visible = false
    this.actData = {
      pby, path,
      zeros: this.spawnGuards(),
      interceptor, interceptCurve
    }
  }

  private updateContact(_dt: number, p: number): void {
    const data = this.actData
    const pby: THREE.Group = data.pby
    this.flyCurve(pby, data.path, p, Math.sin(this.spent * 0.5) * 0.05)
    this.driveGuards(data.zeros, this.spent)

    const interceptor: THREE.Group = data.interceptor
    if (p < 0.5) {
      interceptor.visible = false
    } else {
      interceptor.visible = true
      const u = clamp01((p - 0.5) / 0.46)
      this.flyCurve(interceptor, data.interceptCurve, u, -Math.sin(u * Math.PI) * 0.3)
      if (p > 0.97) interceptor.visible = false
    }

    const offset = new THREE.Vector3(-3.4, 1.3, -4.4)
    if (p > 0.28) offset.lerp(new THREE.Vector3(-5.8, 1.35, 1.1), smooth((p - 0.28) / 0.34))
    if (p > 0.64) offset.lerp(new THREE.Vector3(-8.6, 4.4, -1.8), smooth((p - 0.64) / 0.36))
    const cam = pby.position.clone().add(offset)
    cam.y += Math.sin(this.spent * 0.7) * 0.12
    const look = pby.position.clone().add(new THREE.Vector3(0.3, 0.2, 2.2))
    if (p > 0.7) look.lerp(new THREE.Vector3(2, 2.5, -6), smooth((p - 0.7) / 0.3) * 0.78)
    this.cameraGoal.copy(cam)
    this.lookGoal.copy(look)
  }

  // ---------------------------------------------------------------- 第三幕 · 空袭中途岛

  private setupFirstWave(): void {
    const centerCurve = curveOf([[0, 4.3, -2], [-10, 5.0, 7], [-24, 5.6, 17], [-42, 4.6, 29]])
    const flight: {
      obj: THREE.Group; start: THREE.Vector3; slot: [number, number, number]
      launchStart: number; launchDur: number; rollSign: number; phase: number
    }[] = []

    const deckPoint = (ship: ShipKey, index: number, count: number): THREE.Vector3 => {
      const home = SHIP_HOME[ship]
      const spread = (index % 2 === 0 ? -1 : 1) * 0.55
      const z = home[2] - 3.2 + (index / Math.max(1, count - 1)) * 5.6
      return new THREE.Vector3(home[0] + spread, 2.75, z)
    }

    const addPlane = (type: PlaneKey, ship: ShipKey, slot: [number, number, number], launchStart: number, index: number, count: number) => {
      flight.push({
        obj: this.takePlane(type),
        start: deckPoint(ship, index, count),
        slot,
        launchStart,
        launchDur: 0.17,
        rollSign: index % 2 === 0 ? 1 : -1,
        phase: index * 1.37
      })
    }

    const kateSlots: [number, number, number][] = [[0, 0, 0], [-1.6, 1.7, 0.15], [1.6, 1.7, 0.15], [-3.2, 3.4, 0.3], [3.2, 3.4, 0.3], [0, 4.3, -0.3]]
    kateSlots.forEach((slot, i) => addPlane('kate', i < 3 ? 'akagi' : 'kaga', slot, 0.02 + i * 0.048, i, 3))

    const valSlots: [number, number, number][] = [[-1.0, 2.3, -1.7], [1.0, 2.3, -1.7], [0, 4.2, -2.0]]
    valSlots.forEach((slot, i) => addPlane('val', 'soryu', slot, 0.05 + i * 0.052, i, 3))

    const zeroSlots: [number, number, number][] = [[-4.4, 0.6, 2.1], [4.4, 0.6, 2.1], [0, 0.2, 3.3]]
    zeroSlots.forEach((slot, i) => addPlane('zero', i < 2 ? 'hiryu' : 'akagi', slot, 0.01 + i * 0.04, i, 2))

    const wildcats = [0, 1, 2].map((i) => ({
      obj: this.takePlane('wildcat'),
      curve: curveOf([
        [48 + i * 2.5, 9.8 + i * 0.7, 46],
        [22 + i, 8.2, 34],
        [-12 - i, 5.6, 14],
        [-46, 2.7 + i * 0.3, 24 + i * 1.6]
      ])
    }))
    this.actData = {
      centerCurve, flight, wildcats,
      bombTimes: [0.56, 0.62, 0.68, 0.73, 0.79, 0.84, 0.9, 0.95],
      flakTimer: 0
    }
  }

  private updateFirstWave(dt: number, p: number): void {
    const data = this.actData
    const centerCurve: THREE.CatmullRomCurve3 = data.centerCurve
    const uForm = clamp01((p - 0.22) / 0.78)
    const center = centerCurve.getPointAt(uForm)
    const tangent3 = centerCurve.getTangentAt(uForm)
    const tangentH = tangent3.clone().setY(0).normalize()
    const right = new THREE.Vector3().crossVectors(tangentH, new THREE.Vector3(0, 1, 0)).normalize()
    const up = new THREE.Vector3(0, 1, 0)

    for (const f of data.flight) {
      const obj: THREE.Group = f.obj
      const slot: [number, number, number] = f.slot
      const formPos = center.clone()
        .addScaledVector(right, slot[0])
        .addScaledVector(tangentH, -slot[1])
        .addScaledVector(up, slot[2])
      if (p <= f.launchStart) {
        obj.position.copy(f.start)
        obj.lookAt(f.start.clone().add(new THREE.Vector3(0, 0.15, 1)))
        continue
      }
      if (p < f.launchStart + f.launchDur) {
        const k = smooth((p - f.launchStart) / f.launchDur)
        const pos = f.start.clone().lerp(formPos, k)
        pos.y += Math.sin(k * Math.PI) * 0.8
        obj.position.copy(pos)
        obj.lookAt(pos.clone().addScaledVector(tangentH, 2).add(new THREE.Vector3(0, 0.5 * (1 - k), 0)))
        obj.rotateZ(Math.sin(k * Math.PI) * 0.2 * f.rollSign)
        continue
      }
      obj.position.copy(formPos)
      obj.position.y += Math.sin(this.elapsed * 1.1 + f.phase) * 0.1
      obj.lookAt(formPos.clone().add(tangent3))
      obj.rotateZ(Math.sin(this.elapsed * 0.8 + f.phase) * 0.05)
    }

    // 中途岛机场与油库中弹起火
    data.bombTimes.forEach((time: number, index: number) => {
      if (p >= time && this.once(`islandBomb${index}`)) {
        if (this.once('islandBurn')) {
          this.islandBurning = true
          for (const fire of this.islandFires) fire.visible = true
        }
        const base = this.islandBurnPoints[index % this.islandBurnPoints.length]
        const pos = base.clone().add(new THREE.Vector3((Math.random() - 0.5) * 2.4, Math.random() * 0.5, (Math.random() - 0.5) * 2.4))
        this.fx.explosion(pos, 0.85 + Math.random() * 0.55)
      }
    })

    // 野猫从侧上方切入，舰队上空高射炮火绽放
    for (const w of data.wildcats) {
      const obj: THREE.Group = w.obj
      if (p < 0.54 || p > 0.975) {
        obj.visible = false
        continue
      }
      obj.visible = true
      const u = clamp01((p - 0.54) / 0.42)
      this.flyCurve(obj, w.curve, u, Math.sin(u * Math.PI) * 0.28)
    }
    if (p > 0.5) {
      data.flakTimer -= dt
      if (data.flakTimer <= 0) {
        data.flakTimer = 0.16
        for (let i = 0; i < 2; i += 1) {
          const pos = center.clone().add(new THREE.Vector3((Math.random() - 0.5) * 10, (Math.random() - 0.3) * 4, (Math.random() - 0.5) * 10))
          this.fx.flak(pos, 0.5 + Math.random() * 0.35)
        }
      }
    }

    const fixed = this.applyCameraKeys(p, [
      { t: 0, pos: [9.5, 5.2, 14], look: [2.5, 3.0, -6] },
      { t: 0.16, pos: [11.5, 6.4, 5], look: [2, 4.2, -8] },
      { t: 0.3, pos: [11, 8.6, -6], look: [-4, 5.2, 6] }
    ])
    const camDyn = center.clone()
      .addScaledVector(tangentH, -8.5)
      .addScaledVector(right, 6.2)
      .addScaledVector(up, 2.6)
    const lookDyn = center.clone().addScaledVector(tangent3, 2.4)
    if (p > 0.74) {
      const k = smooth((p - 0.74) / 0.26)
      camDyn.lerp(center.clone().addScaledVector(tangentH, -4.2).addScaledVector(right, 5.8).addScaledVector(up, 3.4), k)
      lookDyn.lerp(center.clone().addScaledVector(tangent3, 7).addScaledVector(right, -1.5).addScaledVector(up, -0.4), k)
    }
    const blend = smooth((p - 0.24) / 0.1)
    this.cameraGoal.copy(fixed.pos).lerp(camDyn, blend)
    this.lookGoal.copy(fixed.look).lerp(lookDyn, blend)
  }
  // ---------------------------------------------------------------- 第四幕 · 鱼雷机悲歌

  private setupTorpedo(): void {
    const killPs: (number | null)[] = [0.42, 0.55, null, 0.82, 0.5, 0.66, 0.74, null]
    const tbds = Array.from({ length: 8 }, (_, i) => {
      const row = i < 4 ? 0 : 1
      const col = i % 4
      const sx = (row === 0 ? -7 : 5) + col * 2.2
      const sz = -44 + row * 1.6
      const ex = (row === 0 ? -1.5 : 4.5) + col * 1.4
      const ez = 2 + col * 0.7
      const curve = curveOf([
        [sx, 0.9, sz],
        [sx * 0.8, 0.72, -27],
        [ex * 1.05 + 2, 0.76, -13],
        [ex, 0.86, ez - 3],
        [ex + 7 + row * 2, 1.1, ez + 7],
        [ex + 17 + row * 3, 2.4, ez + 20]
      ])
      return {
        obj: this.takePlane('tbd'),
        curve,
        killP: killPs[i],
        fall: null as { t: number; start: THREE.Vector3 } | null,
        dead: false
      }
    })
    const zeroCurves = [
      curveOf([[-16, 6.8, -34], [-8, 2.4, -22], [0, 1.6, -8], [10, 3.2, 4], [18, 7.0, 14]]),
      curveOf([[-2, 7.4, -38], [4, 2.6, -24], [10, 1.8, -10], [18, 3.4, 2], [24, 7.2, 12]]),
      curveOf([[10, 6.6, -32], [14, 2.5, -18], [10, 1.7, -4], [2, 3.4, 8], [-8, 6.8, 16]]),
      curveOf([[6, 7.2, -36], [0, 2.8, -26], [-4, 1.9, -12], [-10, 3.6, 2], [-16, 7.0, 14]])
    ]
    const zeros = zeroCurves.map((curve, i) => ({ obj: this.takePlane('zero'), curve, sign: i % 2 === 0 ? 1 : -1 }))
    for (const z of zeros) z.obj.visible = false
    this.actData = { tbds, zeros, hero: tbds[7].obj, flakTimer: 0, torpedoes: [] as { mesh: THREE.Mesh; life: number }[] }
  }

  private updateTorpedo(dt: number, p: number): void {
    const data = this.actData
    for (let i = 0; i < data.tbds.length; i += 1) {
      const tbd = data.tbds[i]
      if (tbd.dead) continue
      if (tbd.killP !== null && p >= tbd.killP) {
        if (!tbd.fall) tbd.fall = { t: 0, start: tbd.obj.position.clone() }
        tbd.fall.t += dt
        const k = clamp01(tbd.fall.t / 0.62)
        tbd.obj.position.copy(tbd.fall.start)
        tbd.obj.position.y = Math.max(0.16, tbd.fall.start.y * (1 - k * k))
        tbd.obj.position.z += k * 1.4
        tbd.obj.rotateZ(dt * 5.2)
        tbd.obj.rotateX(-dt * 2.0)
        if (k >= 1) {
          tbd.dead = true
          tbd.obj.visible = false
          this.fx.explosion(tbd.obj.position, 0.95)
        }
        continue
      }
      this.flyCurve(tbd.obj, tbd.curve, clamp01(p), Math.sin(this.spent * 2.1 + i) * 0.07)
    }

    const zeroU = clamp01((p - 0.16) / 0.7)
    for (const z of data.zeros) {
      const obj: THREE.Group = z.obj
      if (p < 0.16 || p > 0.9) {
        obj.visible = false
        continue
      }
      obj.visible = true
      this.flyCurve(obj, z.curve, zeroU, Math.sin(zeroU * Math.PI) * 0.32 * z.sign)
    }

    // 鱼雷入水：幸存的 TBD 在接近舰队时投雷，两道航迹直扑日舰
    if (p >= 0.72 && this.once('torpedoDrop')) {
      for (const index of [2, 7]) {
        const tbd = data.tbds[index]
        if (!tbd.obj.visible) continue
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 2.6), this.wakeMat!.clone())
        ;(mesh.material as THREE.MeshBasicMaterial).opacity = 0.9
        mesh.rotation.x = -Math.PI / 2
        mesh.position.set(tbd.obj.position.x, 0.07, tbd.obj.position.z + 2.2)
        this.planeGroup.add(mesh)
        data.torpedoes.push({ mesh, life: 3.4 })
      }
    }
    for (let i = data.torpedoes.length - 1; i >= 0; i -= 1) {
      const torp = data.torpedoes[i]
      torp.life -= dt
      torp.mesh.position.z += dt * 7.5
      const mat = torp.mesh.material as THREE.MeshBasicMaterial
      mat.opacity = Math.max(0, Math.min(0.9, torp.life * 0.6))
      if (torp.life <= 0) {
        this.planeGroup.remove(torp.mesh)
        torp.mesh.geometry.dispose()
        mat.dispose()
        data.torpedoes.splice(i, 1)
      }
    }

    // 高射炮火与近失弹水柱
    if (p > 0.14) {
      data.flakTimer -= dt
      if (data.flakTimer <= 0) {
        data.flakTimer = 0.13
        const alive = data.tbds.filter((item: any) => item.obj.visible && !item.fall)
        const sample = alive.length > 0 ? alive[Math.floor(Math.random() * alive.length)] : data.tbds[7]
        const base: THREE.Vector3 = sample.obj.position
        const pos = base.clone().add(new THREE.Vector3((Math.random() - 0.5) * 3.4, 0.5 + Math.random() * 1.6, (Math.random() - 0.5) * 5))
        this.fx.flak(pos, 0.42 + Math.random() * 0.3)
        if (Math.random() < 0.4) {
          this.fx.spawn('splash', base.clone().setY(0.05).add(new THREE.Vector3((Math.random() - 0.5) * 3, 0, (Math.random() - 0.5) * 4)), {
            life: 0.9, size: 0.9, sizeEnd: 1.6, opacity: 0.75, widthRatio: 0.6
          })
        }
        if (Math.random() < 0.3) {
          this.fx.explosion(base.clone().add(new THREE.Vector3((Math.random() - 0.5) * 2.4, 0.1, (Math.random() - 0.5) * 3)), 0.5)
        }
      }
    }

    // 镜头贴着主角 TBD 低空飞行，末段拉高俯瞰舰队与落水水柱
    const hero: THREE.Group = data.hero
    const offset = new THREE.Vector3(2.6, 1.75, -5.2)
    if (p > 0.44) offset.lerp(new THREE.Vector3(4.9, 2.1, -2.6), smooth((p - 0.44) / 0.3))
    if (p > 0.78) offset.lerp(new THREE.Vector3(6.6, 4.6, -7.6), smooth((p - 0.78) / 0.22))
    const cam = hero.position.clone().add(offset)
    cam.y = Math.max(cam.y, 1.4)
    const look = hero.position.clone().add(new THREE.Vector3(0, 0.15, 3.0))
    if (p > 0.48) look.lerp(new THREE.Vector3(2.5, 2.2, 0), smooth((p - 0.48) / 0.32) * 0.62)
    this.cameraGoal.copy(cam)
    this.lookGoal.copy(look)
  }

  // ---------------------------------------------------------------- 第五幕 · 俯冲五分钟

  private setupDive(): void {
    const targetKeys: ShipKey[] = ['akagi', 'akagi', 'akagi', 'soryu', 'soryu', 'soryu', 'kaga', 'kaga', 'kaga']
    const sbds = targetKeys.map((key, i) => {
      const home = SHIP_HOME[key]
      const col = i % 3
      const row = Math.floor(i / 3)
      const sideX = (col - 1) * 1.7
      const tx = home[0] + sideX
      const tz = home[2]
      const startX = 2 + (row - 1) * 3.4 + (col - 1) * 0.9
      const startY = 17.6 + (i % 2) * 0.8 + row * 0.35
      const startZ = -36 - row * 2.8
      const curve = curveOf([
        [startX, startY, startZ],
        [startX * 0.55 + tx * 0.45, 13.8, -23],
        [tx - 1.2, 11.4, tz - 12],
        [tx, 3.9, tz - 0.5],
        [tx + 2.4, 1.0, tz + 10.8],
        [tx + 4.8, 2.4, tz + 36]
      ])
      return { obj: this.takePlane('sbd'), curve, delay: col * 0.012 + row * 0.02 }
    })
    this.actData = { sbds }
  }

  private updateDive(_dt: number, p: number): void {
    const data = this.actData
    for (const sbd of data.sbds) {
      const u = clamp01((p - 0.06 - sbd.delay) / 0.74)
      this.flyCurve(sbd.obj, sbd.curve, u, Math.sin(u * Math.PI) * 0.06)
    }

    const hits: { p: number; ship: ShipKey; off: [number, number, number]; scale: number; roll?: number; sink?: number; burn?: number }[] = [
      { p: 0.36, ship: 'akagi', off: [0.7, 2.7, 1.2], scale: 1.7, roll: 0.17, sink: 0.55, burn: 1.25 },
      { p: 0.42, ship: 'akagi', off: [-1.1, 2.4, -1.9], scale: 1.35 },
      { p: 0.4, ship: 'kaga', off: [0.9, 2.6, 0.6], scale: 1.55, roll: 0.14, sink: 0.45, burn: 1.15 },
      { p: 0.45, ship: 'kaga', off: [-0.7, 2.4, -2.2], scale: 1.3 },
      { p: 0.5, ship: 'soryu', off: [0.5, 2.6, 0.5], scale: 1.75, roll: 0.2, sink: 0.7, burn: 1.3 },
      { p: 0.55, ship: 'soryu', off: [-0.9, 2.4, -1.6], scale: 1.45 }
    ]
    hits.forEach((hit, index) => {
      if (p < hit.p || !this.once(`diveHit${index}`)) return
      const home = SHIP_HOME[hit.ship]
      const pos = new THREE.Vector3(home[0] + hit.off[0], hit.off[1], home[2] + hit.off[2])
      this.fx.explosion(pos, hit.scale)
      this.fx.spawn('fire', pos.clone().add(new THREE.Vector3(0, 1.2, 0)), {
        life: 1.4, size: 2.4 * hit.scale, sizeEnd: 0.6, opacity: 0.9
      })
      if (hit.roll !== undefined && hit.sink !== undefined && hit.burn !== undefined) {
        this.setShipDamage(hit.ship, hit.roll, hit.sink, hit.burn)
      }
    })

    const lead: THREE.Group = data.sbds[0].obj
    const fixed = this.applyCameraKeys(p, [
      { t: 0, pos: [18, 20.5, -34], look: [2, 7, -4] },
      { t: 0.2, pos: [13, 18.5, -27], look: [2, 4.5, -6] }
    ])
    const offset = new THREE.Vector3(6.8, 3.2, -7.4)
    if (p > 0.42) offset.lerp(new THREE.Vector3(4.6, 2.4, -5.2), smooth((p - 0.42) / 0.2))
    if (p > 0.55) offset.lerp(new THREE.Vector3(5.4, 4.8, -9.6), smooth((p - 0.55) / 0.14))
    const camDyn = lead.position.clone().add(offset)
    camDyn.y = Math.max(camDyn.y, 2.3)
    const lookDyn = lead.position.clone().add(new THREE.Vector3(0, -1.2, 2.2))
    if (p > 0.5) lookDyn.lerp(new THREE.Vector3(1.5, 2.8, -5), smooth((p - 0.5) / 0.2) * 0.7)
    const blendIn = smooth((p - 0.18) / 0.08)
    this.cameraGoal.copy(fixed.pos).lerp(camDyn, blendIn)
    this.lookGoal.copy(fixed.look).lerp(lookDyn, blendIn)

    if (p > 0.56) {
      const pull = this.applyCameraKeys(p, [
        { t: 0.56, pos: [10.5, 7.5, 14], look: [1.5, 2.8, -5] },
        { t: 0.78, pos: [13.5, 10.8, 22], look: [0.5, 2.8, -4] },
        { t: 1, pos: [18.5, 15.8, 31], look: [0, 3.2, -2] }
      ])
      const k = smooth((p - 0.56) / 0.16)
      this.cameraGoal.lerp(pull.pos, k)
      this.lookGoal.lerp(pull.look, k)
    }
  }

  // ---------------------------------------------------------------- 第六幕 · 飞龙反击与终局

  private setupEndgame(): void {
    this.setShipDamage('akagi', 0.17, 0.58, 1.25, true)
    this.setShipDamage('kaga', 0.14, 0.48, 1.15, true)
    this.setShipDamage('soryu', 0.2, 0.72, 1.3, true)
    this.seedBurn('akagi', 4)
    this.seedBurn('kaga', 4)
    this.seedBurn('soryu', 4)

    const vals = Array.from({ length: 6 }, (_, i) => {
      const side = ((i % 3) - 1) * 1.5
      const back = Math.floor(i / 3) * 2.2
      const yOff = (i % 2) * 0.45
      const curve = curveOf([
        [-2 + side * 0.5, 5.0 + yOff, 15 - back],
        [-4 + side * 0.7, 5.6 + yOff, -22 - back],
        [-8 + side, 4.4 + yOff, -54 - back * 0.6],
        [-8 + side * 0.8, 3.0 + yOff, -67],
        [-4 + side, 1.55, -86 - back],
        [2 + side, 3.4, -112]
      ])
      return { obj: this.takePlane('val'), curve, bank: (i % 2 === 0 ? 1 : -1) * 0.12 }
    })

    const sbds = Array.from({ length: 6 }, (_, i) => {
      const side = ((i % 3) - 1) * 1.6
      const row = Math.floor(i / 3)
      const curve = curveOf([
        [-4 + side, 16.6 + row * 0.7, -18 - row * 2.6],
        [-3.5 + side * 0.6, 13, -5],
        [-3 + side, 10.4, 5],
        [-3 + side, 3.7, 10.0],
        [-0.8 + side, 0.95, 21],
        [1.4 + side, 2.4, 44]
      ])
      return { obj: this.takePlane('sbd'), curve, delay: row * 0.014 + (i % 3) * 0.006 }
    })
    for (const v of vals) v.obj.visible = false
    for (const s of sbds) s.obj.visible = false

    this.actData = {
      vals, sbds,
      yorkHits: [
        { p: 0.16, off: [0.4, 2.9, 1.6], scale: 1.5 },
        { p: 0.205, off: [-1.0, 2.6, -1.4], scale: 1.35 },
        { p: 0.24, off: [0.9, 2.4, -2.6], scale: 1.15 }
      ],
      hiryuHits: [
        { p: 0.385, off: [0.5, 2.7, 0.9], scale: 1.7 },
        { p: 0.415, off: [-0.9, 2.5, -1.2], scale: 1.45 },
        { p: 0.45, off: [0.8, 2.4, -2.4], scale: 1.3 }
      ]
    }
  }

  private updateEndgame(_dt: number, p: number): void {
    const data = this.actData
    // 飞龙号舰爆：从机动部队起飞，俯冲攻击约克城号
    for (const v of data.vals) {
      const obj: THREE.Group = v.obj
      if (p > 0.335) {
        obj.visible = false
        continue
      }
      obj.visible = true
      const u = clamp01(p / 0.27)
      this.flyCurve(obj, v.curve, u, Math.sin(u * Math.PI) * v.bank)
    }
    data.yorkHits.forEach((hit: any, index: number) => {
      if (p < hit.p || !this.once(`yorkHit${index}`)) return
      const pos = new THREE.Vector3(SHIP_HOME.yorktown[0] + hit.off[0], hit.off[1], SHIP_HOME.yorktown[2] + hit.off[2])
      this.fx.explosion(pos, hit.scale)
      if (this.once('yorkDmg')) this.setShipDamage('yorktown', -0.17, 0.55, 1.25)
    })

    // 企业号 SBD：俯冲攻击飞龙号
    for (const s of data.sbds) {
      const obj: THREE.Group = s.obj
      if (p < 0.29 || p > 0.56) {
        obj.visible = false
        continue
      }
      obj.visible = true
      const u = clamp01((p - 0.29 - s.delay) / 0.26)
      this.flyCurve(obj, s.curve, u, Math.sin(u * Math.PI) * 0.08)
    }
    data.hiryuHits.forEach((hit: any, index: number) => {
      if (p < hit.p || !this.once(`hiryuHit${index}`)) return
      const pos = new THREE.Vector3(SHIP_HOME.hiryu[0] + hit.off[0], hit.off[1], SHIP_HOME.hiryu[2] + hit.off[2])
      this.fx.explosion(pos, hit.scale)
      if (this.once('hiryuDmg')) this.setShipDamage('hiryu', 0.16, 0.42, 1.25)
    })

    // 终局：自沉与下沉加重
    if (p > 0.6 && this.once('scuttle')) {
      this.setShipDamage('akagi', 0.24, 1.5, 1.25)
      this.setShipDamage('kaga', 0.18, 1.2, 1.15)
      this.setShipDamage('soryu', 0.27, 1.7, 1.3)
      this.setShipDamage('hiryu', 0.22, 1.3, 1.25)
      this.setShipDamage('yorktown', -0.24, 1.35, 1.25)
    }

    const { pos, look } = this.applyCameraKeys(p, [
      { t: 0, pos: [2, 8.5, -56], look: [-8, 2.8, -76] },
      { t: 0.12, pos: [3, 7.8, -60], look: [-8, 2.8, -75] },
      { t: 0.2, pos: [1.5, 6.8, -59], look: [-8, 3.2, -76] },
      { t: 0.29, pos: [4.2, 8.4, -53], look: [-8, 3.0, -76] },
      { t: 0.38, pos: [8.5, 10.5, -18], look: [-3, 4.5, 6] },
      { t: 0.44, pos: [7.5, 9.0, -2], look: [-3, 3.2, 9.5] },
      { t: 0.52, pos: [6.5, 7.4, 3], look: [-3, 3.0, 10] },
      { t: 0.6, pos: [9.5, 8.8, 15], look: [-1, 2.8, 7] },
      { t: 0.8, pos: [17, 11.5, 25], look: [0, 2.8, 2] },
      { t: 1, pos: [24, 18.5, 37], look: [-1, 3.4, 1] }
    ])
    this.cameraGoal.copy(pos)
    this.lookGoal.copy(look)
  }

  dispose(): void {
    this.planeGroup.removeFromParent()
    this.stage.dispose()
    this.fx.dispose()
    this.envTarget?.dispose()
    this.wakeMat?.dispose()
    for (const wake of this.wakes) wake.geometry.dispose()
    for (const wake of this.fleetWakes) wake.geometry.dispose()
    for (const mat of this.islandMats) mat.dispose()
    for (const fire of this.islandFires) {
      fire.geometry.dispose()
      ;(fire.material as THREE.Material).dispose()
    }
  }
}
