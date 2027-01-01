import * as THREE from 'three'
import type { SceneRuntime } from '@/engine/types'
import type { PauseLookLimits } from '@/engine/pauseLook'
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
/** 序幕舰队缓慢航行速度（单位/秒；镜头同步平移，使舰队相对海面缓慢前进） */
const PROLOGUE_DRIFT_SPEED = 0.55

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
  body: THREE.Group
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
 * 中途岛海战 3D 舞台：海天环境、双方舰队、五幕分镜动画与镜头编排。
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
  /** 镜头硬切标记：序幕换段/换幕时由适配器直接切到新机位，避免镜头横跨海面 */
  cameraCut = false
  private wakes: THREE.Mesh[] = []
  private envTarget: THREE.WebGLRenderTarget | null = null
  private wakeMat: THREE.MeshBasicMaterial | null = null
  private islandMats: THREE.Material[] = []
  private islandFires: THREE.Mesh[] = []
  private airfieldMats: THREE.Material[] = []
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
      opacity: 0.42,
      color: 0xd6e6f4,
      depthWrite: false
    })
    SHIP_KEYS.forEach((key, index) => {
      const root = new THREE.Group()
      const home = SHIP_HOME[key]
      root.position.set(home[0], home[1], home[2])
      root.userData.baseX = home[0]
      root.userData.baseZ = home[2]
      const body = shipInstances[index]
      root.add(body)
      const len = SHIP_LENGTH[key]
      const wakeLen = len * 1.25
      const wakeGeo = new THREE.PlaneGeometry(len * 0.82, wakeLen, 1, 1)
      const wake = new THREE.Mesh(wakeGeo, this.wakeMat!)
      wake.rotation.x = -Math.PI / 2
      wake.position.set(0, 0.04, -len / 2 - wakeLen / 2 + 1.2)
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
      root.userData.baseX = 0
      root.userData.baseZ = 0
      const wakeLen = len * 1.25
      const wakeGeo = new THREE.PlaneGeometry(len * 0.78, wakeLen, 1, 1)
      const wake = new THREE.Mesh(wakeGeo, this.wakeMat!)
      wake.rotation.x = -Math.PI / 2
      wake.position.set(0, 0.04, -len / 2 - wakeLen / 2 + 1.0)
      wake.raycast = () => {}
      root.add(wake)
      root.userData.targetId = FLEET_TARGET[def.id] ?? def.id
      root.visible = false
      this.fleetWakes.push(wake)
      this.scene.add(root)
      this.fleet.set(def.id, { id: def.id, root, body, len })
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

  /** 中途岛环礁的简化远景（仅第二幕正面出现，其余幕作远景氛围） */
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
    const water = new THREE.MeshStandardMaterial({ color: 0x0c3d6c, roughness: 0.25, metalness: 0.1 })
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
    // 油库 / 机库火光（第二幕点亮）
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

  /**
   * 序幕专用中途岛东岛机场：按 1 单位 = 10 米重建完整岛屿（陆地约 1.6 km × 1.1 km）。
   * 包含泻湖浅滩、沙滩/草地贴图、三条交叉跑道、滑行道、停机坪、机库、营房、油库、塔台、
   * 岸防高炮、棕榈与水上飞机坡道；所有岸基飞机均停放于机场，不安排起飞或飞行表演。
   */
  private buildAirfield(): void {
    const g = new THREE.Group()
    g.visible = false
    g.name = 'midwayAirfield'
    // 抬高到海面以上，避免近裁面 0.001 时与海面深度冲突导致沙岛/跑道被海面遮住
    g.position.y = 0.55

    const canvasTex = (w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void): THREE.CanvasTexture => {
      const c = document.createElement('canvas')
      c.width = w
      c.height = h
      const ctx = c.getContext('2d')!
      draw(ctx)
      const tex = new THREE.CanvasTexture(c)
      tex.colorSpace = THREE.SRGBColorSpace
      tex.wrapS = THREE.RepeatWrapping
      tex.wrapT = THREE.RepeatWrapping
      tex.anisotropy = 8
      return tex
    }
    const speckle = (ctx: CanvasRenderingContext2D, w: number, h: number, count: number, colors: string[], alpha: number, maxR: number): void => {
      for (let i = 0; i < count; i += 1) {
        ctx.globalAlpha = alpha * (0.45 + Math.random() * 0.55)
        ctx.fillStyle = colors[Math.floor(Math.random() * colors.length)]
        const r = 0.6 + Math.random() * maxR
        ctx.beginPath()
        ctx.ellipse(Math.random() * w, Math.random() * h, r, r * (0.45 + Math.random() * 0.75), Math.random() * Math.PI, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
    }

    const sandTex = canvasTex(256, 256, (ctx) => {
      ctx.fillStyle = '#cdbd94'
      ctx.fillRect(0, 0, 256, 256)
      speckle(ctx, 256, 256, 900, ['#b9a97e', '#dfd2ae', '#a89974', '#c4b38b'], 0.28, 2.2)
    })
    const grassTex = canvasTex(256, 256, (ctx) => {
      ctx.fillStyle = '#5d7049'
      ctx.fillRect(0, 0, 256, 256)
      speckle(ctx, 256, 256, 1400, ['#4b5f3b', '#6f8254', '#7c7a52', '#435534', '#68784b'], 0.34, 3.0)
    })
    grassTex.repeat.set(0.08, 0.08)
    const runwayTex = canvasTex(256, 1024, (ctx) => {
      // 夯实的珊瑚土/泥土跑道：暖褐色基底 + 大块色斑 + 车辙与碎石，无混凝土白线
      ctx.fillStyle = '#8b7654'
      ctx.fillRect(0, 0, 256, 1024)
      for (let i = 0; i < 70; i += 1) {
        ctx.globalAlpha = 0.12 + Math.random() * 0.16
        ctx.fillStyle = ['#7a6646', '#9b8761', '#6f5c3f', '#a38f69', '#846f4c'][Math.floor(Math.random() * 5)]
        const w = 30 + Math.random() * 120
        const h = 40 + Math.random() * 180
        ctx.beginPath()
        ctx.ellipse(Math.random() * 256, Math.random() * 1024, w * 0.5, h * 0.5, Math.random() * 0.4 - 0.2, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
      speckle(ctx, 256, 1024, 2600, ['#6b583c', '#a08c66', '#7c6848', '#b09a72', '#5e4d35'], 0.34, 2.2)
      // 纵向车辙与压实的深色带
      for (let i = 0; i < 10; i += 1) {
        const x = 24 + Math.random() * 208
        ctx.strokeStyle = 'rgba(74,59,39,' + (0.12 + Math.random() * 0.16).toFixed(3) + ')'
        ctx.lineWidth = 3 + Math.random() * 7
        ctx.beginPath()
        let y = -20
        ctx.moveTo(x, y)
        while (y < 1044) {
          y += 40 + Math.random() * 60
          ctx.lineTo(x + (Math.random() - 0.5) * 18, y)
        }
        ctx.stroke()
      }
      // 跑道边缘被履带压碎的浅色土与碎石
      for (const side of [0, 1]) {
        for (let y = 0; y < 1024; y += 18) {
          ctx.fillStyle = 'rgba(168,148,112,' + (0.25 + Math.random() * 0.25).toFixed(3) + ')'
          const x = side === 0 ? 2 + Math.random() * 10 : 244 + Math.random() * 10
          ctx.beginPath()
          ctx.ellipse(x, y, 5 + Math.random() * 8, 8 + Math.random() * 12, 0, 0, Math.PI * 2)
          ctx.fill()
        }
      }
      // 中央被轮胎磨出的浅色土带
      const wear = ctx.createLinearGradient(0, 0, 256, 0)
      wear.addColorStop(0, 'rgba(160,140,104,0)')
      wear.addColorStop(0.35, 'rgba(160,140,104,0.16)')
      wear.addColorStop(0.5, 'rgba(174,154,116,0.22)')
      wear.addColorStop(0.65, 'rgba(160,140,104,0.16)')
      wear.addColorStop(1, 'rgba(160,140,104,0)')
      ctx.fillStyle = wear
      ctx.fillRect(0, 0, 256, 1024)
    })
    const concreteTex = canvasTex(256, 256, (ctx) => {
      // 停机坪同样为压实的珊瑚土/泥土，不画水泥分缝
      ctx.fillStyle = '#978463'
      ctx.fillRect(0, 0, 256, 256)
      for (let i = 0; i < 26; i += 1) {
        ctx.globalAlpha = 0.1 + Math.random() * 0.14
        ctx.fillStyle = ['#857253', '#a8946f', '#7c6a4b', '#b09a74'][Math.floor(Math.random() * 4)]
        ctx.beginPath()
        ctx.ellipse(Math.random() * 256, Math.random() * 256, 20 + Math.random() * 60, 16 + Math.random() * 50, Math.random() * Math.PI, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
      speckle(ctx, 256, 256, 1100, ['#756345', '#b09a74', '#8a7756', '#68573b'], 0.3, 2.6)
      for (let i = 0; i < 6; i += 1) {
        ctx.strokeStyle = 'rgba(70,56,38,' + (0.08 + Math.random() * 0.1).toFixed(3) + ')'
        ctx.lineWidth = 2 + Math.random() * 4
        ctx.beginPath()
        const y = Math.random() * 256
        ctx.moveTo(0, y)
        ctx.quadraticCurveTo(128, y + (Math.random() - 0.5) * 30, 256, y + (Math.random() - 0.5) * 20)
        ctx.stroke()
      }
    })
    concreteTex.repeat.set(0.5, 0.5)

    const sandMat = new THREE.MeshStandardMaterial({ map: sandTex, roughness: 0.96, metalness: 0 })
    const grassMat = new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.94, metalness: 0 })
    const grassDarkMat = new THREE.MeshStandardMaterial({ color: 0x526747, roughness: 0.95 })
    const grassLightMat = new THREE.MeshStandardMaterial({ color: 0x6f7f57, roughness: 0.95 })
    const reefMat = new THREE.MeshStandardMaterial({ color: 0x15557a, roughness: 0.35, metalness: 0.05, transparent: true, opacity: 0.42, depthWrite: false })
    const shallowMat = new THREE.MeshStandardMaterial({ color: 0x1e6f96, roughness: 0.3, metalness: 0.04, transparent: true, opacity: 0.36, depthWrite: false })
    const runwayMat = new THREE.MeshStandardMaterial({ map: runwayTex, roughness: 0.97, metalness: 0 })
    const apronMat = new THREE.MeshStandardMaterial({ map: concreteTex, roughness: 0.97, metalness: 0 })
    const taxiMat = new THREE.MeshStandardMaterial({ color: 0x7d6b4d, roughness: 0.96 })
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x95845f, roughness: 0.97 })
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x716c61, roughness: 0.86, metalness: 0.06 })
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x6b4f3a, roughness: 0.84, metalness: 0.1 })
    const tinMat = new THREE.MeshStandardMaterial({ color: 0x858985, roughness: 0.58, metalness: 0.32 })
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x2c3235, roughness: 0.82, metalness: 0.08 })
    const tankMat = new THREE.MeshStandardMaterial({ color: 0x9a9d98, roughness: 0.64, metalness: 0.26 })
    const revetMat = new THREE.MeshStandardMaterial({ color: 0xa58f6a, roughness: 0.97 })
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6f5a41, roughness: 0.95 })
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x3f5f38, roughness: 0.88 })
    const bushMat = new THREE.MeshStandardMaterial({ color: 0x4b633e, roughness: 0.94 })
    const mats: THREE.Material[] = [
      sandMat, grassMat, grassDarkMat, grassLightMat, reefMat, shallowMat, runwayMat, apronMat,
      taxiMat, roadMat, wallMat, roofMat, tinMat, darkMat, tankMat, revetMat, trunkMat, leafMat, bushMat
    ]
    this.airfieldMats = mats

    const shapeOf = (rx: number, rz: number): THREE.Shape => {
      const s = new THREE.Shape()
      const steps = 96
      for (let i = 0; i <= steps; i += 1) {
        const a = (i / steps) * Math.PI * 2
        const wob = 1 + 0.045 * Math.sin(3 * a + 0.4) + 0.028 * Math.sin(5 * a - 1.2) + 0.018 * Math.cos(9 * a + 0.7)
        const x = Math.cos(a) * rx * wob
        const z = Math.sin(a) * rz * wob
        if (i === 0) s.moveTo(x, z)
        else s.lineTo(x, z)
      }
      return s
    }
    const flatShape = (rx: number, rz: number, y: number, mat: THREE.Material): THREE.Mesh => {
      const geo = new THREE.ShapeGeometry(shapeOf(rx, rz))
      geo.rotateX(-Math.PI / 2)
      const mesh = new THREE.Mesh(geo, mat)
      mesh.position.y = y
      g.add(mesh)
      return mesh
    }
    // 环礁浅滩与沙滩（不规则岛形，面积较早期放大约一倍，为机场外围留出成片林地）
    flatShape(154, 106, 0.025, reefMat)
    flatShape(136, 92, 0.04, shallowMat)
    const sandGeo = new THREE.ExtrudeGeometry(shapeOf(114, 74), {
      depth: 0.32, bevelEnabled: true, bevelSize: 0.16, bevelThickness: 0.1, bevelSegments: 2, curveSegments: 1
    })
    sandGeo.rotateX(-Math.PI / 2)
    sandGeo.computeBoundingBox()
    const sandBounds = sandGeo.boundingBox!
    const landHeight = sandBounds.max.y - sandBounds.min.y
    sandGeo.translate(0, -sandBounds.min.y, 0)
    const sandMesh = new THREE.Mesh(sandGeo, sandMat)
    sandMesh.position.y = 0.05
    g.add(sandMesh)
    const surf = 0.05 + landHeight
    g.userData.surfaceY = surf

    const grassGeo = new THREE.ShapeGeometry(shapeOf(104, 64))
    grassGeo.rotateX(-Math.PI / 2)
    const grassMesh = new THREE.Mesh(grassGeo, grassMat)
    grassMesh.position.y = surf + 0.04
    g.add(grassMesh)
    for (const [x, z, rx, rz, mat] of [
      [-46, -30, 18, 9, grassDarkMat], [36, -34, 20, 10, grassLightMat], [-18, 42, 20, 7, grassDarkMat],
      [44, 26, 14, 10, grassLightMat], [-62, 8, 11, 18, grassDarkMat], [2, -42, 24, 8, grassLightMat],
      // 林地林下地被，压暗成片树林的底色
      [-76, -32, 14, 10, grassDarkMat], [-76, 20, 13, 11, grassDarkMat], [-54, 45, 10, 6, grassDarkMat],
      [6, -57, 25, 5, grassDarkMat], [66, -34, 18, 11, grassDarkMat], [80, 18, 12, 12, grassDarkMat],
      [28, 55, 16, 5, grassDarkMat], [46, 46, 9, 4, grassDarkMat]
    ] as [number, number, number, number, THREE.Material][]) {
      const geo = new THREE.CircleGeometry(1, 28)
      geo.rotateX(-Math.PI / 2)
      const patch = new THREE.Mesh(geo, mat)
      patch.position.set(x, surf + 0.07, z)
      patch.scale.set(rx, 1, rz)
      g.add(patch)
    }

    const strip = (x: number, z: number, w: number, d: number, rot: number, mat: THREE.Material, y: number): THREE.Mesh => {
      const geo = new THREE.PlaneGeometry(w, d)
      geo.rotateX(-Math.PI / 2)
      const mesh = new THREE.Mesh(geo, mat)
      mesh.position.set(x, y, z)
      mesh.rotation.y = rot
      g.add(mesh)
      return mesh
    }

    // 停机坪、滑行道与道路（机场整体收缩，让岛屿显得更宽阔）
    // 各层地面保持足够高差，避免相机拉远后深度冲突闪烁（跑道交叉处也错开高度）
    strip(-35, -2, 36, 38, 0, apronMat, surf + 0.1)
    strip(30, 2, 30, 26, 0, apronMat, surf + 0.1)
    strip(21, 37, 26, 16, 0, apronMat, surf + 0.09)
    strip(-42, 35, 16, 14, 0, apronMat, surf + 0.09)
    strip(-9, 0, 2.4, 92, 0, taxiMat, surf + 0.14)
    strip(10, 0, 2.0, 78, 0, taxiMat, surf + 0.14)
    strip(-18, -16, 18, 2.0, 0, taxiMat, surf + 0.145)
    strip(-27, 12, 18, 2.0, 0, taxiMat, surf + 0.145)
    strip(27, 22, 2.0, 15, 0, taxiMat, surf + 0.145)
    strip(-30, 27, 1.7, 22, 0.25, roadMat, surf + 0.12)
    strip(28, 26, 2.0, 15, 0.1, roadMat, surf + 0.12)
    strip(-52, 9, 9, 1.6, 0.1, roadMat, surf + 0.12)
    strip(54, 35, 1.8, 38, 0.59, roadMat, surf + 0.12)

    // 三条交叉跑道（主跑道沿南北 + 两条斜向跑道，形成东岛三角跑道布局；长度与宽度略收小）
    strip(0, 0, 5.2, 96, 0, runwayMat, surf + 0.18)
    strip(4, 4, 4.0, 80, Math.PI / 3, runwayMat, surf + 0.16)
    strip(-6, 2, 3.4, 72, -Math.PI / 3, runwayMat, surf + 0.2)

    const roofShape = (w: number, roofH: number): THREE.Shape => {
      const s = new THREE.Shape()
      s.moveTo(-w / 2, 0)
      s.lineTo(w / 2, 0)
      s.lineTo(0, roofH)
      s.closePath()
      return s
    }
    const addBuilding = (
      x: number, z: number, w: number, d: number, h: number, roofH: number, rot: number,
      wall: THREE.Material, roof: THREE.Material, door = true
    ): void => {
      const grp = new THREE.Group()
      grp.position.set(x, surf + 0.02, z)
      grp.rotation.y = rot
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wall)
      body.position.y = h / 2
      grp.add(body)
      const roofGeo = new THREE.ExtrudeGeometry(roofShape(w + 0.5, roofH), { depth: d + 0.6, bevelEnabled: false })
      roofGeo.translate(0, 0, -(d + 0.6) / 2)
      const roofMesh = new THREE.Mesh(roofGeo, roof)
      roofMesh.position.y = h
      grp.add(roofMesh)
      if (door) {
        const doorMesh = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(d * 0.62, w * 0.72), h * 0.68), darkMat)
        doorMesh.position.set(w / 2 + 0.025, h * 0.4, 0)
        doorMesh.rotation.y = Math.PI / 2
        grp.add(doorMesh)
      }
      g.add(grp)
    }

    // 西侧主机库群、东侧机库与营房
    addBuilding(-57, -18, 7.2, 14, 2.1, 1.1, 0, wallMat, roofMat)
    addBuilding(-56, 3, 6.4, 11, 1.9, 1.0, 0, wallMat, roofMat)
    addBuilding(-54, 21, 6.0, 9, 1.7, 0.9, 0, wallMat, roofMat)
    addBuilding(50, 20, 5.6, 9, 1.6, 0.85, Math.PI, wallMat, roofMat)
    for (const [x, z, w, d, rot] of [
      [59, -8, 3.0, 4.4, Math.PI], [59, -1, 3.0, 4.4, Math.PI], [59, 6, 3.0, 4.0, Math.PI], [58, 12, 2.8, 3.8, Math.PI],
      [65, -4, 2.8, 4.0, Math.PI], [65, 3, 2.8, 4.0, Math.PI],
      [-26, 31, 2.6, 3.8, 0.35], [-20, 34, 2.6, 3.8, 0.35], [-14, 37, 2.4, 3.6, 0.35],
      [-24, 38, 2.4, 3.6, 0.35], [-18, 41, 2.4, 3.4, 0.35], [-12, 43, 2.2, 3.2, 0.35]
    ] as [number, number, number, number, number][]) {
      addBuilding(x, z, w, d, 0.95, 0.5, rot, tinMat, roofMat, false)
    }

    // 塔台与无线电桅杆
    const tower = new THREE.Group()
    tower.position.set(-18, surf + 0.05, -16)
    const towerBase = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.9, 2.6), wallMat)
    towerBase.position.y = 0.95
    tower.add(towerBase)
    const towerCab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.3, 2.4), wallMat)
    towerCab.position.y = 2.55
    tower.add(towerCab)
    const towerGlass = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.56, 2.48), darkMat)
    towerGlass.position.y = 2.72
    tower.add(towerGlass)
    const towerRoof = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.3, 2.9), roofMat)
    towerRoof.position.y = 3.35
    tower.add(towerRoof)
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 4.2, 6), darkMat)
    mast.position.y = 5.4
    tower.add(mast)
    const crossbar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.08), darkMat)
    crossbar.position.y = 6.7
    tower.add(crossbar)
    g.add(tower)

    // 油库群、防火堤与泵房
    const tankSpecs: [number, number, number, number][] = [
      [-44, 31, 1.9, 1.5], [-39, 31, 1.9, 1.5], [-44, 36.5, 1.7, 1.4], [-39, 36.5, 1.7, 1.4], [-41.5, 41, 1.5, 1.25]
    ]
    for (const [x, z, r, h] of tankSpecs) {
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 18), tankMat)
      tank.position.set(x, surf + 0.1 + h / 2, z)
      g.add(tank)
      const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.98, 0.12, 5, 18), darkMat)
      rim.rotation.x = Math.PI / 2
      rim.position.set(x, surf + 0.1 + h * 0.72, z)
      g.add(rim)
    }
    for (const [x, z, w, d] of [[-41.5, 28.2, 16, 0.6], [-41.5, 45.2, 16, 0.6], [-48.8, 36.7, 0.6, 17.6], [-34.2, 36.7, 0.6, 17.6]] as [number, number, number, number][]) {
      const berm = new THREE.Mesh(new THREE.BoxGeometry(w, 0.45, d), revetMat)
      berm.position.set(x, surf + 0.22, z)
      g.add(berm)
    }
    addBuilding(-33, 43, 2.4, 2.8, 1.1, 0.45, 0, wallMat, tinMat, true)

    // 岸防高炮与飞机掩体
    const addAa = (x: number, z: number): void => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.27, 6, 20), revetMat)
      ring.rotation.x = -Math.PI / 2
      ring.position.set(x, surf + 0.24, z)
      g.add(ring)
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.7, 0.45, 10), darkMat)
      base.position.set(x, surf + 0.25, z)
      g.add(base)
      const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 2.0, 8), darkMat)
      gun.position.set(x, surf + 0.9, z)
      gun.rotation.x = 1.05
      g.add(gun)
    }
    for (const [x, z] of [[-16, -28], [36, -34], [44, 42], [-30, 24], [16, 18]] as [number, number][]) addAa(x, z)
    for (const [x, z, rot] of [[-31, -8, 0.4], [-26, -3, 2.4], [-32, 3, 1.2], [-22, 6, 0.2], [-34, 11, 2.8], [-27, 10, 0.75]] as [number, number, number][]) {
      const wall = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.3, 5, 18, Math.PI * 1.15), revetMat)
      wall.rotation.x = -Math.PI / 2
      wall.rotation.z = rot
      wall.position.set(x, surf + 0.2, z)
      g.add(wall)
    }

    // 成片热带树林：树干 + 分枝 + 多叶团不规则树冠，全部用 InstancedMesh 保持性能
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88, metalness: 0 })
    const treeTrunkMat = new THREE.MeshStandardMaterial({ color: 0x5b4735, roughness: 0.95 })
    this.airfieldMats.push(canopyMat, treeTrunkMat)
    let treeSeed = 19420604
    const treeRnd = (): number => {
      treeSeed = (treeSeed * 1664525 + 1013904223) >>> 0
      return treeSeed / 4294967296
    }
    const groveDefs: [number, number, number, number, number][] = [
      [-76, -32, 13, 9, 32], [-76, 20, 12, 10, 30], [-54, 45, 9, 5, 18],
      [6, -57, 24, 4.4, 26], [66, -34, 17, 10, 30], [80, 18, 11, 11, 30],
      [28, 55, 15, 4.4, 16], [48, 49, 8, 3.5, 10]
    ]
    const forest: {
      x: number; z: number; s: number; h: number; rot: number; leanX: number; leanZ: number; color: THREE.Color
    }[] = []
    for (const [gx, gz, rx, rz, count] of groveDefs) {
      let placed = 0
      let tries = 0
      while (placed < count && tries < count * 12) {
        tries += 1
        const a = treeRnd() * Math.PI * 2
        const r = Math.sqrt(treeRnd())
        const x = gx + Math.cos(a) * rx * r
        const z = gz + Math.sin(a) * rz * r
        if ((x / 100) ** 2 + (z / 60.5) ** 2 > 1) continue
        const s = 0.85 + treeRnd() * 0.6
        const h = 1.35 + s * 0.95
        forest.push({
          x, z, s, h,
          rot: treeRnd() * Math.PI * 2,
          leanX: (treeRnd() - 0.5) * 0.14,
          leanZ: (treeRnd() - 0.5) * 0.14,
          color: new THREE.Color().setHSL(0.25 + treeRnd() * 0.08, 0.32 + treeRnd() * 0.14, 0.15 + treeRnd() * 0.11)
        })
        placed += 1
      }
    }
    const dummy = new THREE.Object3D()
    const treeBase = surf + 0.055
    const forestTrunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.22, 1, 8), treeTrunkMat, forest.length)
    // 不规则树冠叶团：球面顶点做轻微径向扰动，避免规则圆球感
    const canopyGeo = new THREE.SphereGeometry(1, 9, 7)
    {
      const pos = canopyGeo.attributes.position
      for (let i = 0; i < pos.count; i += 1) {
        const x = pos.getX(i)
        const y = pos.getY(i)
        const z = pos.getZ(i)
        const r = 1 + 0.12 * Math.sin(x * 3.1 + y * 2.3 + z * 1.7) + 0.07 * Math.cos(y * 4.1 - z * 2.9)
        pos.setXYZ(i, x * r, y * r, z * r)
      }
      canopyGeo.computeVertexNormals()
    }
    const lobes: {
      x: number; y: number; z: number; sx: number; sy: number; sz: number; rot: number; color: THREE.Color
    }[] = []
    const branches: { sx: number; sy: number; sz: number; ex: number; ey: number; ez: number; thick: number }[] = []
    forest.forEach((t, i) => {
      dummy.position.set(t.x, treeBase + t.h / 2, t.z)
      dummy.rotation.set(t.leanX, t.rot, t.leanZ)
      dummy.scale.set(t.s, t.h, t.s)
      dummy.updateMatrix()
      forestTrunks.setMatrixAt(i, dummy.matrix)
      const crownR = t.s * (1.05 + treeRnd() * 0.25)
      const crownY = treeBase + t.h + crownR * 0.5
      lobes.push({
        x: t.x, y: crownY, z: t.z,
        sx: crownR * 1.05, sy: crownR * 0.8, sz: crownR * 1.0,
        rot: t.rot, color: t.color
      })
      for (let k = 0; k < 5; k += 1) {
        const a = (k / 5) * Math.PI * 2 + treeRnd() * 0.9
        const rr = crownR * (0.5 + treeRnd() * 0.25)
        const sr = crownR * (0.5 + treeRnd() * 0.22)
        const ox = Math.cos(a) * rr
        const oz = Math.sin(a) * rr
        const oy = (treeRnd() - 0.45) * crownR * 0.8
        lobes.push({
          x: t.x + ox, y: crownY + oy, z: t.z + oz,
          sx: sr, sy: sr * 0.8, sz: sr * 0.92,
          rot: treeRnd() * Math.PI * 2,
          color: t.color.clone().offsetHSL((treeRnd() - 0.5) * 0.035, (treeRnd() - 0.5) * 0.08, (treeRnd() - 0.5) * 0.09 + (oy < 0 ? -0.03 : 0.03))
        })
        if (k < 3) {
          branches.push({
            sx: t.x, sy: treeBase + t.h * (0.62 + k * 0.08), sz: t.z,
            ex: t.x + ox * 0.85, ey: crownY + oy * 0.9, ez: t.z + oz * 0.85,
            thick: t.s * (0.32 + k * 0.04)
          })
        }
      }
    })
    const canopy = new THREE.InstancedMesh(canopyGeo, canopyMat, lobes.length)
    lobes.forEach((l, i) => {
      dummy.position.set(l.x, l.y, l.z)
      dummy.rotation.set(0, l.rot, 0)
      dummy.scale.set(l.sx, l.sy, l.sz)
      dummy.updateMatrix()
      canopy.setMatrixAt(i, dummy.matrix)
      canopy.setColorAt(i, l.color)
    })
    const branchMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.1, 1, 6), treeTrunkMat, branches.length)
    const upVec = new THREE.Vector3(0, 1, 0)
    const dirVec = new THREE.Vector3()
    branches.forEach((br, i) => {
      dirVec.set(br.ex - br.sx, br.ey - br.sy, br.ez - br.sz)
      const len = dirVec.length()
      dummy.position.set((br.sx + br.ex) / 2, (br.sy + br.ey) / 2, (br.sz + br.ez) / 2)
      dummy.quaternion.setFromUnitVectors(upVec, dirVec.normalize())
      dummy.scale.set(br.thick, len, br.thick)
      dummy.updateMatrix()
      branchMesh.setMatrixAt(i, dummy.matrix)
    })
    for (const mesh of [forestTrunks, canopy, branchMesh]) {
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
      mesh.frustumCulled = false
      g.add(mesh)
    }

    // 海岸棕榈与林缘灌木
    const leafGeo = new THREE.SphereGeometry(1, 6, 4)
    const addPalm = (x: number, z: number, scale = 1): void => {
      const h = 2.5 * scale
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09 * scale, 0.16 * scale, h, 6), trunkMat)
      trunk.position.set(x, surf + h / 2, z)
      trunk.rotation.z = (Math.random() - 0.5) * 0.12
      g.add(trunk)
      for (let k = 0; k < 6; k += 1) {
        const a = (k / 6) * Math.PI * 2 + (x + z) * 0.07
        const leaf = new THREE.Mesh(leafGeo, leafMat)
        leaf.scale.set(1.0 * scale, 0.1 * scale, 0.26 * scale)
        leaf.position.set(x + Math.cos(a) * 0.62 * scale, surf + h + 0.03, z + Math.sin(a) * 0.62 * scale)
        leaf.rotation.y = -a
        leaf.rotation.z = 0.3
        g.add(leaf)
      }
    }
    for (const [x, z, s] of [
      [-82, -30, 0.9], [-88, 8, 0.85], [-74, 34, 0.9], [-62, 50, 0.8], [-34, 58, 0.9], [-8, 60, 0.8],
      [20, 60, 0.9], [48, 48, 0.85], [74, 44, 0.9], [88, 18, 0.8], [90, -8, 0.85], [74, -34, 0.9],
      [52, -48, 0.8], [28, -52, 0.85], [-18, -58, 0.9], [-46, -50, 0.85],
      [40, 29, 0.9], [56, 43, 0.85], [60, 54, 0.8]
    ] as [number, number, number][]) addPalm(x, z, s)
    const bushGeo = new THREE.IcosahedronGeometry(1, 0)
    for (const [x, z, s] of [
      [-84, -18, 0.85], [-86, 20, 0.8], [-66, 38, 0.7], [-40, 52, 0.8], [-14, 54, 0.75], [10, 56, 0.8],
      [40, 50, 0.7], [62, 48, 0.8], [74, 34, 0.75], [86, 4, 0.8], [78, -22, 0.75], [58, -42, 0.8],
      [40, -48, 0.7], [16, -54, 0.8], [-14, -56, 0.75], [-44, -44, 0.8], [-64, -42, 0.75], [-88, -4, 0.7],
      [-66, -14, 0.7], [56, 22, 0.65]
    ] as [number, number, number][]) {
      const bush = new THREE.Mesh(bushGeo, bushMat)
      bush.position.set(x, surf + 0.35 * s, z)
      bush.scale.set(1.1 * s, 0.45 * s, 0.95 * s)
      g.add(bush)
    }

    // 水上飞机坡道（东南岸，随扩大后的岛形外移）
    strip(66, 58, 5.2, 18, 0, apronMat, surf - 0.02)
    strip(66, 68, 3.4, 8, 0, taxiMat, surf - 0.12)

    g.userData.targetId = 'midway'
    g.updateMatrixWorld(true)
    this.airfield = g
    this.scene.add(g)
  }

  /** 暂停自由观察限制：镜头不得钻入海面/岛屿地面以下 */
  getPauseLookLimits(): PauseLookLimits {
    return { spheres: [], minDistance: 0.02, maxDistance: 2000, minY: 1.4 }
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
    this.cameraCut = true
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
      ship.root.userData.baseX = home[0]
      ship.root.userData.baseZ = home[2]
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
      extra.root.userData.baseX = 0
      extra.root.userData.baseZ = 0
      extra.root.rotation.set(0, 0, 0)
      extra.body.rotation.set(0, 0, 0)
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
    const t = this.elapsed
    const drift = this.act === 'prologue' && this.prologueMode !== 'midway' ? this.spent * PROLOGUE_DRIFT_SPEED : 0
    let phaseIndex = 0
    for (const ship of this.ships.values()) {
      if (Math.abs(ship.rollTarget - ship.roll) > 0.0005) {
        ship.roll += (ship.rollTarget - ship.roll) * Math.min(1, dt * 1.1)
      }
      if (Math.abs(ship.sinkTarget - ship.sink) > 0.0005) {
        ship.sink += (ship.sinkTarget - ship.sink) * Math.min(1, dt * 0.4)
      }
      const phase = phaseIndex * 1.7 + 0.4
      phaseIndex += 1
      const heave = Math.sin(t * 0.85 + phase) * 0.12 + Math.sin(t * 0.47 + phase * 1.6) * 0.05
      const pitch = Math.sin(t * 0.62 + phase * 0.8) * 0.011
      const rollWave = Math.sin(t * 0.52 + phase * 1.3) * 0.016
      ship.body.rotation.set(pitch, 0, ship.roll + rollWave)
      ship.body.position.y = -ship.sink
      if (ship.root.visible) {
        const baseX = ship.root.userData.baseX ?? ship.root.position.x
        const baseZ = ship.root.userData.baseZ ?? ship.root.position.z
        ship.root.position.x = baseX + drift + Math.sin(t * 0.21 + phase) * 0.5
        ship.root.position.z = baseZ + Math.cos(t * 0.17 + phase) * 0.24
        ship.root.position.y = heave * Math.max(0, 1 - ship.sink * 0.6)
      }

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
    for (const extra of this.fleet.values()) {
      if (!extra.root.visible) continue
      const phase = phaseIndex * 1.3 + 0.9
      phaseIndex += 1
      const heave = Math.sin(t * 0.8 + phase) * 0.11 + Math.sin(t * 0.43 + phase * 1.5) * 0.045
      const pitch = Math.sin(t * 0.58 + phase * 0.9) * 0.012
      const rollWave = Math.sin(t * 0.49 + phase * 1.2) * 0.017
      const baseX = extra.root.userData.baseX ?? 0
      const baseZ = extra.root.userData.baseZ ?? 0
      extra.root.position.x = baseX + drift + Math.sin(t * 0.2 + phase) * 0.45
      extra.root.position.z = baseZ + Math.cos(t * 0.16 + phase) * 0.22
      extra.root.position.y = heave
      extra.body.rotation.set(pitch, 0, rollWave)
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
    else if (id === 'firstWave') this.setupFirstWave()
    else if (id === 'torpedo') this.setupTorpedo()
    else if (id === 'dive') this.setupDive()
    else this.setupEndgame()
  }

  private updateAct(id: MidwayActId, dt: number, p: number): void {
    if (id === 'prologue') this.updatePrologue(dt, p)
    else if (id === 'prelude') this.updatePrelude(dt, p)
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
    ship.root.userData.baseX = x
    ship.root.userData.baseZ = z
    ship.root.rotation.set(0, PROLOGUE_SHIP_YAW + yaw, 0)
    ship.root.updateMatrixWorld(true)
  }

  private placeFleet(id: string, x: number, z: number, yaw = 0): void {
    const ship = this.fleet.get(id)
    if (!ship) return
    ship.root.visible = true
    ship.root.position.set(x, 0, z)
    ship.root.userData.baseX = x
    ship.root.userData.baseZ = z
    ship.root.rotation.set(0, PROLOGUE_SHIP_YAW + yaw, 0)
  }

  /**
   * 序幕四种编队模式（1 单位 = 10 米，间距按真实编队关系示意压缩，舰艇横向展开便于看清舰型）：
   * - ijnMain：山本主力部队——大和、长门、陆奥、凤翔与警戒驱逐舰
   * - ijnKido：南云机动部队——四艘航母成箱形队形，相距约 600–700 米；护卫舰艇在外圈约 1 公里展开
   * - midway：中途岛美军——单独展示东岛机场与岸基航空兵（舰船全部隐藏）
   * - usFleet：美军两支特混舰队各自成队——TF16（企业/大黄蜂，双航母约 1.0 公里）与 TF17（约克城），两舰队中心相隔约 1.7 公里，舰艇间距较早期拉开约 1.5 倍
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
      this.placeFleet('nagato', 50, 19, 0.03)
      this.placeFleet('mutsu', -48, 22, 0.02)
      this.placeFleet('hosho', -67, -22, 0.03)
      this.placeFleet('sendai', 94, -31, 0.02)
      this.placeFleet('mainDd1', -122, 53, 0.02)
      this.placeFleet('mainDd2', -46, 74, 0.03)
      this.placeFleet('mainDd3', 38, 79, 0.02)
      this.placeFleet('mainDd4', 115, 41, 0.03)
    } else if (mode === 'ijnKido') {
      // 第一航空舰队：赤城、加贺（第一航空战队）、苍龙、飞龙（第二航空战队）箱形队列
      // 1 单位 = 10 米：航母相距约 600–700 米（约 2.5 个舰长），护航舰在外圈约 1 公里警戒
      this.placeCarrier('akagi', -48, -42, 0.02)
      this.placeCarrier('kaga', 48, -40, 0.03)
      this.placeCarrier('soryu', -48, 46, 0.02)
      this.placeCarrier('hiryu', 48, 48, 0.03)
      // 第三战队第二小队（榛名、雾岛）与第八战队（利根、筑摩）
      this.placeFleet('haruna', -108, -86, 0.03)
      this.placeFleet('kirishima', 110, -84, 0.03)
      this.placeFleet('tone1', -140, 8, 0.03)
      this.placeFleet('tone2', 142, 4, 0.03)
      // 第十驱逐舰战队旗舰长良 + 11 艘驱逐舰，环列外圈警戒（间距较旧版再拉开约 1.35 倍）
      this.placeFleet('isuzu', -6, -124, 0.02)
      this.placeFleet('kagero1', -30, -150, 0.02)
      this.placeFleet('kagero2', 30, -152, 0.03)
      this.placeFleet('kagero3', -136, -72, 0.02)
      this.placeFleet('kagero4', 139, -68, 0.03)
      this.placeFleet('kagero5', -158, 30, 0.02)
      this.placeFleet('kagero6', 160, 36, 0.02)
      this.placeFleet('kagero7', -138, 106, 0.03)
      this.placeFleet('kagero8', 142, 114, 0.03)
      this.placeFleet('kagero9', -78, 144, 0.02)
      this.placeFleet('kagero10', 82, 150, 0.02)
      this.placeFleet('kagero11', 0, 168, 0.02)
    } else if (mode === 'usFleet') {
      // 第16特混舰队（中心约 -82, 30）：企业号、大黄蜂号相距约 1.0 公里，4 巡洋舰与 4 驱逐舰在外围拉开宽广屏护圈
      this.placeCarrier('enterprise', -121, -9, 0.02)
      this.placeFleet('hornet', -42, 57, 0.02)
      this.placeFleet('neworleans1', -165, 1, 0.03)
      this.placeFleet('neworleans2', -147, 142, 0.03)
      this.placeFleet('pensacola', -75, -71, 0.03)
      this.placeFleet('atlanta', 1, 30, 0.02)
      this.placeFleet('porter1', -160, 84, 0.02)
      this.placeFleet('porter2', -46, -96, 0.02)
      this.placeFleet('porter3', 2, 120, 0.02)
      this.placeFleet('porter4', -100, 167, 0.02)
      // 第17特混舰队（中心约 90, 40，与第16特混舰队相隔约 1.7 公里）：约克城号 + 波特兰、阿斯托利亚 + 2 驱逐舰，间距同步拉开
      this.placeCarrier('yorktown', 90, 40, 0.02)
      this.placeFleet('portland', 18, -36, 0.03)
      this.placeFleet('neworleans3', 155, -36, 0.03)
      this.placeFleet('porter5', 36, 116, 0.02)
      this.placeFleet('porter6', 148, 123, 0.02)
    }
  }

  private prologueMode: PrologueMode | null = null
  /** 上一帧序幕进度：用于在段三各机坪镜头切换时硬切 */
  private prologueLastP = 0

  /** 南云机动部队上空护航零战：4 组三机编队，分别在不同方位/高度盘旋 */
  private setupKidoCap(): {
    obj: THREE.Group; cx: number; cz: number; r: number; y: number; speed: number; phase: number; slot: number
  }[] {
    const groups = [
      { cx: 36, cz: 48, r: 28, y: 24, speed: 0.16, phase: 0.3 }, // 东南侧（贴近镜头一侧）
      { cx: -38, cz: 46, r: 28, y: 30, speed: -0.15, phase: 1.9 }, // 西南侧
      { cx: 34, cz: -16, r: 30, y: 20, speed: 0.14, phase: 3.4 }, // 东北侧（加贺/飞龙外侧）
      { cx: -36, cz: -20, r: 30, y: 36, speed: -0.13, phase: 4.8 } // 西北侧（赤城/苍龙外侧，高空）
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
    this.prologueLastP = 0
    this.applyFleetLayout('ijnMain')
    this.actData = {
      zeros: this.spawnGuards(),
      midwayAir: this.setupMidwayAir(),
      kidoCap: this.setupKidoCap()
    }
  }

  /** 序幕中途岛分镜的岸基机群：全部停放在东岛机场停机坪与滑行区，不安排起飞、滑跑或空中通场 */
  private setupMidwayAir(): { obj: THREE.Group; x: number; y: number; z: number; yaw: number }[] {
    // 停机坪层相对地表抬高 0.09–0.10，飞机落在停机坪表面
    const groundWorld = 0.55 + Number(this.airfield?.userData.surfaceY ?? 0.5) + 0.1
    const parked = (key: PlaneKey, x: number, z: number, yaw: number, lift = 0) => {
      // takePlane 会把实例标记为可见，连续取同型号时才能拿到不同实例
      const obj = this.takePlane(key)
      // 以模型包围盒最低点落地，不同机型机轮都能贴合停机坪/跑道面
      obj.position.set(0, 0, 0)
      obj.rotation.set(0, 0, 0)
      obj.updateMatrixWorld(true)
      const box = new THREE.Box3().setFromObject(obj)
      return { obj, x, y: groundWorld + lift - box.min.y, z, yaw }
    }
    const list = [
      // 西侧主停机坪：B-17E ×3 与 B-26 ×3 集中展示
      parked('b17e', -31, -8, 0.32),
      parked('b17e', -26, -3, 0.08),
      parked('b17e', -32, 3, 0.5),
      parked('b26', -22, 6, -0.18),
      parked('b26', -27, 10, 0.16),
      parked('b26', -34, 11, 0.48),
      // 东侧停机坪：复仇者、野猫与无畏
      parked('avenger', 35, 0, -0.12),
      parked('avenger', 39, 3.5, 0.18),
      parked('wildcat', 21, -4, 0.2 + Math.PI),
      parked('wildcat', 25, -1, -0.15 + Math.PI),
      parked('sbd', 22, 5, 0.05),
      parked('sbd', 25, 8, 0.22),
      parked('sbd', 29, 5.5, -0.18),
      parked('sbd', 32, 8.5, 0.32),
      // 东南停机坪：战斗机与无畏
      parked('wildcat', 15, 31, 0.22 + Math.PI),
      parked('wildcat', 19, 35, -0.08 + Math.PI),
      parked('buffalo', 14, 38, -0.25),
      parked('buffalo', 20, 40, 0.15),
      parked('sbd', 24, 33, 0.1),
      parked('sbd', 28, 37, 0.28),
      parked('sbd', 32, 41, 0.08),
      // 水上飞机坡道旁的 PBY 卡特琳娜
      parked('pby', 66, 57, 0.3, -0.46)
    ]
    for (const item of list) item.obj.visible = false
    return list
  }

  private driveMidwayAir(list: ReturnType<MidwayScene['setupMidwayAir']>, visible: boolean): void {
    for (const item of list) {
      item.obj.visible = visible
      if (!visible) continue
      item.obj.position.set(item.x, item.y, item.z)
      item.obj.rotation.set(0, item.yaw, 0)
    }
  }

  private rangeCam(p: number, a: number, b: number, keys: CamKey[]): { pos: THREE.Vector3; look: THREE.Vector3 } {
    const u = clamp01((p - a) / Math.max(0.0001, b - a))
    return this.applyCameraKeys(u, keys)
  }

  private updatePrologue(_dt: number, p: number): void {
    // 198 秒序幕：五段不等长（54/46/32/36/30 秒）——
    // 0–54s 山本主力出动 → 大和舰首掠过的近距离特写（主炮/副炮/舰桥）
    // 54–100s 南云机动部队 → 赤城特写 → 拉高绕出展示四航母与护航圈（密电破译与兵力对比仅以字幕交代，不与美军同框）
    // 100–132s 中途岛东岛机场与岸基机群（无卡片）
    // 132–168s 美军第16/第17特混舰队设伏（无卡片）
    // 168–198s 双方指挥官：168–184s 美军两支特混舰队全景 → 184s 硬切南云四艘航母，双方相隔数百海里不同框
    const t1 = 54 / 198
    const t2 = 100 / 198
    const t3 = 132 / 198
    const t4 = 168 / 198
    const tCut = 184 / 198
    const mode: PrologueMode =
      p < t1 ? 'ijnMain' : p < t2 ? 'ijnKido' : p < t3 ? 'midway' : p < tCut ? 'usFleet' : 'ijnKido'
    if (mode !== this.prologueMode) {
      this.prologueMode = mode
      this.applyFleetLayout(mode)
      this.cameraCut = true
    }
    // 段三按字幕节点硬切四个机场近景（108/116/124s），避免镜头在机坪之间穿树飞行
    for (const boundary of [108 / 198, 116 / 198, 124 / 198]) {
      if (this.prologueLastP < boundary && p >= boundary) this.cameraCut = true
    }
    this.prologueLastP = p
    if (this.island) this.island.visible = false
    if (this.airfield) this.airfield.visible = mode === 'midway'

    // 序幕去掉空中飞机：山本主力与机动部队的零战直卫/护航编队全部隐藏
    const guards = this.actData.zeros as ReturnType<MidwayScene['spawnGuards']>
    for (const g of guards) g.obj.visible = false
    const kidoCap = this.actData.kidoCap as ReturnType<MidwayScene['setupKidoCap']>
    this.driveKidoCap(kidoCap, false)
    this.driveMidwayAir(this.actData.midwayAir, mode === 'midway')

    let cam: { pos: THREE.Vector3; look: THREE.Vector3 }
    if (p < t1) {
      // 山本主力：高位全景推进 → 压低靠近大和 → 从舰首沿左舷缓慢掠过（主炮、副炮、舰桥）→ 舰尾收束
      cam = this.rangeCam(p, 0, t1, [
        { t: 0, pos: [84, 38, 150], look: [0, 4, 8] },
        { t: 0.16, pos: [58, 24, 112], look: [0, 4, 4] },
        { t: 0.3, pos: [36, 14, 74], look: [0, 4.5, -3] },
        { t: 0.44, pos: [23, 8.5, 42], look: [2, 5, -6] },
        { t: 0.54, pos: [21, 4.4, 16], look: [9, 3.6, -6] },
        { t: 0.63, pos: [17.5, 2.7, 0.8], look: [10, 2.8, -6] },
        { t: 0.72, pos: [10, 3.4, 1.0], look: [2, 3.6, -6] },
        { t: 0.82, pos: [0, 4.2, 1.2], look: [-2, 4.4, -6] },
        { t: 0.91, pos: [-9, 5.0, 1.2], look: [-6, 4.8, -6] },
        { t: 1, pos: [-18, 6.2, 1.6], look: [-10, 4.4, -6] }
      ])
    } else if (p < t2) {
      // 南云机动部队：高位箱形队 → 贴近赤城左舷特写 → 拉高绕出展示四航母与护航圈
      cam = this.rangeCam(p, t1, t2, [
        { t: 0, pos: [110, 52, 250], look: [0, 5, 4] },
        { t: 0.16, pos: [62, 40, 205], look: [0, 5, 0] },
        { t: 0.26, pos: [-8, 20, 14], look: [-36, 4, -30] },
        { t: 0.32, pos: [-22, 6, -28], look: [-40, 3.8, -42] },
        { t: 0.37, pos: [-28, 3.0, -51.5], look: [-40, 3.4, -42] },
        { t: 0.44, pos: [-42, 5.8, -53.5], look: [-50, 3.2, -42] },
        { t: 0.51, pos: [-56, 7.0, -54.0], look: [-60, 3.4, -42] },
        { t: 0.57, pos: [-69, 8.0, -54.5], look: [-64, 3.8, -42] },
        { t: 0.66, pos: [-30, 42, 130], look: [0, 4, 0] },
        { t: 0.8, pos: [20, 56, 190], look: [0, 4, 0] },
        { t: 1, pos: [80, 66, 250], look: [0, 3, 4] }
      ])
    } else if (p < t3) {
      // 中途岛东岛机场：四个贴近机坪/跑道的近景镜头（泥土跑道、东南机坪战斗机、东机坪舰载机/PBY、西机坪轰炸机），不展示全岛俯瞰
      cam = this.rangeCam(p, t2, t3, [
        { t: 0, pos: [1.5, 2.8, -24], look: [2.5, 1.0, 2] },
        { t: 0.12, pos: [2, 2.4, -12], look: [5, 1.0, 8] },
        { t: 0.25, pos: [4, 2.2, -2], look: [10, 1.0, 14] },
        { t: 0.25, pos: [17, 2.0, 26], look: [20, 1.1, 35] },
        { t: 0.37, pos: [19, 1.6, 29], look: [21, 1.0, 36] },
        { t: 0.5, pos: [23, 1.5, 30], look: [25, 0.9, 37] },
        { t: 0.5, pos: [17, 1.8, 1], look: [27, 1.0, 4] },
        { t: 0.62, pos: [20, 1.5, 3], look: [30, 0.9, 5] },
        { t: 0.68, pos: [40, 6.5, 30], look: [56, 1.2, 46] },
        { t: 0.75, pos: [55, 3.2, 46], look: [66, 1.2, 57] },
        { t: 0.75, pos: [-8, 2.6, -2], look: [-25, 1.5, 4] },
        { t: 0.87, pos: [-15, 2.0, 1], look: [-28, 1.3, 5] },
        { t: 1, pos: [-26, 5.2, 12], look: [-32, 1.4, 8] }
      ])
    } else if (p < t4) {
      // 美军设伏：企业号近景 → 第16特混舰队 → 两支舰队全景 → 推向约克城
      cam = this.rangeCam(p, t3, t4, [
        { t: 0, pos: [-100, 3.2, -3.0], look: [-112, 3.2, -9] },
        { t: 0.11, pos: [-106, 3.0, -2.8], look: [-116, 3.9, -9] },
        { t: 0.22, pos: [-112, 3.3, -2.6], look: [-122, 4.1, -9] },
        { t: 0.3, pos: [-124, 4.2, -2.2], look: [-130, 3.8, -9] },
        { t: 0.36, pos: [-136, 5.5, -1.8], look: [-132, 4.0, -9] },
        { t: 0.43, pos: [-104, 16, 26], look: [-118, 4, -9] },
        { t: 0.5, pos: [-66, 36, 142], look: [-82, 5, 34] },
        { t: 0.58, pos: [0, 150, 365], look: [0, 4, 30] },
        { t: 0.78, pos: [136, 44, 158], look: [88, 4, 40] },
        { t: 0.88, pos: [124, 18, 64], look: [97, 4, 42] },
        { t: 1, pos: [108, 5.2, 48.5], look: [96, 4.2, 40] }
      ])
    } else if (p < tCut) {
      // 双方指挥官：承接约克城镜头，拉高俯瞰美军两支特混舰队
      cam = this.rangeCam(p, t4, tCut, [
        { t: 0, pos: [108, 5.2, 48.5], look: [96, 4.2, 40] },
        { t: 0.5, pos: [80, 96, 318], look: [24, 4, 32] },
        { t: 1, pos: [0, 150, 365], look: [0, 4, 30] }
      ])
    } else {
      // 184–198s 硬切南云四艘航母与护航圈（与美军相隔数百海里，不同框）
      cam = this.rangeCam(p, tCut, 1, [
        { t: 0, pos: [64, 58, 222], look: [0, 3, 4] },
        { t: 0.5, pos: [36, 50, 204], look: [0, 4, 2] },
        { t: 1, pos: [4, 52, 212], look: [0, 4, 4] }
      ])
    }
    const wobble = Math.sin(this.spent * 0.35) * 0.3
    const drift = this.prologueMode !== 'midway' ? this.spent * PROLOGUE_DRIFT_SPEED : 0
    this.cameraGoal.copy(cam.pos).add(new THREE.Vector3(drift, wobble, 0))
    this.lookGoal.copy(cam.look).add(new THREE.Vector3(drift, 0, 0))
  }

  // ---------------------------------------------------------------- 第一幕 · 战前设伏与拂晓发现（合并原第一、第二幕）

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

  /**
   * 第一幕（32s）：战前设伏 + 拂晓发现
   * - 0–8s：美军三艘航母会合设伏（暮色）
   * - 8–12s：南云机动部队逼近，仍不知美军航母在附近
   * - 12–32s：6月4日拂晓 PBY 搜索；05:34 发现敌舰；日军侦察机未能发现美军航母
   * 历史要点：此时南云尚未发现美军航母，换装问题发生在第二幕 07:00 之后。
   */
  private setupPrelude(): void {
    const guards = this.spawnGuards()
    const pby = this.takePlane('pby')
    const pbyPath = curveOf([[-16, 1.9, -50], [-4, 2.15, -30], [6, 2.8, -8], [16, 3.5, 14]])
    const interceptor = this.takePlane('zero')
    const interceptCurve = curveOf([[24, 8.2, 2], [10, 5.4, 5], [-3, 3.8, 10], [-16, 5.6, 21]])
    pby.visible = false
    interceptor.visible = false
    this.actData = {
      zeros: guards,
      pby,
      pbyPath,
      interceptor,
      interceptCurve,
      phase: '',
      palette: 'prelude'
    }
  }

  private updatePrelude(_dt: number, p: number): void {
    const data = this.actData
    const usEnd = 0.25 // 8s：美军编队 → 日军机动部队
    const duskEnd = 0.375 // 12s：暮色设伏 → 拂晓搜索
    const phase = p < usEnd ? 'us' : p < duskEnd ? 'dusk' : 'dawn'
    if (phase !== data.phase) {
      data.phase = phase
      this.cameraCut = true
    }
    const palette = phase === 'dawn' ? 'contact' : 'prelude'
    if (palette !== data.palette) {
      data.palette = palette
      this.stage.applyPalette(palette)
    }
    this.driveGuards(data.zeros, this.spent)

    const pby: THREE.Group = data.pby
    const interceptor: THREE.Group = data.interceptor

    if (phase === 'dawn') {
      const u = clamp01((p - duskEnd) / (1 - duskEnd))
      pby.visible = true
      this.flyCurve(pby, data.pbyPath, u, Math.sin(this.spent * 0.5) * 0.05)
      if (u < 0.5) {
        interceptor.visible = false
      } else {
        interceptor.visible = u < 0.97
        const iu = clamp01((u - 0.5) / 0.46)
        this.flyCurve(interceptor, data.interceptCurve, iu, -Math.sin(iu * Math.PI) * 0.3)
      }
      const offset = new THREE.Vector3(-3.4, 1.3, -4.4)
      if (u > 0.28) offset.lerp(new THREE.Vector3(-5.8, 1.35, 1.1), smooth((u - 0.28) / 0.34))
      if (u > 0.64) offset.lerp(new THREE.Vector3(-8.6, 4.4, -1.8), smooth((u - 0.64) / 0.36))
      const cam = pby.position.clone().add(offset)
      cam.y += Math.sin(this.spent * 0.7) * 0.12
      const look = pby.position.clone().add(new THREE.Vector3(0.3, 0.2, 2.2))
      if (u > 0.7) look.lerp(new THREE.Vector3(2, 2.5, -6), smooth((u - 0.7) / 0.3) * 0.78)
      // 收束：镜头从贴近航母飞行甲板拉高拉远，俯瞰日军机动部队与直卫零战
      if (u > 0.78) {
        const k = smooth((u - 0.78) / 0.22)
        cam.lerp(new THREE.Vector3(36, 20, 48), k)
        look.lerp(new THREE.Vector3(0, 2.4, -4), k)
      }
      this.cameraGoal.copy(cam)
      this.lookGoal.copy(look)
      return
    }

    pby.visible = false
    interceptor.visible = false
    if (phase === 'us') {
      // 美军三艘航母会合设伏
      const u = p / usEnd
      const { pos, look } = this.applyCameraKeys(u, [
        { t: 0, pos: [15, 11, -46], look: [6, 2.2, -72] },
        { t: 0.5, pos: [4, 12, -35], look: [2, 2.2, -74] },
        { t: 1, pos: [-8, 10, -42], look: [-4, 2.2, -75] }
      ])
      this.cameraGoal.copy(pos)
      this.lookGoal.copy(look)
    } else {
      // 暮色中日军机动部队逼近
      const u = (p - usEnd) / (duskEnd - usEnd)
      const { pos, look } = this.applyCameraKeys(u, [
        { t: 0, pos: [16, 9.5, 28], look: [0, 2.6, -4] },
        { t: 0.5, pos: [8, 8, 24], look: [1, 2.4, -5] },
        { t: 1, pos: [18, 10, 30], look: [0, 2.4, -3] }
      ])
      this.cameraGoal.copy(pos)
      this.lookGoal.copy(look)
    }
  }

  // ---------------------------------------------------------------- 第二幕 · 空袭中途岛与换装两难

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

    // 第二段（12–24s）换装两难时，机动部队上空盘旋的零战直卫
    const guards = this.spawnGuards()
    for (const g of guards) g.obj.visible = false

    // 第三段（24–32s）中途岛陆航反击：B-26 低空突击 + B-17E 高空水平轰炸
    const strike: {
      obj: THREE.Group; curve: THREE.CatmullRomCurve3; delay: number; phase: number; bank: number
    }[] = []
    for (let i = 0; i < 3; i += 1) {
      const off = i - 1
      strike.push({
        obj: this.takePlane('b26'),
        curve: curveOf([
          [-41 + off * 3.2, 3.0 + i * 0.1, 28 - off * 0.8],
          [-30 + off * 3.0, 2.8, 18 - off * 0.8],
          [-18 + off * 2.6, 2.5, 7 - off * 0.6],
          [-4 + off * 2.4, 2.4, -5 - off * 0.5],
          [11 + off * 2.2, 3.0, -18],
          [27 + off * 2.0, 4.2, -32]
        ]),
        delay: i * 0.025,
        phase: i * 1.7,
        bank: (i % 2 === 0 ? 1 : -1) * 0.12
      })
    }
    for (let i = 0; i < 3; i += 1) {
      const off = i - 1
      strike.push({
        obj: this.takePlane('b17e'),
        curve: curveOf([
          [-48 + off * 3.8, 8.8 + i * 0.25, 30 - off * 0.8],
          [-34 + off * 3.8, 9.2 + i * 0.25, 17 - off * 0.8],
          [-18 + off * 3.4, 9.5 + i * 0.25, 4 - off * 0.6],
          [0 + off * 3.2, 9.7 + i * 0.25, -10 - off * 0.5],
          [20 + off * 3.0, 10.0 + i * 0.25, -26],
          [36 + off * 2.8, 10.6 + i * 0.25, -40]
        ]),
        delay: i * 0.03,
        phase: i * 1.3,
        bank: (i % 2 === 0 ? -1 : 1) * 0.06
      })
    }
    for (const s of strike) s.obj.visible = false

    this.actData = {
      centerCurve, flight, wildcats, guards, strike,
      phase: '',
      bombTimes: [0.56, 0.62, 0.68, 0.73, 0.79, 0.84, 0.9, 0.95],
      flakTimer: 0
    }
  }

  /**
   * 第二幕（32s）：空袭中途岛与换装两难 + 陆航反击
   * - 0–12s（p < 0.375）：第一攻击波起飞并空袭中途岛，VMF-221 迎击、东岛中弹起火
   * - 12–24s（0.375 ≤ p < 0.75）：友永请求再次攻击 → 南云下令换装陆用炸弹 → 07:28 利根4号机报告发现美舰
   * - 24–32s（p ≥ 0.75）：陆航 B-17E 与 B-26 从东岛起飞反击，未命中航母但牵制日军
   */
  private updateFirstWave(dt: number, p: number): void {
    const data = this.actData
    const phase = p < 0.375 ? 'A' : p < 0.75 ? 'B' : 'C'
    if (phase !== data.phase) {
      data.phase = phase
      this.cameraCut = true
      data.flakTimer = 0
    }
    const guards = data.guards as ReturnType<MidwayScene['spawnGuards']>
    for (const g of guards) g.obj.visible = phase !== 'A'
    if (phase !== 'A') this.driveGuards(guards, this.spent)

    const centerCurve: THREE.CatmullRomCurve3 = data.centerCurve
    const pa = phase === 'A' ? p / 0.375 : 1
    const uForm = clamp01((pa - 0.22) / 0.78)
    const center = centerCurve.getPointAt(uForm)
    const tangent3 = centerCurve.getTangentAt(uForm)
    const tangentH = tangent3.clone().setY(0).normalize()
    const right = new THREE.Vector3().crossVectors(tangentH, new THREE.Vector3(0, 1, 0)).normalize()
    const up = new THREE.Vector3(0, 1, 0)

    if (phase === 'A') {
      for (const f of data.flight) {
        const obj: THREE.Group = f.obj
        obj.visible = true
        const slot: [number, number, number] = f.slot
        const formPos = center.clone()
          .addScaledVector(right, slot[0])
          .addScaledVector(tangentH, -slot[1])
          .addScaledVector(up, slot[2])
        if (pa <= f.launchStart) {
          obj.position.copy(f.start)
          obj.lookAt(f.start.clone().add(new THREE.Vector3(0, 0.15, 1)))
          continue
        }
        if (pa < f.launchStart + f.launchDur) {
          const k = smooth((pa - f.launchStart) / f.launchDur)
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
    } else {
      for (const f of data.flight) f.obj.visible = false
    }

    // 中途岛机场与油库中弹起火（按第一段内部进度触发，进入第二段后保持燃烧）
    data.bombTimes.forEach((time: number, index: number) => {
      if (pa >= time && this.once(`islandBomb${index}`)) {
        if (this.once('islandBurn')) {
          this.islandBurning = true
          for (const fire of this.islandFires) fire.visible = true
        }
        const base = this.islandBurnPoints[index % this.islandBurnPoints.length]
        const pos = base.clone().add(new THREE.Vector3((Math.random() - 0.5) * 2.4, Math.random() * 0.5, (Math.random() - 0.5) * 2.4))
        this.fx.explosion(pos, 0.85 + Math.random() * 0.55)
      }
    })

    // 野猫从侧上方切入，第一段舰队上空高射炮火绽放
    if (phase === 'A') {
      for (const w of data.wildcats) {
        const obj: THREE.Group = w.obj
        if (pa < 0.54 || pa > 0.975) {
          obj.visible = false
          continue
        }
        obj.visible = true
        const u = clamp01((pa - 0.54) / 0.42)
        this.flyCurve(obj, w.curve, u, Math.sin(u * Math.PI) * 0.28)
      }
      if (pa > 0.5) {
        data.flakTimer -= dt
        if (data.flakTimer <= 0) {
          data.flakTimer = 0.16
          for (let i = 0; i < 2; i += 1) {
            const pos = center.clone().add(new THREE.Vector3((Math.random() - 0.5) * 10, (Math.random() - 0.3) * 4, (Math.random() - 0.5) * 10))
            this.fx.flak(pos, 0.5 + Math.random() * 0.35)
          }
        }
      }
    } else {
      for (const w of data.wildcats) w.obj.visible = false
    }

    if (phase === 'A') {
      const fixed = this.applyCameraKeys(pa, [
        { t: 0, pos: [9.5, 5.2, 14], look: [2.5, 3.0, -6] },
        { t: 0.16, pos: [11.5, 6.4, 5], look: [2, 4.2, -8] },
        { t: 0.3, pos: [11, 8.6, -6], look: [-4, 5.2, 6] }
      ])
      const camDyn = center.clone()
        .addScaledVector(tangentH, -8.5)
        .addScaledVector(right, 6.2)
        .addScaledVector(up, 2.6)
      const lookDyn = center.clone().addScaledVector(tangent3, 2.4)
      if (pa > 0.74) {
        const k = smooth((pa - 0.74) / 0.26)
        camDyn.lerp(center.clone().addScaledVector(tangentH, -4.2).addScaledVector(right, 5.8).addScaledVector(up, 3.4), k)
        lookDyn.lerp(center.clone().addScaledVector(tangent3, 7).addScaledVector(right, -1.5).addScaledVector(up, -0.4), k)
      }
      const blend = smooth((pa - 0.24) / 0.1)
      this.cameraGoal.copy(fixed.pos).lerp(camDyn, blend)
      this.lookGoal.copy(fixed.look).lerp(lookDyn, blend)
      return
    }

    if (phase === 'B') {
      // 换装两难：镜头贴着赤城、加贺等航母横移，零战在上空盘旋
      const pb = (p - 0.375) / 0.375
      const { pos, look } = this.applyCameraKeys(pb, [
        { t: 0, pos: [24, 12, 34], look: [0, 2.4, -2] },
        { t: 0.35, pos: [10, 8.5, 30], look: [2, 2.3, -5] },
        { t: 0.7, pos: [-14, 9, 30], look: [-2, 2.2, -2] },
        { t: 1, pos: [-10, 12, 38], look: [0, 2.0, -2] }
      ])
      this.cameraGoal.copy(pos)
      this.lookGoal.copy(look)
      return
    }

    // 陆航反击：B-26 与 B-17E 依次掠过舰队，高射炮火与近失弹水柱不断
    const strikeStart = 0.73
    const strikeSpan = 0.2
    for (const s of data.strike) {
      const obj: THREE.Group = s.obj
      const u = (p - strikeStart - s.delay) / strikeSpan
      if (u <= 0 || u >= 1) {
        obj.visible = false
        continue
      }
      obj.visible = true
      this.flyCurve(obj, s.curve, u, Math.sin(u * Math.PI) * s.bank)
    }
    if (p > 0.75) {
      data.flakTimer -= dt
      if (data.flakTimer <= 0) {
        data.flakTimer = 0.14
        for (let i = 0; i < 2; i += 1) {
          const pos = new THREE.Vector3((Math.random() - 0.5) * 16, 2 + Math.random() * 6, -2 + (Math.random() - 0.5) * 14)
          this.fx.flak(pos, 0.55 + Math.random() * 0.35)
        }
        if (Math.random() < 0.5) {
          const splash = new THREE.Vector3((Math.random() - 0.5) * 18, 0.05, -2 + (Math.random() - 0.5) * 14)
          this.fx.spawn('splash', splash, { life: 1.1, size: 1.2, sizeEnd: 2.4, opacity: 0.8, widthRatio: 0.55 })
        }
      }
    }
    const pc = clamp01((p - 0.75) / 0.25)
    const { pos, look } = this.applyCameraKeys(pc, [
      { t: 0, pos: [-60, 7.5, 50], look: [-12, 3.6, 4] },
      { t: 0.3, pos: [-34, 6.5, 34], look: [-2, 3.0, -4] },
      { t: 0.65, pos: [14, 5.5, 24], look: [0, 2.8, -5] },
      { t: 1, pos: [18, 9, 30], look: [0, 2.3, -4] }
    ])
    this.cameraGoal.copy(pos)
    this.lookGoal.copy(look)
  }
  // ---------------------------------------------------------------- 第三幕 · 鱼雷机悲歌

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

  // ---------------------------------------------------------------- 第四幕 · 俯冲五分钟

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

  // ---------------------------------------------------------------- 第五幕 · 飞龙反击与终局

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
    for (const mat of this.airfieldMats) {
      const map = (mat as THREE.MeshStandardMaterial).map
      map?.dispose()
      mat.dispose()
    }
    for (const fire of this.islandFires) {
      fire.geometry.dispose()
      ;(fire.material as THREE.Material).dispose()
    }
  }
}
