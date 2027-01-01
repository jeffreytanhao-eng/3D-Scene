import * as THREE from 'three'

export type PuffKind = 'fire' | 'smoke' | 'flak' | 'splash' | 'spark'

interface Puff {
  sprite: THREE.Sprite
  material: THREE.SpriteMaterial
  active: boolean
  age: number
  life: number
  vel: THREE.Vector3
  buoyancy: number
  s0: number
  s1: number
  baseOpacity: number
  spin: number
  widthRatio: number
}

function softTexture(stops: [number, string][]): THREE.CanvasTexture {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  for (const [at, color] of stops) g.addColorStop(at, color)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function smokeTexture(): THREE.CanvasTexture {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const blobs: [number, number, number, number][] = [
    [0.5, 0.52, 0.34, 0.5], [0.34, 0.58, 0.26, 0.42], [0.66, 0.56, 0.28, 0.42],
    [0.46, 0.38, 0.24, 0.4], [0.62, 0.42, 0.22, 0.34], [0.28, 0.42, 0.18, 0.3]
  ]
  for (const [cx, cy, r, a] of blobs) {
    const g = ctx.createRadialGradient(cx * size, cy * size, 0, cx * size, cy * size, r * size)
    g.addColorStop(0, `rgba(255,255,255,${a})`)
    g.addColorStop(0.6, `rgba(255,255,255,${a * 0.45})`)
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, size, size)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function splashTexture(): THREE.CanvasTexture {
  const w = 128
  const h = 128
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  // 柔和水雾：底部密集、向上逐渐散开的水花团，不使用硬边轮廓
  const blobs: [number, number, number, number][] = [
    [0.5, 0.88, 0.4, 0.85], [0.36, 0.76, 0.3, 0.55], [0.64, 0.74, 0.3, 0.55],
    [0.46, 0.58, 0.26, 0.46], [0.58, 0.5, 0.24, 0.4], [0.5, 0.4, 0.2, 0.32],
    [0.34, 0.4, 0.16, 0.24], [0.68, 0.38, 0.16, 0.24], [0.5, 0.24, 0.13, 0.18],
    [0.42, 0.2, 0.1, 0.12], [0.6, 0.16, 0.1, 0.1]
  ]
  for (const [cx, cy, r, a] of blobs) {
    const g = ctx.createRadialGradient(cx * w, cy * h, 0, cx * w, cy * h, r * w)
    g.addColorStop(0, `rgba(240,248,255,${a})`)
    g.addColorStop(0.55, `rgba(220,236,248,${a * 0.5})`)
    g.addColorStop(1, 'rgba(210,230,246,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function makeWakeTexture(): THREE.CanvasTexture {
  const w = 256
  const h = 1024
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  ctx.clearRect(0, 0, w, h)
  // 画布下沿贴近舰尾，上沿为舰后远端
  const Y = (d: number): number => h * (1 - d)
  let seed = 19420604
  const rnd = (): number => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }
  const foam = (x: number, y: number, rx: number, ry: number, a: number): void => {
    ctx.beginPath()
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
    ctx.fillStyle = `rgba(208,230,248,${a.toFixed(3)})`
    ctx.fill()
  }

  // 舰尾近端翻腾白沫：短促密集，向后迅速散开变淡
  for (let i = 0; i < 90; i += 1) {
    const d = Math.pow(rnd(), 2.8) * 0.16
    const spread = w * (0.035 + d * 0.85)
    const x = w / 2 + (rnd() - 0.5) * 2 * spread
    const r = 1.4 + rnd() * 4.0 * (1 - d * 3.2)
    foam(x, Y(d), r * 1.3, r * (0.65 + rnd() * 0.6), 0.07 + rnd() * 0.22 * (1 - d * 4))
  }

  // 螺旋桨搅拌出的中心尾流带：窄而破碎，较快淡出（不再是通长亮带）
  const center = ctx.createLinearGradient(0, Y(0), 0, Y(0.72))
  center.addColorStop(0, 'rgba(206,228,246,0.26)')
  center.addColorStop(0.28, 'rgba(202,226,246,0.11)')
  center.addColorStop(0.65, 'rgba(200,224,246,0.035)')
  center.addColorStop(1, 'rgba(200,224,246,0)')
  ctx.fillStyle = center
  ctx.beginPath()
  ctx.moveTo(w / 2 - w * 0.045, Y(0))
  ctx.lineTo(w / 2 + w * 0.045, Y(0))
  ctx.lineTo(w / 2 + w * 0.25, Y(0.72))
  ctx.lineTo(w / 2 - w * 0.25, Y(0.72))
  ctx.closePath()
  ctx.fill()
  for (let i = 0; i < 260; i += 1) {
    const d = Math.pow(rnd(), 1.15) * 0.78
    const half = w * (0.03 + d * 0.17)
    const x = w / 2 + (rnd() - 0.5) * 2 * half
    const r = 1.0 + rnd() * 3.0
    foam(x, Y(d), r * 2.6, r * 0.55, (0.05 + rnd() * 0.13) * Math.max(0, 1 - d * 1.15))
  }

  // 横向波纹：尾流内部向两侧扩散的细弱开尔文横波
  for (let k = 0; k < 7; k += 1) {
    const d = 0.07 + k * 0.095
    const half = w * (0.05 + d * 0.4)
    ctx.beginPath()
    ctx.moveTo(w / 2 - half, Y(d))
    ctx.quadraticCurveTo(w / 2, Y(d + 0.03), w / 2 + half, Y(d))
    ctx.strokeStyle = `rgba(204,228,248,${(0.045 * (1 - d * 0.8)).toFixed(3)})`
    ctx.lineWidth = 1.4
    ctx.stroke()
  }

  // 两侧 V 形开尔文尾迹臂：细软渐隐的斜线 + 断续碎沫
  for (const side of [-1, 1] as const) {
    const sx = w / 2 + side * w * 0.045
    const ex = w / 2 + side * w * 0.46
    const curve = (t: number): { x: number; y: number } => ({
      x: sx + (ex - sx) * Math.pow(t, 1.12),
      y: Y(t * 0.96)
    })
    for (const [lw, alpha] of [[14, 0.032], [7, 0.055], [2.6, 0.095]] as const) {
      ctx.beginPath()
      ctx.strokeStyle = `rgba(206,230,248,${alpha})`
      ctx.lineWidth = lw
      ctx.lineCap = 'round'
      for (let i = 0; i <= 40; i += 1) {
        const p = curve(i / 40)
        if (i === 0) ctx.moveTo(p.x, p.y)
        else ctx.lineTo(p.x, p.y)
      }
      ctx.stroke()
    }
    for (let i = 0; i < 70; i += 1) {
      const t = Math.pow(rnd(), 1.25) * 0.94
      const p = curve(t)
      const jitter = (rnd() - 0.5) * (3 + t * 14)
      const r = 0.9 + rnd() * 2.6 * (1 - t * 0.4)
      foam(p.x + jitter, p.y + (rnd() - 0.5) * 5, r * 1.8, r * 0.7, (0.05 + rnd() * 0.15) * (1 - t * 0.72))
    }
  }

  // 整体纵向渐隐：近端实、远端完全消失
  const fade = ctx.createLinearGradient(0, Y(0), 0, Y(1))
  fade.addColorStop(0, 'rgba(0,0,0,1)')
  fade.addColorStop(0.12, 'rgba(0,0,0,0.92)')
  fade.addColorStop(0.35, 'rgba(0,0,0,0.55)')
  fade.addColorStop(0.65, 'rgba(0,0,0,0.2)')
  fade.addColorStop(0.85, 'rgba(0,0,0,0.05)')
  fade.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.globalCompositeOperation = 'destination-in'
  ctx.fillStyle = fade
  ctx.fillRect(0, 0, w, h)
  ctx.globalCompositeOperation = 'source-over'

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/** 爆炸、黑烟、高射炮烟团、落水水柱的统一粒子池 */
export class MidwayFx {
  private tex: Record<PuffKind, THREE.CanvasTexture>
  private pool: Puff[] = []
  private wakeTex: THREE.CanvasTexture
  private readonly maxPuffs = 260

  constructor(private scene: THREE.Scene) {
    this.tex = {
      fire: softTexture([[0, 'rgba(255,255,230,1)'], [0.25, 'rgba(255,214,120,0.95)'], [0.55, 'rgba(255,120,40,0.72)'], [0.82, 'rgba(120,30,10,0.25)'], [1, 'rgba(60,10,0,0)']]),
      smoke: smokeTexture(),
      flak: smokeTexture(),
      splash: splashTexture(),
      spark: softTexture([[0, 'rgba(255,255,255,1)'], [0.4, 'rgba(255,230,170,0.8)'], [1, 'rgba(255,180,80,0)']])
    }
    this.wakeTex = makeWakeTexture()
  }

  getWakeTexture(): THREE.CanvasTexture {
    return this.wakeTex
  }

  spawn(
    kind: PuffKind,
    position: THREE.Vector3,
    opts: {
      life?: number
      size?: number
      sizeEnd?: number
      vel?: [number, number, number]
      opacity?: number
      color?: number
      buoyancy?: number
      spin?: number
      widthRatio?: number
    } = {}
  ): void {
    let puff: Puff | undefined = this.pool.find((item) => !item.active)
    if (!puff) {
      if (this.pool.length >= this.maxPuffs) {
        // 复用最老的粒子
        puff = this.pool.reduce((old, cur) => (cur.age / cur.life > old.age / old.life ? cur : old), this.pool[0])
      } else {
        const material = new THREE.SpriteMaterial({
          map: this.tex[kind],
          transparent: true,
          depthWrite: false,
          blending: kind === 'fire' || kind === 'spark' ? THREE.AdditiveBlending : THREE.NormalBlending
        })
        const sprite = new THREE.Sprite(material)
        this.scene.add(sprite)
        puff = {
          sprite, material, active: false, age: 0, life: 1, vel: new THREE.Vector3(),
          buoyancy: 0, s0: 1, s1: 1, baseOpacity: 1, spin: 0, widthRatio: 1
        }
        this.pool.push(puff)
      }
    }
    puff.active = true
    puff.age = 0
    puff.life = opts.life ?? 1.2
    puff.vel.set(opts.vel?.[0] ?? 0, opts.vel?.[1] ?? 0, opts.vel?.[2] ?? 0)
    puff.buoyancy = opts.buoyancy ?? 0
    puff.s0 = opts.size ?? 1
    puff.s1 = opts.sizeEnd ?? puff.s0 * 1.6
    puff.baseOpacity = opts.opacity ?? 0.85
    puff.spin = opts.spin ?? 0
    puff.widthRatio = opts.widthRatio ?? 1
    puff.material.map = this.tex[kind]
    puff.material.blending = kind === 'fire' || kind === 'spark' ? THREE.AdditiveBlending : THREE.NormalBlending
    puff.material.color.set(opts.color ?? 0xffffff)
    puff.material.rotation = 0
    puff.material.opacity = 0
    puff.sprite.position.copy(position)
    puff.sprite.scale.set(puff.s0 * puff.widthRatio, puff.s0, 1)
    puff.sprite.center.set(0.5, kind === 'splash' ? 0.04 : 0.5)
    puff.sprite.visible = true
  }

  /** 水面爆炸：火球 + 水柱 + 黑烟 */
  explosion(position: THREE.Vector3, scale = 1): void {
    this.spawn('splash', position.clone().setY(0.05), { life: 1.5, size: 1.9 * scale, sizeEnd: 2.9 * scale, opacity: 0.6, widthRatio: 0.55 })
    this.spawn('fire', position.clone(), { life: 0.78, size: 1.8 * scale, sizeEnd: 3.2 * scale, opacity: 0.72 })
    this.spawn('fire', position.clone().add(new THREE.Vector3(0.5, 0.5, 0)), { life: 0.6, size: 1.1 * scale, sizeEnd: 2.2 * scale, opacity: 0.6 })
    this.spawn('smoke', position.clone().add(new THREE.Vector3(0, 0.9, 0)), { life: 2.9, size: 1.8 * scale, sizeEnd: 4.4 * scale, opacity: 0.6, color: 0x2c2a28, vel: [0.5, 1.1, 0], buoyancy: 0.45 })
    for (let i = 0; i < 2; i += 1) {
      this.spawn('spark', position.clone(), {
        life: 0.7 + i * 0.15,
        size: 0.75 * scale,
        sizeEnd: 0.15,
        opacity: 0.8,
        vel: [(Math.random() - 0.5) * 4, 2 + Math.random() * 2.5, (Math.random() - 0.5) * 4],
        buoyancy: -4
      })
    }
  }

  /** 高射炮近炸烟团 */
  flak(position: THREE.Vector3, scale = 0.5): void {
    this.spawn('flak', position, { life: 2.4, size: 1.1 * scale, sizeEnd: 2.2 * scale, opacity: 0.55, color: 0x23262c, vel: [0.2, 0.25, 0] })
    if (Math.random() < 0.35) {
      this.spawn('fire', position, { life: 0.28, size: 0.7 * scale, sizeEnd: 1.2 * scale, opacity: 0.8 })
    }
  }

  update(dt: number): void {
    for (const puff of this.pool) {
      if (!puff.active) continue
      puff.age += dt
      const k = puff.age / puff.life
      if (k >= 1) {
        puff.active = false
        puff.sprite.visible = false
        continue
      }
      puff.vel.y += puff.buoyancy * dt
      puff.sprite.position.addScaledVector(puff.vel, dt)
      const size = puff.s0 + (puff.s1 - puff.s0) * k
      puff.sprite.scale.set(size * puff.widthRatio, size, 1)
      const fadeIn = Math.min(1, k * 10)
      puff.material.opacity = puff.baseOpacity * fadeIn * Math.pow(1 - k, 1.3)
      if (puff.spin) puff.material.rotation += puff.spin * dt
    }
  }

  dispose(): void {
    for (const puff of this.pool) {
      this.scene.remove(puff.sprite)
      puff.material.dispose()
    }
    this.pool.length = 0
    for (const texture of Object.values(this.tex)) texture.dispose()
    this.wakeTex.dispose()
  }
}
