import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { SceneRuntime } from '@/engine/types'
import type { MomentsActId } from './timeline'
import { MOMENTS_ACT_MS } from './timeline'
import { loadModel, prepareRoadster, buildStarmind } from './models'
import { createGlobeEarth, createMarsGlobe } from './globe'
import { visibleBoundingSphere, type PauseLookLimits, type PauseLookSphere } from '@/engine/pauseLook'

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const smooth = (t: number) => {
  const x = clamp01(t)
  return x * x * (3 - 2 * x)
}
const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3)
const easeIn = (t: number) => Math.pow(clamp01(t), 2.2)
const lerp = THREE.MathUtils.lerp
const V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)

type CamKey = { p: number; pos: [number, number, number]; look: [number, number, number] }

function sampleCamera(keys: CamKey[], p: number, cam: THREE.Vector3, look: THREE.Vector3) {
  if (p <= keys[0].p) {
    cam.set(...keys[0].pos)
    look.set(...keys[0].look)
    return
  }
  const last = keys[keys.length - 1]
  if (p >= last.p) {
    cam.set(...last.pos)
    look.set(...last.look)
    return
  }
  for (let i = 0; i < keys.length - 1; i += 1) {
    const a = keys[i]
    const b = keys[i + 1]
    if (p >= a.p && p <= b.p) {
      const t = smooth((p - a.p) / (b.p - a.p))
      cam.set(lerp(a.pos[0], b.pos[0], t), lerp(a.pos[1], b.pos[1], t), lerp(a.pos[2], b.pos[2], t))
      look.set(lerp(a.look[0], b.look[0], t), lerp(a.look[1], b.look[1], t), lerp(a.look[2], b.look[2], t))
      return
    }
  }
}

function makeGlowTexture(): THREE.CanvasTexture {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  grad.addColorStop(0, 'rgba(255,255,255,1)')
  grad.addColorStop(0.25, 'rgba(255,255,255,0.85)')
  grad.addColorStop(0.6, 'rgba(255,255,255,0.28)')
  grad.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, size, size)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function makePadTexture(label: string): THREE.CanvasTexture {
  const size = 1024
  const c = size / 2
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!

  // 混凝土底面：中心略亮，边缘压暗
  const baseGrad = ctx.createRadialGradient(c, c, 40, c, c, size * 0.55)
  baseGrad.addColorStop(0, '#43474a')
  baseGrad.addColorStop(0.62, '#383c3f')
  baseGrad.addColorStop(1, '#2c3033')
  ctx.fillStyle = baseGrad
  ctx.fillRect(0, 0, size, size)
  for (let i = 0; i < 2600; i += 1) {
    const r = 1 + Math.random() * 9
    const tone = 28 + (Math.random() * 62) | 0
    ctx.fillStyle = `rgba(${tone}, ${tone + 2}, ${tone + 3}, 0.22)`
    ctx.beginPath()
    ctx.arc(Math.random() * size, Math.random() * size, r, 0, Math.PI * 2)
    ctx.fill()
  }
  // 伸缩缝
  ctx.strokeStyle = 'rgba(16, 18, 20, 0.5)'
  ctx.lineWidth = 4
  for (const p of [c - 250, c, c + 250]) {
    ctx.beginPath()
    ctx.moveTo(p, 0)
    ctx.lineTo(p, size)
    ctx.moveTo(0, p)
    ctx.lineTo(size, p)
    ctx.stroke()
  }

  // 火箭尾焰灼烧痕迹
  const scorch = ctx.createRadialGradient(c, c, 10, c, c, 340)
  scorch.addColorStop(0, 'rgba(8, 8, 8, 0.62)')
  scorch.addColorStop(0.45, 'rgba(14, 13, 12, 0.34)')
  scorch.addColorStop(1, 'rgba(14, 13, 12, 0)')
  ctx.fillStyle = scorch
  ctx.beginPath()
  ctx.arc(c, c, 340, 0, Math.PI * 2)
  ctx.fill()
  for (let i = 0; i < 46; i += 1) {
    const a = Math.random() * Math.PI * 2
    const d = Math.random() * 230
    const r = 12 + Math.random() * 55
    ctx.fillStyle = `rgba(10, 9, 9, ${0.12 + Math.random() * 0.2})`
    ctx.beginPath()
    ctx.arc(c + Math.cos(a) * d, c + Math.sin(a) * d, r, 0, Math.PI * 2)
    ctx.fill()
  }

  // 外圈黄黑警示环
  const segments = 40
  for (let i = 0; i < segments; i += 1) {
    const a0 = (i / segments) * Math.PI * 2
    const a1 = ((i + 1) / segments) * Math.PI * 2
    ctx.beginPath()
    ctx.arc(c, c, 486, a0, a1)
    ctx.arc(c, c, 462, a1, a0, true)
    ctx.closePath()
    ctx.fillStyle = i % 2 === 0 ? '#d7b13c' : '#1d1e1f'
    ctx.fill()
  }
  // 白色主环
  ctx.strokeStyle = 'rgba(232, 228, 214, 0.88)'
  ctx.lineWidth = 14
  ctx.beginPath()
  ctx.arc(c, c, 430, 0, Math.PI * 2)
  ctx.stroke()
  // 黄色虚线内环
  ctx.strokeStyle = 'rgba(216, 178, 62, 0.9)'
  ctx.lineWidth = 9
  ctx.setLineDash([34, 24])
  ctx.beginPath()
  ctx.arc(c, c, 350, 0, Math.PI * 2)
  ctx.stroke()
  ctx.setLineDash([])
  // 中心十字与靶圈
  ctx.strokeStyle = 'rgba(235, 231, 219, 0.72)'
  ctx.lineWidth = 8
  ctx.beginPath()
  ctx.arc(c, c, 150, 0, Math.PI * 2)
  ctx.moveTo(c - 118, c)
  ctx.lineTo(c + 118, c)
  ctx.moveTo(c, c - 118)
  ctx.lineTo(c, c + 118)
  ctx.stroke()

  // 着陆区编号
  ctx.fillStyle = '#f0ecdf'
  ctx.font = 'bold 150px "Arial Narrow", Arial, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)'
  ctx.shadowBlur = 10
  ctx.fillText(label, c, 248)
  ctx.shadowBlur = 0

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

function makeLaunchPadTexture(): THREE.CanvasTexture {
  const size = 1024
  const c = size / 2
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!

  const baseGrad = ctx.createRadialGradient(c, c, 60, c, c, size * 0.55)
  baseGrad.addColorStop(0, '#4a4e51')
  baseGrad.addColorStop(0.6, '#3c4043')
  baseGrad.addColorStop(1, '#2d3134')
  ctx.fillStyle = baseGrad
  ctx.fillRect(0, 0, size, size)
  for (let i = 0; i < 2400; i += 1) {
    const r = 1 + Math.random() * 8
    const tone = 30 + ((Math.random() * 58) | 0)
    ctx.fillStyle = `rgba(${tone}, ${tone + 2}, ${tone + 3}, 0.22)`
    ctx.beginPath()
    ctx.arc(Math.random() * size, Math.random() * size, r, 0, Math.PI * 2)
    ctx.fill()
  }
  // 混凝土板缝
  ctx.strokeStyle = 'rgba(16, 18, 20, 0.5)'
  ctx.lineWidth = 4
  for (const p of [c - 220, c, c + 220]) {
    ctx.beginPath()
    ctx.moveTo(p, 0)
    ctx.lineTo(p, size)
    ctx.moveTo(0, p)
    ctx.lineTo(size, p)
    ctx.stroke()
  }
  // 火箭尾焰灼烧痕迹与导流槽
  const scorch = ctx.createRadialGradient(c, c, 8, c, c, 300)
  scorch.addColorStop(0, 'rgba(6, 6, 7, 0.82)')
  scorch.addColorStop(0.45, 'rgba(12, 12, 12, 0.42)')
  scorch.addColorStop(1, 'rgba(14, 13, 12, 0)')
  ctx.fillStyle = scorch
  ctx.beginPath()
  ctx.arc(c, c, 300, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = 'rgba(10, 10, 11, 0.5)'
  ctx.fillRect(c - 330, c - 46, 660, 92)

  // 外圈黄黑警示环
  const segments = 44
  for (let i = 0; i < segments; i += 1) {
    const a0 = (i / segments) * Math.PI * 2
    const a1 = ((i + 1) / segments) * Math.PI * 2
    ctx.beginPath()
    ctx.arc(c, c, 490, a0, a1)
    ctx.arc(c, c, 466, a1, a0, true)
    ctx.closePath()
    ctx.fillStyle = i % 2 === 0 ? '#d7b13c' : '#1d1e1f'
    ctx.fill()
  }
  // 白色主环与黄色虚线内环
  ctx.strokeStyle = 'rgba(232, 228, 214, 0.85)'
  ctx.lineWidth = 14
  ctx.beginPath()
  ctx.arc(c, c, 436, 0, Math.PI * 2)
  ctx.stroke()
  ctx.strokeStyle = 'rgba(216, 178, 62, 0.88)'
  ctx.lineWidth = 9
  ctx.setLineDash([34, 24])
  ctx.beginPath()
  ctx.arc(c, c, 360, 0, Math.PI * 2)
  ctx.stroke()
  ctx.setLineDash([])

  // 发射台编号
  ctx.fillStyle = '#f0ecdf'
  ctx.font = 'bold 168px "Arial Narrow", Arial, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)'
  ctx.shadowBlur = 10
  ctx.fillText('39A', c, 252)
  ctx.shadowBlur = 0

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

function makeTerrainTexture(): THREE.CanvasTexture {
  const size = 1024
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#1b1d1e'
  ctx.fillRect(0, 0, size, size)
  for (let i = 0; i < 42; i += 1) {
    const x = Math.random() * size
    const y = Math.random() * size
    const r = 70 + Math.random() * 190
    const tone = Math.random() > 0.5 ? '46,48,46' : '26,28,29'
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r)
    grad.addColorStop(0, `rgba(${tone}, 0.4)`)
    grad.addColorStop(1, `rgba(${tone}, 0)`)
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }
  for (let i = 0; i < 3600; i += 1) {
    const tone = 24 + (Math.random() * 52) | 0
    ctx.fillStyle = `rgba(${tone + 4}, ${tone + 3}, ${tone}, ${0.1 + Math.random() * 0.22})`
    ctx.beginPath()
    ctx.arc(Math.random() * size, Math.random() * size, 0.8 + Math.random() * 4.5, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.strokeStyle = 'rgba(10, 11, 12, 0.42)'
  for (let i = 0; i < 18; i += 1) {
    let x = Math.random() * size
    let y = Math.random() * size
    ctx.lineWidth = 1 + Math.random() * 1.6
    ctx.beginPath()
    ctx.moveTo(x, y)
    for (let s = 0; s < 5; s += 1) {
      x += (Math.random() - 0.5) * 90
      y += (Math.random() - 0.5) * 90
      ctx.lineTo(x, y)
    }
    ctx.stroke()
  }
  // 大块明暗与沙土色斑块，增加地表层次
  for (let i = 0; i < 16; i += 1) {
    const x = Math.random() * size
    const y = Math.random() * size
    const r = 120 + Math.random() * 230
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r)
    const tone = Math.random() > 0.5 ? '70,63,50' : '16,20,22'
    grad.addColorStop(0, `rgba(${tone}, 0.2)`)
    grad.addColorStop(1, `rgba(${tone}, 0)`)
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }
  // 车辙与踩踏小径
  for (const off of [-0.05, 0.05]) {
    ctx.strokeStyle = 'rgba(62, 57, 47, 0.3)'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.moveTo(size * (0.5 + off), size)
    ctx.bezierCurveTo(size * (0.46 + off), size * 0.7, size * (0.55 + off), size * 0.35, size * 0.5, 0)
    ctx.stroke()
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

function makeConcreteTexture(repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#3b3f42'
  ctx.fillRect(0, 0, size, size)
  for (let i = 0; i < 1300; i += 1) {
    const tone = 36 + (Math.random() * 52) | 0
    ctx.fillStyle = `rgba(${tone}, ${tone + 2}, ${tone + 4}, 0.2)`
    ctx.beginPath()
    ctx.arc(Math.random() * size, Math.random() * size, 1 + Math.random() * 7, 0, Math.PI * 2)
    ctx.fill()
  }
  // 混凝土板缝
  ctx.strokeStyle = 'rgba(18, 20, 22, 0.55)'
  ctx.lineWidth = 3
  for (let p = 0; p <= size; p += 128) {
    ctx.beginPath()
    ctx.moveTo(p, 0)
    ctx.lineTo(p, size)
    ctx.moveTo(0, p)
    ctx.lineTo(size, p)
    ctx.stroke()
  }
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)'
  ctx.lineWidth = 1
  for (let p = 2; p <= size; p += 128) {
    ctx.beginPath()
    ctx.moveTo(p, 0)
    ctx.lineTo(p, size)
    ctx.moveTo(0, p)
    ctx.lineTo(size, p)
    ctx.stroke()
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(repeatX, repeatY)
  tex.anisotropy = 8
  return tex
}

function makeRoadTexture(): THREE.CanvasTexture {
  const w = 256
  const h = 1024
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#202325'
  ctx.fillRect(0, 0, w, h)
  for (let i = 0; i < 1200; i += 1) {
    const tone = 22 + (Math.random() * 38) | 0
    ctx.fillStyle = `rgba(${tone}, ${tone + 2}, ${tone + 3}, 0.25)`
    ctx.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 5)
  }
  ctx.strokeStyle = 'rgba(222, 214, 186, 0.72)'
  ctx.lineWidth = 7
  ctx.setLineDash([56, 44])
  ctx.beginPath()
  ctx.moveTo(w / 2, 0)
  ctx.lineTo(w / 2, h)
  ctx.stroke()
  ctx.setLineDash([])
  ctx.strokeStyle = 'rgba(200, 196, 180, 0.28)'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.moveTo(18, 0)
  ctx.lineTo(18, h)
  ctx.moveTo(w - 18, 0)
  ctx.lineTo(w - 18, h)
  ctx.stroke()
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.anisotropy = 8
  return tex
}

function makeGroundGeometry(size: number, material: THREE.Material): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), material)
  mesh.rotation.x = -Math.PI / 2
  return mesh
}

/** 泛光灯塔：混凝土基座、渐细灯杆、横担斜撑、双 LED 灯头、光晕与地面光斑 */
function buildLightTower(
  glow: THREE.Texture,
  blockMat: THREE.Material,
  metal: THREE.Material,
  lampMat: THREE.Material,
  glowMat: THREE.SpriteMaterial,
  height = 2.65
): THREE.Group {
  const tower = new THREE.Group()
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.3), blockMat)
  base.position.y = 0.06
  tower.add(base)
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.085, 0.08, 10), metal)
  collar.position.y = 0.16
  tower.add(collar)
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.045, height, 10), metal)
  mast.position.y = 0.12 + height / 2
  tower.add(mast)
  for (const bandY of [0.42, height * 0.55, height * 0.92]) {
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.032 + (1 - bandY / height) * 0.013, 0.008, 5, 12),
      metal
    )
    band.rotation.x = Math.PI / 2
    band.position.y = bandY + 0.12
    tower.add(band)
  }
  const armY = 0.12 + height + 0.02
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.045, 0.06), metal)
  arm.position.y = armY
  tower.add(arm)
  for (const sx of [-1, 1]) {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.3, 6), metal)
    strut.position.set(sx * 0.12, armY - 0.11, 0)
    strut.rotation.z = -sx * 0.82
    tower.add(strut)
  }
  for (const ox of [-0.22, 0.22]) {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.11, 0.14), metal)
    housing.position.set(ox, armY - 0.02, 0.02)
    housing.rotation.x = 0.32
    tower.add(housing)
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.075, 0.012), lampMat)
    lens.position.set(ox, armY - 0.064, 0.083)
    lens.rotation.x = 0.32
    tower.add(lens)
    const halo = new THREE.Sprite(glowMat)
    halo.position.set(ox, armY - 0.09, 0.1)
    halo.scale.set(0.62, 0.62, 1)
    tower.add(halo)
  }
  const junction = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.06), metal)
  junction.position.set(0.055, 0.78, 0.02)
  tower.add(junction)
  const conduit = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.68, 6), metal)
  conduit.position.set(0.05, 0.42, 0.02)
  tower.add(conduit)
  const pool = new THREE.Mesh(
    new THREE.CircleGeometry(1.75, 32),
    new THREE.MeshBasicMaterial({
      map: glow,
      color: 0xffd9a0,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  )
  pool.rotation.x = -Math.PI / 2
  pool.position.y = 0.032
  tower.add(pool)
  return tower
}

/** 道路旁的单臂路灯：细杆、弧形灯臂、LED 灯头与地面光斑 */
function buildStreetLamp(
  glow: THREE.Texture,
  metal: THREE.Material,
  lampMat: THREE.Material,
  glowMat: THREE.SpriteMaterial
): THREE.Group {
  const lamp = new THREE.Group()
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.12, 10), metal)
  base.position.y = 0.06
  lamp.add(base)
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.038, 2.05, 10), metal)
  pole.position.y = 1.12
  lamp.add(pole)
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.42, 8), metal)
  arm.position.set(0.17, 2.13, 0)
  arm.rotation.z = 1.15
  lamp.add(arm)
  const housing = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.065, 0.13), metal)
  housing.position.set(0.36, 2.12, 0)
  lamp.add(housing)
  const lens = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.02, 0.1), lampMat)
  lens.position.set(0.36, 2.08, 0)
  lamp.add(lens)
  const halo = new THREE.Sprite(glowMat)
  halo.position.set(0.36, 2.05, 0)
  halo.scale.set(0.5, 0.5, 1)
  lamp.add(halo)
  const pool = new THREE.Mesh(
    new THREE.CircleGeometry(1.25, 24),
    new THREE.MeshBasicMaterial({
      map: glow,
      color: 0xffd9a0,
      transparent: true,
      opacity: 0.12,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  )
  pool.rotation.x = -Math.PI / 2
  pool.position.set(0.3, 0.032, 0)
  lamp.add(pool)
  return lamp
}

/** 保障基地建筑群：主楼、分缝墙面、门窗雨棚、屋顶机组、卫星天线、通信桅杆、侧翼设备间与发电机组 */
function buildBaseComplex(
  glow: THREE.Texture,
  metal: THREE.Material,
  blockMat: THREE.Material
): THREE.Group {
  const root = new THREE.Group()
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xa6acae, roughness: 0.72, metalness: 0.1 })
  const wallDark = new THREE.MeshStandardMaterial({ color: 0x7d8588, roughness: 0.78, metalness: 0.08 })
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x333a40, roughness: 0.7, metalness: 0.25 })
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xd8dcda, roughness: 0.65, metalness: 0.1 })
  const winMat = new THREE.MeshBasicMaterial({ color: 0xffd98f })
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1c2833, roughness: 0.35, metalness: 0.4 })
  const redMat = new THREE.MeshBasicMaterial({ color: 0xff5a3c })
  const pad = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.08, 1.6), blockMat)
  pad.position.set(0.45, 0.04, 0)
  root.add(pad)

  const main = new THREE.Group()
  main.position.set(-0.35, 0, 0)
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.82, 1.02), wallMat)
  body.position.y = 0.49
  main.add(body)
  for (let i = 0; i < 8; i += 1) {
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.8, 1.035), wallDark)
    seam.position.set(-0.98 + i * 0.28, 0.49, 0)
    main.add(seam)
  }
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.14, 1.09), wallDark)
  plinth.position.y = 0.15
  main.add(plinth)
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.09, 1.14), roofMat)
  roof.position.y = 0.945
  main.add(roof)
  for (const [rx, rz, rw, rd] of [
    [0, 0.54, 2.38, 0.05],
    [0, -0.54, 2.38, 0.05],
    [1.16, 0, 0.05, 1.14],
    [-1.16, 0, 0.05, 1.14]
  ] as [number, number, number, number][]) {
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.12, rd), trimMat)
    parapet.position.set(rx, 1.02, rz)
    main.add(parapet)
  }
  for (const wx of [-0.78, -0.26, 0.26, 0.78]) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.27, 0.03), trimMat)
    frame.position.set(wx, 0.56, 0.515)
    main.add(frame)
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.21), winMat)
    glass.position.set(wx, 0.56, 0.535)
    main.add(glass)
  }
  for (const wz of [-0.25, 0.2]) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.24, 0.34), trimMat)
    frame.position.set(1.135, 0.56, wz)
    main.add(frame)
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.18), winMat)
    glass.rotation.y = Math.PI / 2
    glass.position.set(1.155, 0.56, wz)
    main.add(glass)
  }
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.5, 0.04), darkMat)
  door.position.set(-0.02, 0.34, 0.525)
  main.add(door)
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.56, 0.025), trimMat)
  doorFrame.position.set(-0.02, 0.35, 0.51)
  main.add(doorFrame)
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.045, 0.34), roofMat)
  canopy.position.set(-0.02, 0.73, 0.67)
  main.add(canopy)
  for (const sx of [-0.38, 0.34]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.65, 0.035), metal)
    post.position.set(sx - 0.02, 0.4, 0.8)
    main.add(post)
  }
  for (const [ux, uw] of [[-0.72, 0.42], [-0.18, 0.36]] as [number, number][]) {
    const hvac = new THREE.Mesh(new THREE.BoxGeometry(uw, 0.2, 0.32), trimMat)
    hvac.position.set(ux, 1.09, -0.18)
    main.add(hvac)
    for (let k = 0; k < 4; k += 1) {
      const grille = new THREE.Mesh(new THREE.BoxGeometry(uw * 0.72, 0.02, 0.022), wallDark)
      grille.position.set(ux, 1.14, -0.3 + k * 0.08)
      main.add(grille)
    }
  }
  const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.28, 10), metal)
  vent.position.set(0.35, 1.11, -0.2)
  main.add(vent)
  const ventCap = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.035, 10), trimMat)
  ventCap.position.set(0.35, 1.26, -0.2)
  main.add(ventCap)
  const dishPole = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.32, 8), metal)
  dishPole.position.set(0.86, 1.13, 0.24)
  main.add(dishPole)
  const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.09, 0.06, 16), trimMat)
  dish.position.set(0.86, 1.3, 0.24)
  dish.rotation.set(0.75, 0.3, 0.35)
  main.add(dish)
  const feed = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.14, 6), metal)
  feed.position.set(0.84, 1.34, 0.31)
  feed.rotation.set(0.75, 0.3, 0.35)
  main.add(feed)
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.95, 6), metal)
  mast.position.set(1.0, 1.43, -0.36)
  main.add(mast)
  for (const [ay, aw] of [[1.52, 0.24], [1.7, 0.18]] as [number, number][]) {
    const cross = new THREE.Mesh(new THREE.BoxGeometry(aw, 0.018, 0.018), trimMat)
    cross.position.set(1.0, ay, -0.36)
    main.add(cross)
  }
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), redMat)
  beacon.position.set(1.0, 1.93, -0.36)
  main.add(beacon)
  const wallLamp = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.06, 0.08),
    new THREE.MeshBasicMaterial({ color: 0xfff1cf })
  )
  wallLamp.position.set(-0.95, 0.86, 0.55)
  main.add(wallLamp)
  const wallHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glow,
      color: 0xffe0a8,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  )
  wallHalo.position.set(-0.95, 0.86, 0.6)
  wallHalo.scale.set(0.5, 0.5, 1)
  main.add(wallHalo)
  root.add(main)

  const annex = new THREE.Group()
  annex.position.set(1.42, 0, 0.06)
  const annexBody = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.58, 0.82), wallDark)
  annexBody.position.y = 0.37
  annex.add(annexBody)
  const annexRoof = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.07, 0.9), roofMat)
  annexRoof.position.y = 0.69
  annex.add(annexRoof)
  const annexFrame = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.21, 0.02), trimMat)
  annexFrame.position.set(0.0, 0.46, 0.405)
  annex.add(annexFrame)
  const annexWin = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.16), winMat)
  annexWin.position.set(0.0, 0.46, 0.42)
  annex.add(annexWin)
  const door2 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.4, 0.03), darkMat)
  door2.position.set(0.27, 0.28, 0.42)
  annex.add(door2)
  root.add(annex)

  const gen = new THREE.Group()
  gen.position.set(2.25, 0, -0.42)
  const genBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.34, 0.4),
    new THREE.MeshStandardMaterial({ color: 0x8a8f7a, roughness: 0.7, metalness: 0.25 })
  )
  genBody.position.y = 0.21
  gen.add(genBody)
  for (let k = 0; k < 5; k += 1) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.26, 0.42), wallDark)
    fin.position.set(-0.22 + k * 0.11, 0.22, 0)
    gen.add(fin)
  }
  const genPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.55, 6), metal)
  genPipe.position.set(0.2, 0.45, 0.05)
  gen.add(genPipe)
  root.add(gen)
  return root
}

/** 储罐区：基座、罐体、加强箍、顶部阀件、爬梯、警示牌与罐间连通管 */
function buildTankFarm(
  g: THREE.Group,
  tanks: [number, number][],
  metal: THREE.Material,
  blockMat: THREE.Material
) {
  const tankMat = new THREE.MeshStandardMaterial({ color: 0xd0d5d8, roughness: 0.38, metalness: 0.6 })
  const bandMat = new THREE.MeshStandardMaterial({ color: 0x8c949a, roughness: 0.45, metalness: 0.6 })
  const labelMat = new THREE.MeshStandardMaterial({ color: 0xd6b23a, roughness: 0.7, metalness: 0.05 })
  for (const [tx, tz] of tanks) {
    const tank = new THREE.Group()
    tank.position.set(tx, 0, tz)
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, 0.08, 16), blockMat)
    plinth.position.y = 0.04
    tank.add(plinth)
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.95, 20), tankMat)
    body.position.y = 0.555
    tank.add(body)
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.26, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      tankMat
    )
    cap.position.y = 1.03
    tank.add(cap)
    for (const by of [0.32, 0.62, 0.9]) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.016, 6, 24), bandMat)
      band.rotation.x = Math.PI / 2
      band.position.y = by
      tank.add(band)
    }
    const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.12, 8), metal)
    valve.position.y = 1.33
    tank.add(valve)
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.4, 6), metal)
    pipe.position.set(0.16, 1.2, 0.1)
    pipe.rotation.z = -0.8
    tank.add(pipe)
    for (const lx of [-0.07, 0.07]) {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.95, 5), metal)
      rail.position.set(lx, 0.56, 0.28)
      tank.add(rail)
    }
    for (let k = 0; k < 7; k += 1) {
      const rung = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.012, 0.012), metal)
      rung.position.set(0, 0.16 + k * 0.13, 0.28)
      tank.add(rung)
    }
    const label = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.12), labelMat)
    label.position.set(0, 0.62, 0.263)
    tank.add(label)
    g.add(tank)
  }
  if (tanks.length >= 2) {
    const [a, b] = tanks
    const dx = b[0] - a[0]
    const dz = b[1] - a[1]
    const len = Math.hypot(dx, dz)
    const connector = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, len, 8), metal)
    connector.rotation.z = Math.PI / 2
    const holder = new THREE.Group()
    holder.position.set((a[0] + b[0]) / 2, 0.16, (a[1] + b[1]) / 2)
    holder.rotation.y = -Math.atan2(dz, dx)
    holder.add(connector)
    g.add(holder)
  }
}

/** 场地外围的碎石与稀疏灌木，让地表不至于空旷平板 */
function addGroundScatter(
  g: THREE.Group,
  exclude: (x: number, z: number) => boolean
) {
  let seed = 20260206
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }
  const dummy = new THREE.Object3D()
  const rocks = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(0.1, 0),
    new THREE.MeshStandardMaterial({ color: 0x3b3d3c, roughness: 0.95, metalness: 0.02 }),
    70
  )
  rocks.frustumCulled = false
  let placed = 0
  let tries = 0
  while (placed < 70 && tries < 700) {
    tries += 1
    const a = rand() * Math.PI * 2
    const r = 5.4 + rand() * 18
    const x = Math.cos(a) * r
    const z = Math.sin(a) * r
    if (Math.abs(x) < 2.0 && z < -3 && z > -48) continue
    if (exclude(x, z)) continue
    dummy.position.set(x, 0.025 + rand() * 0.03, z)
    dummy.rotation.set(rand() * 3, rand() * 3, rand() * 3)
    const sc = 0.45 + rand() * 1.35
    dummy.scale.set(sc, sc * (0.45 + rand() * 0.4), sc)
    dummy.updateMatrix()
    rocks.setMatrixAt(placed, dummy.matrix)
    placed += 1
  }
  rocks.count = placed
  g.add(rocks)

  const bushes = new THREE.InstancedMesh(
    new THREE.ConeGeometry(0.16, 0.3, 6),
    new THREE.MeshStandardMaterial({ color: 0x2a3324, roughness: 0.95, metalness: 0 }),
    46
  )
  bushes.frustumCulled = false
  let bp = 0
  tries = 0
  while (bp < 46 && tries < 600) {
    tries += 1
    const a = rand() * Math.PI * 2
    const r = 6.2 + rand() * 17
    const x = Math.cos(a) * r
    const z = Math.sin(a) * r
    if (Math.abs(x) < 2.2 && z < -3 && z > -48) continue
    if (exclude(x, z)) continue
    dummy.position.set(x, 0.11, z)
    dummy.rotation.set(0, rand() * 6, 0)
    const sc = 0.55 + rand() * 1.05
    dummy.scale.set(sc, sc * (0.8 + rand() * 0.6), sc)
    dummy.updateMatrix()
    bushes.setMatrixAt(bp, dummy.matrix)
    bp += 1
  }
  bushes.count = bp
  g.add(bushes)
}

interface LandingSiteConfig {
  pads: { x: number; z?: number; label: string; radius: number }[]
  apron: { shape: 'circle'; radius: number } | { shape: 'rect'; width: number; depth: number }
  towers: [number, number][]
  barriers: { x: number; z: number; rot: number }[]
  building: { x: number; z: number; rot: number }
  tanks: [number, number][]
  fence: { z: number; width: number }
  road: { width: number; length: number; z: number }
  lights: [number, number, number][]
  /** 是否生成停机坪前方的单臂路灯，默认生成 */
  streetLamps?: boolean
  glow: THREE.Texture
}

/** 地球着陆场：带纹理的地表、混凝土停机坪、泛光灯塔、护栏、保障建筑与道路 */
function buildLandingSite(g: THREE.Group, cfg: LandingSiteConfig) {
  const outer = makeGroundGeometry(160, new THREE.MeshStandardMaterial({ color: 0x0b0f12, roughness: 0.98, metalness: 0 }))
  outer.position.y = -0.012
  g.add(outer)

  const terrain = makeGroundGeometry(
    54,
    new THREE.MeshStandardMaterial({ map: makeTerrainTexture(), roughness: 0.97, metalness: 0.02 })
  )
  terrain.position.y = -0.004
  g.add(terrain)

  const roadTex = makeRoadTexture()
  roadTex.repeat.set(1, Math.max(1, Math.round(cfg.road.length / 8)))
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(cfg.road.width, cfg.road.length),
    new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.94, metalness: 0.02 })
  )
  road.rotation.x = -Math.PI / 2
  road.position.set(0, 0.002, cfg.road.z)
  g.add(road)
  // 路肩碎石带
  const shoulderMat = new THREE.MeshStandardMaterial({ color: 0x2c2d29, roughness: 0.96, metalness: 0.01 })
  for (const side of [-1, 1]) {
    const shoulder = new THREE.Mesh(new THREE.PlaneGeometry(0.5, cfg.road.length), shoulderMat)
    shoulder.rotation.x = -Math.PI / 2
    shoulder.position.set(side * (cfg.road.width / 2 + 0.24), 0.001, cfg.road.z)
    g.add(shoulder)
  }

  const curbMat = new THREE.MeshStandardMaterial({ color: 0x555a5e, roughness: 0.85, metalness: 0.05 })
  if (cfg.apron.shape === 'circle') {
    const apron = new THREE.Mesh(
      new THREE.CircleGeometry(cfg.apron.radius, 64),
      new THREE.MeshStandardMaterial({ map: makeConcreteTexture(3, 3), roughness: 0.92, metalness: 0.03 })
    )
    apron.rotation.x = -Math.PI / 2
    apron.position.y = 0.006
    g.add(apron)
    const curb = new THREE.Mesh(new THREE.TorusGeometry(cfg.apron.radius, 0.055, 6, 64), curbMat)
    curb.rotation.x = Math.PI / 2
    curb.position.y = 0.035
    g.add(curb)
  } else {
    const { width, depth } = cfg.apron
    const apron = new THREE.Mesh(
      new THREE.BoxGeometry(width, 0.06, depth),
      new THREE.MeshStandardMaterial({
        map: makeConcreteTexture(Math.max(1, Math.round(width / 2.4)), Math.max(1, Math.round(depth / 2.4))),
        roughness: 0.92,
        metalness: 0.03
      })
    )
    apron.position.y = 0.03
    g.add(apron)
    const edges: [number, number, number, number][] = [
      [0, -depth / 2, width, 0.08],
      [0, depth / 2, width, 0.08],
      [-width / 2, 0, 0.08, depth],
      [width / 2, 0, 0.08, depth]
    ]
    for (const [cx, cz, cw, cd] of edges) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(cw, 0.055, cd), curbMat)
      curb.position.set(cx, 0.058, cz)
      g.add(curb)
    }
  }

  const padY = cfg.apron.shape === 'rect' ? 0.064 : 0.026
  for (const p of cfg.pads) {
    const pad = new THREE.Mesh(
      new THREE.CircleGeometry(p.radius, 64),
      new THREE.MeshStandardMaterial({ map: makePadTexture(p.label), roughness: 0.88, metalness: 0.04 })
    )
    pad.rotation.x = -Math.PI / 2
    pad.position.set(p.x, padY, p.z ?? 0)
    g.add(pad)
  }

  // 泛光灯塔
  const metal = new THREE.MeshStandardMaterial({ color: 0x4a5158, roughness: 0.5, metalness: 0.55 })
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff3d0 })
  const glowMat = new THREE.SpriteMaterial({
    map: cfg.glow,
    color: 0xffe1a8,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  })
  const blockMat = new THREE.MeshStandardMaterial({ map: makeConcreteTexture(1, 1), roughness: 0.92, metalness: 0.03 })
  for (const [tx, tz] of cfg.towers) {
    const tower = buildLightTower(cfg.glow, blockMat, metal, lampMat, glowMat)
    tower.position.set(tx, 0, tz)
    tower.rotation.y = Math.atan2(-tx, -tz) + Math.PI
    g.add(tower)
  }
  // 停机坪前方两侧的单臂路灯
  const apronFront = cfg.apron.shape === 'circle' ? cfg.apron.radius + 0.55 : cfg.apron.depth / 2 + 1.1
  if (cfg.streetLamps !== false) {
    for (const sx of [-1, 1]) {
      const lamp = buildStreetLamp(cfg.glow, metal, lampMat, glowMat)
      lamp.position.set(sx * (cfg.apron.shape === 'circle' ? cfg.apron.radius * 0.72 : cfg.apron.width * 0.34), 0, apronFront)
      lamp.rotation.y = sx > 0 ? Math.PI : 0
      g.add(lamp)
    }
  }
  for (const [lx, ly, lz] of cfg.lights) {
    const light = new THREE.PointLight(0xffd7a6, 5, 11, 1.7)
    light.position.set(lx, ly, lz)
    g.add(light)
  }
  // 场地外围碎石与灌木
  const apronClear = cfg.apron.shape === 'circle' ? cfg.apron.radius + 1.7 : Math.hypot(cfg.apron.width / 2, cfg.apron.depth / 2) + 1.2
  addGroundScatter(g, (x, z) => {
    if (Math.hypot(x, z) < apronClear) return true
    if (Math.hypot(x - cfg.building.x, z - cfg.building.z) < 3.6) return true
    if (cfg.tanks.some(([tx, tz]) => Math.hypot(x - tx, z - tz) < 1.0)) return true
    return Math.abs(z - cfg.fence.z) < 0.5 && Math.abs(x) < cfg.fence.width / 2 + 0.6
  })

  // 护栏
  const barrierMat = new THREE.MeshStandardMaterial({ color: 0x8a8d8a, roughness: 0.9, metalness: 0.02 })
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xd6b23a, roughness: 0.7, metalness: 0.05 })
  for (const b of cfg.barriers) {
    const barrier = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.16, 0.14), barrierMat)
    barrier.position.set(b.x, 0.08, b.z)
    barrier.rotation.y = b.rot
    g.add(barrier)
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.035, 0.145), stripeMat)
    stripe.position.set(b.x, 0.148, b.z)
    stripe.rotation.y = b.rot
    g.add(stripe)
  }

  // 保障基地建筑群
  const complex = buildBaseComplex(cfg.glow, metal, blockMat)
  complex.position.set(cfg.building.x, 0, cfg.building.z)
  complex.rotation.y = cfg.building.rot
  g.add(complex)

  // 储罐区
  buildTankFarm(g, cfg.tanks, metal, blockMat)

  // 围栏：中间留出道路缺口，带混凝土墩与顶部刺丝横杆
  const postMat = new THREE.MeshStandardMaterial({ color: 0x4c535a, roughness: 0.7, metalness: 0.4 })
  const gap = cfg.road.width / 2 + 0.35
  const posts = Math.max(2, Math.round(cfg.fence.width / 1.1))
  for (let i = 0; i <= posts; i += 1) {
    const x = -cfg.fence.width / 2 + (cfg.fence.width * i) / posts
    if (Math.abs(x) < gap) continue
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.64, 0.045), postMat)
    post.position.set(x, 0.32, cfg.fence.z)
    g.add(post)
    const footing = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.06, 0.13), blockMat)
    footing.position.set(x, 0.03, cfg.fence.z)
    g.add(footing)
    const barb = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 0.14), postMat)
    barb.position.set(x, 0.66, cfg.fence.z - 0.05)
    barb.rotation.x = -0.65
    g.add(barb)
  }
  const railWidth = cfg.fence.width / 2 - gap
  for (const h of [0.28, 0.52, 0.61]) {
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(railWidth, 0.02, 0.02), postMat)
      rail.position.set(side * (gap + railWidth / 2), h, cfg.fence.z)
      g.add(rail)
    }
  }
}

/** 39A 发射场：混凝土发射坪、导流槽、发射支架、服务塔架、避雷塔、储罐与保障设施 */
function buildLaunchSite(
  g: THREE.Group,
  glow: THREE.Texture
): { tower: THREE.Group; arms: THREE.Group[]; clamps: THREE.Group[] } {
  const outer = makeGroundGeometry(160, new THREE.MeshStandardMaterial({ color: 0x0b0f12, roughness: 0.98, metalness: 0 }))
  outer.position.y = -0.012
  g.add(outer)

  const terrain = makeGroundGeometry(
    54,
    new THREE.MeshStandardMaterial({ map: makeTerrainTexture(), roughness: 0.97, metalness: 0.02 })
  )
  terrain.position.y = -0.004
  g.add(terrain)

  const roadTex = makeRoadTexture()
  roadTex.repeat.set(1, 5)
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 42),
    new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.94, metalness: 0.02 })
  )
  road.rotation.x = -Math.PI / 2
  road.position.set(0, 0.002, -25)
  g.add(road)
  const shoulderMat = new THREE.MeshStandardMaterial({ color: 0x2c2d29, roughness: 0.96, metalness: 0.01 })
  for (const side of [-1, 1]) {
    const shoulder = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 42), shoulderMat)
    shoulder.rotation.x = -Math.PI / 2
    shoulder.position.set(side * 1.54, 0.001, -25)
    g.add(shoulder)
  }

  // 混凝土发射坪
  const apron = new THREE.Mesh(
    new THREE.CircleGeometry(5.0, 64),
    new THREE.MeshStandardMaterial({ map: makeConcreteTexture(4, 4), roughness: 0.92, metalness: 0.03 })
  )
  apron.rotation.x = -Math.PI / 2
  apron.position.y = 0.006
  g.add(apron)
  const curb = new THREE.Mesh(
    new THREE.TorusGeometry(5.0, 0.06, 6, 64),
    new THREE.MeshStandardMaterial({ color: 0x555a5e, roughness: 0.85, metalness: 0.05 })
  )
  curb.rotation.x = Math.PI / 2
  curb.position.y = 0.035
  g.add(curb)

  // 发射区标线（39A）
  const pad = new THREE.Mesh(
    new THREE.CircleGeometry(3.4, 64),
    new THREE.MeshStandardMaterial({ map: makeLaunchPadTexture(), roughness: 0.88, metalness: 0.04 })
  )
  pad.rotation.x = -Math.PI / 2
  pad.position.y = 0.016
  g.add(pad)

  // 发射支架：钢桁架发射台（台面高 0.28，中央留导流口，四周带可收放压紧臂）
  const steel = new THREE.MeshStandardMaterial({ color: 0x6b727a, roughness: 0.45, metalness: 0.65 })
  const steelDark = new THREE.MeshStandardMaterial({ color: 0x3a4046, roughness: 0.5, metalness: 0.6 })
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xd6b23a, roughness: 0.7, metalness: 0.05 })
  const mount = new THREE.Group()
  // 导流槽暗色开口
  const trench = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.03, 1.7), new THREE.MeshStandardMaterial({ color: 0x0d0f10, roughness: 0.95 }))
  trench.position.y = 0.004
  mount.add(trench)
  // 台面：四块钢板围出中央导流口，顶面 y=0.28
  const deckMat = new THREE.MeshStandardMaterial({ color: 0x565e66, roughness: 0.55, metalness: 0.6 })
  for (const [dx, dz, dw, dd] of [
    [0, 0.34, 1.9, 0.32],
    [0, -0.34, 1.9, 0.32],
    [0.675, 0, 0.55, 0.36],
    [-0.675, 0, 0.55, 0.36]
  ] as [number, number, number, number][]) {
    const plate = new THREE.Mesh(new THREE.BoxGeometry(dw, 0.06, dd), deckMat)
    plate.position.set(dx, 0.25, dz)
    mount.add(plate)
  }
  // 台面边框工字梁
  for (const pz of [-0.5, 0.5]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.1, 0.07), steelDark)
    beam.position.set(0, 0.21, pz)
    mount.add(beam)
    const flange = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.025, 0.1), steel)
    flange.position.set(0, 0.275, pz)
    mount.add(flange)
  }
  for (const px of [-0.95, 0.95]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.1, 1.0), steelDark)
    beam.position.set(px, 0.21, 0)
    mount.add(beam)
  }
  // 四角支腿与交叉斜撑
  const legPos: [number, number][] = [[-0.82, -0.4], [0.82, -0.4], [-0.82, 0.4], [0.82, 0.4]]
  for (const [px, pz] of legPos) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.16), steelDark)
    pillar.position.set(px, 0.11, pz)
    mount.add(pillar)
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.28), steel)
    foot.position.set(px, 0.025, pz)
    mount.add(foot)
  }
  for (const pz of [-0.4, 0.4]) {
    const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.9, 6), steelDark)
    brace.rotation.z = Math.PI / 2
    brace.position.set(0, 0.13, pz)
    mount.add(brace)
  }
  for (const px of [-0.82, 0.82]) {
    const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.0, 6), steelDark)
    brace.rotation.x = Math.PI / 2
    brace.position.set(px, 0.13, 0)
    mount.add(brace)
  }
  for (const pz of [-0.51, 0.51]) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.05, 0.025), stripeMat)
    stripe.position.set(0, 0.25, pz)
    mount.add(stripe)
  }
  // 侧面检修爬梯
  for (const lx of [0.6, 0.74]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 5), steelDark)
    rail.position.set(lx, 0.14, 0.56)
    mount.add(rail)
  }
  for (let k = 0; k < 2; k += 1) {
    const rung = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.018, 0.018), steelDark)
    rung.position.set(0.67, 0.07 + k * 0.14, 0.56)
    mount.add(rung)
  }
  // 四个可收放的压紧臂（点火时向下折开）
  const clamps: THREE.Group[] = []
  for (const [px, pz] of [[-0.62, 0.34], [0.62, 0.34], [-0.62, -0.34], [0.62, -0.34]] as [number, number][]) {
    const clamp = new THREE.Group()
    clamp.position.set(px, 0.29, pz)
    clamp.rotation.y = px > 0 ? Math.PI / 2 : -Math.PI / 2
    const hinge = new THREE.Group()
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.16, 10), steel)
    pin.rotation.z = Math.PI / 2
    hinge.add(pin)
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.075, 0.24), steelDark)
    arm.position.set(0, 0.01, -0.13)
    hinge.add(arm)
    const hook = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.055), stripeMat)
    hook.position.set(0, 0.05, -0.24)
    hinge.add(hook)
    clamp.add(hinge)
    mount.add(clamp)
    clamps.push(hinge)
  }
  g.add(mount)

  // 服务塔架：格构式钢塔 + 电梯井 + 检修平台 + 可摆开的双层服务臂 + 顶部避雷针
  const tower = new THREE.Group()
  tower.position.set(-1.75, 0, -0.15)
  const towerHeight = 5.8
  const half = 0.26
  for (const [sx, sz] of [[-half, -half], [half, -half], [-half, half], [half, half]] as [number, number][]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.085, towerHeight, 0.085), steel)
    col.position.set(sx, towerHeight / 2, sz)
    tower.add(col)
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.18), steelDark)
    base.position.set(sx, 0.08, sz)
    tower.add(base)
  }
  // 中央电梯井
  const elevator = new THREE.Mesh(new THREE.BoxGeometry(0.2, towerHeight - 0.2, 0.2), steelDark)
  elevator.position.y = towerHeight / 2
  tower.add(elevator)
  const levels = 9
  const cellH = towerHeight / levels
  const diag = Math.hypot(cellH, half * 2)
  const diagAng = Math.atan2(half * 2, cellH)
  for (let i = 1; i <= levels; i += 1) {
    const y = cellH * i
    for (const sz of [-half, half]) {
      const ring = new THREE.Mesh(new THREE.BoxGeometry(half * 2, 0.05, 0.05), steelDark)
      ring.position.set(0, y, sz)
      tower.add(ring)
    }
    for (const sx of [-half, half]) {
      const ring = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, half * 2), steelDark)
      ring.position.set(sx, y, 0)
      tower.add(ring)
    }
    const yMid = y - cellH / 2
    for (const sz of [-half, half]) {
      for (const dir of [-1, 1]) {
        const brace = new THREE.Mesh(new THREE.BoxGeometry(0.032, diag, 0.032), steelDark)
        brace.position.set(0, yMid, sz)
        brace.rotation.z = dir * diagAng
        tower.add(brace)
      }
    }
    for (const sx of [-half, half]) {
      for (const dir of [-1, 1]) {
        const brace = new THREE.Mesh(new THREE.BoxGeometry(0.032, diag, 0.032), steelDark)
        brace.position.set(sx, yMid, 0)
        brace.rotation.x = dir * diagAng
        tower.add(brace)
      }
    }
  }
  // 两层检修平台与栏杆
  for (const py of [2.9, 4.75]) {
    const platform = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.05, 0.85), steelDark)
    platform.position.set(0.1, py, 0)
    tower.add(platform)
    for (const rz of [-0.4, 0.4]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.025, 0.025), steel)
      rail.position.set(0.1, py + 0.28, rz)
      tower.add(rail)
    }
    for (const rx of [-0.34, 0.56]) {
      for (const rz of [-0.4, 0.4]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.3, 0.028), steel)
        post.position.set(rx, py + 0.15, rz)
        tower.add(post)
      }
    }
  }
  // 背面爬梯与供水管
  for (const lx of [-0.36, -0.24]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, towerHeight - 0.4, 5), steelDark)
    rail.position.set(lx, towerHeight / 2, -half - 0.03)
    tower.add(rail)
  }
  for (let k = 0; k < 16; k += 1) {
    const rung = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.016, 0.016), steelDark)
    rung.position.set(-0.3, 0.35 + k * 0.34, -half - 0.03)
    tower.add(rung)
  }
  const waterPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, towerHeight - 0.2, 8), steel)
  waterPipe.position.set(half + 0.04, towerHeight / 2, 0.16)
  tower.add(waterPipe)
  // 可摆开的双层服务臂
  const arms: THREE.Group[] = []
  const armDefs: { y: number; len: number; thick: number }[] = [
    { y: 4.65, len: 0.88, thick: 0.11 },
    { y: 2.75, len: 0.78, thick: 0.09 }
  ]
  for (const def of armDefs) {
    const pivot = new THREE.Group()
    pivot.position.set(half, def.y, 0)
    const mainArm = new THREE.Mesh(new THREE.BoxGeometry(def.len, def.thick, 0.24), steel)
    mainArm.position.set(def.len / 2, 0, 0)
    pivot.add(mainArm)
    const lowerChord = new THREE.Mesh(new THREE.BoxGeometry(def.len * 0.8, 0.04, 0.16), steelDark)
    lowerChord.position.set(def.len * 0.42, -def.thick * 0.75, 0)
    pivot.add(lowerChord)
    for (let k = 0; k < 4; k += 1) {
      const link = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.16, 0.03), steelDark)
      link.position.set(def.len * (0.16 + k * 0.19), -def.thick * 0.4, 0)
      link.rotation.z = 0.55
      pivot.add(link)
    }
    const coupling = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.34, 0.34), steelDark)
    coupling.position.set(def.len + 0.08, -0.02, 0)
    pivot.add(coupling)
    const couplingStripe = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.07, 0.35), stripeMat)
    couplingStripe.position.set(def.len + 0.08, 0.05, 0)
    pivot.add(couplingStripe)
    for (const cz of [-0.08, 0.08]) {
      const hose = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, def.len, 6), steelDark)
      hose.rotation.z = Math.PI / 2
      hose.position.set(def.len / 2, -def.thick * 0.45, cz)
      pivot.add(hose)
    }
    tower.add(pivot)
    arms.push(pivot)
  }
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.55, 8), steel)
  mast.position.y = towerHeight + 0.27
  tower.add(mast)
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff5a3c }))
  beacon.position.y = towerHeight + 0.57
  tower.add(beacon)
  g.add(tower)

  // 避雷塔
  const lightningMat = new THREE.MeshStandardMaterial({ color: 0x7b828a, roughness: 0.45, metalness: 0.6 })
  for (const [lx, lz, lh] of [[-3.9, -2.4, 5.4], [3.9, -2.4, 5.4], [0, 4.2, 5.2]] as [number, number, number][]) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, lh, 8), lightningMat)
    m.position.set(lx, lh / 2, lz)
    g.add(m)
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff6a4a }))
    tip.position.set(lx, lh + 0.04, lz)
    g.add(tip)
  }

  // 泛光灯
  const metal = new THREE.MeshStandardMaterial({ color: 0x4a5158, roughness: 0.5, metalness: 0.55 })
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff3d0 })
  const glowMat = new THREE.SpriteMaterial({
    map: glow,
    color: 0xffe1a8,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  })
  const blockMat = new THREE.MeshStandardMaterial({ map: makeConcreteTexture(1, 1), roughness: 0.92, metalness: 0.03 })
  for (const [tx, tz] of [[-4.4, 2.9], [4.4, 2.9], [-4.6, -2.9], [4.6, -2.9]] as [number, number][]) {
    const lightTower = buildLightTower(glow, blockMat, metal, lampMat, glowMat)
    lightTower.position.set(tx, 0, tz)
    lightTower.rotation.y = Math.atan2(-tx, -tz) + Math.PI
    g.add(lightTower)
  }
  // 发射坪前方两侧的单臂路灯
  for (const sx of [-1, 1]) {
    const lamp = buildStreetLamp(glow, metal, lampMat, glowMat)
    lamp.position.set(sx * 4.4, 0, 4.1)
    lamp.rotation.y = sx > 0 ? Math.PI : 0
    g.add(lamp)
  }
  for (const [lx, ly, lz] of [[0, 2.4, 3.6], [-2.6, 2.3, -2.6]] as [number, number, number][]) {
    const light = new THREE.PointLight(0xffd7a6, 5, 11, 1.7)
    light.position.set(lx, ly, lz)
    g.add(light)
  }
  addGroundScatter(g, (x, z) => {
    if (Math.hypot(x, z) < 6.4) return true
    if (Math.hypot(x + 4.9, z + 3.6) < 3.6) return true
    if (Math.hypot(x - 4.6, z + 2.9) < 1.1) return true
    return Math.abs(z + 5.6) < 0.5 && Math.abs(x) < 7.6
  })

  // 保障基地建筑群
  const complex = buildBaseComplex(glow, metal, blockMat)
  complex.position.set(-4.9, 0, -3.6)
  complex.rotation.y = 0.35
  g.add(complex)

  // 液氧/煤油储罐区
  buildTankFarm(g, [[4.3, -3.2], [4.9, -2.6]], metal, blockMat)

  // 围栏：中间留出道路缺口，带混凝土墩与顶部刺丝横杆
  const postMat = new THREE.MeshStandardMaterial({ color: 0x4c535a, roughness: 0.7, metalness: 0.4 })
  const fenceWidth = 14
  const gap = 1.65
  const posts = Math.round(fenceWidth / 1.1)
  for (let i = 0; i <= posts; i += 1) {
    const x = -fenceWidth / 2 + (fenceWidth * i) / posts
    if (Math.abs(x) < gap) continue
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.64, 0.045), postMat)
    post.position.set(x, 0.32, -5.6)
    g.add(post)
    const footing = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.06, 0.13), blockMat)
    footing.position.set(x, 0.03, -5.6)
    g.add(footing)
    const barb = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 0.14), postMat)
    barb.position.set(x, 0.66, -5.65)
    barb.rotation.x = -0.65
    g.add(barb)
  }
  const railWidth = fenceWidth / 2 - gap
  for (const h of [0.28, 0.52, 0.61]) {
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(railWidth, 0.02, 0.02), postMat)
      rail.position.set(side * (gap + railWidth / 2), h, -5.6)
      g.add(rail)
    }
  }
  return { tower, arms, clamps }
}

interface SmokeField {
  group: THREE.Group
  update: (age: number) => void
}

function createSmokeField(count: number, color: number, spread: number, glow: THREE.Texture): SmokeField {
  const group = new THREE.Group()
  group.visible = false
  const particles: { sprite: THREE.Sprite; angle: number; speed: number; rise: number; size: number; delay: number }[] = []
  for (let i = 0; i < count; i += 1) {
    const mat = new THREE.SpriteMaterial({
      map: glow,
      color,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.NormalBlending
    })
    const sprite = new THREE.Sprite(mat)
    group.add(sprite)
    particles.push({
      sprite,
      angle: (i / count) * Math.PI * 2 + Math.random() * 0.5,
      speed: spread * (0.55 + Math.random() * 0.75),
      rise: 0.5 + Math.random() * 1.4,
      size: 0.9 + Math.random() * 1.5,
      delay: Math.random() * 0.55
    })
  }
  return {
    group,
    update(age: number) {
      if (age < 0) {
        group.visible = false
        return
      }
      group.visible = true
      for (const p of particles) {
        const life = clamp01((age - p.delay) / 3.4)
        if (life <= 0) {
          p.sprite.visible = false
          continue
        }
        p.sprite.visible = true
        const r = p.speed * (0.3 + life * 1.5)
        p.sprite.position.set(Math.cos(p.angle) * r, 0.15 + life * p.rise, Math.sin(p.angle) * r)
        const s = p.size * (0.55 + life * 1.7)
        p.sprite.scale.set(s, s, 1)
        ;(p.sprite.material as THREE.SpriteMaterial).opacity = Math.max(0, (1 - life) * 0.42)
      }
    }
  }
}

function makePlumeSprite(color: number, glow: THREE.Texture): THREE.Sprite {
  const mat = new THREE.SpriteMaterial({
    map: glow,
    color,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  })
  const sprite = new THREE.Sprite(mat)
  sprite.center.set(0.5, 0.95)
  return sprite
}

function makeEnvironmentTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 256
  const ctx = canvas.getContext('2d')!
  const grad = ctx.createLinearGradient(0, 0, 0, 256)
  grad.addColorStop(0, '#0a1220')
  grad.addColorStop(0.42, '#34557d')
  grad.addColorStop(0.5, '#c7d6e4')
  grad.addColorStop(0.58, '#4d3b2c')
  grad.addColorStop(1, '#120d0b')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 512, 256)
  const warm = ctx.createRadialGradient(380, 128, 0, 380, 128, 90)
  warm.addColorStop(0, 'rgba(255,236,208,0.95)')
  warm.addColorStop(1, 'rgba(255,236,208,0)')
  ctx.fillStyle = warm
  ctx.fillRect(0, 0, 512, 256)
  const tex = new THREE.CanvasTexture(canvas)
  tex.mapping = THREE.EquirectangularReflectionMapping
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function hideExceptSubtree(root: THREE.Object3D, target: THREE.Object3D | null) {
  if (!target) return
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return
    let p: THREE.Object3D | null = obj
    let inside = false
    while (p) {
      if (p === target) {
        inside = true
        break
      }
      p = p.parent
    }
    if (!inside) obj.visible = false
  })
}

/** GLTFLoader 会把节点名里的空格清洗成下划线，匹配前统一还原 */
function findByNamePrefix(root: THREE.Object3D, prefix: string): THREE.Object3D | null {
  const normalizedPrefix = prefix.replace(/_/g, ' ')
  let found: THREE.Object3D | null = null
  root.traverse((obj) => {
    if (found || !obj.name) return
    if (obj.name.replace(/_/g, ' ').startsWith(normalizedPrefix)) found = obj
  })
  return found
}

/** 给重型猎鹰侧助推器补上可收放的着陆腿（模型本体没有独立腿节点） */
function addBoosterLegs(booster: THREE.Object3D, out: THREE.Group[]) {
  const legMat = new THREE.MeshStandardMaterial({ color: 0xd9d9d3, roughness: 0.5, metalness: 0.25 })
  const jointMat = new THREE.MeshStandardMaterial({ color: 0x2c3036, roughness: 0.55, metalness: 0.55 })
  const hingeRadius = 1.42
  const hingeY = -10.5
  const legLength = 5.6
  const legGeo = new THREE.CylinderGeometry(0.2, 0.34, legLength, 8)
  const padGeo = new THREE.CylinderGeometry(0.46, 0.54, 0.22, 12)
  const knuckleGeo = new THREE.SphereGeometry(0.42, 10, 8)
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4
    const mount = new THREE.Group()
    mount.position.set(Math.cos(a) * hingeRadius, hingeY, Math.sin(a) * hingeRadius)
    mount.rotation.y = -a
    booster.add(mount)
    const pivot = new THREE.Group()
    mount.add(pivot)
    const strut = new THREE.Mesh(legGeo, legMat)
    strut.position.y = legLength / 2
    pivot.add(strut)
    const foot = new THREE.Mesh(padGeo, jointMat)
    foot.position.y = legLength
    pivot.add(foot)
    const knuckle = new THREE.Mesh(knuckleGeo, jointMat)
    pivot.add(knuckle)
    out.push(pivot)
  }
}

export class SpaceXMomentsScene implements SceneRuntime {
  readonly cameraGoal = V3(6.8, 4.6, 9.5)
  readonly lookGoal = V3(1.1, 3.2, 0)
  readonly ready: Promise<void>

  private scene: THREE.Scene
  private root = new THREE.Group()
  private glow = makeGlowTexture()
  private envTex = makeEnvironmentTexture()
  private phase: MomentsActId = 'recovery'
  private elapsed = 0
  private disposed = false

  private earth: ReturnType<typeof createGlobeEarth> | null = null
  private renderer: THREE.WebGLRenderer | null = null
  private warmTarget: THREE.WebGLRenderTarget | null = null
  private warmCamera: THREE.PerspectiveCamera | null = null
  private mars: ReturnType<typeof createMarsGlobe> | null = null
  private recoveryGroup = new THREE.Group()
  private heavyGroup = new THREE.Group()
  private starmanGroup = new THREE.Group()
  private starlinkGroup = new THREE.Group()
  private starmindGroup = new THREE.Group()
  private marsGroup = new THREE.Group()

  private falconScene: THREE.Group | null = null
  private heavyScene: THREE.Group | null = null
  private carScene: THREE.Group | null = null
  private driverScene: THREE.Group | null = null
  private starlinkScene: THREE.Group | null = null
  private marsBaseScene: THREE.Group | null = null

  // 第 1 幕状态
  private rocketPivot = new THREE.Group()
  private recoveryPlume: THREE.Sprite | null = null
  private recoveryPlumeCore: THREE.Sprite | null = null
  private recoverySmoke: SmokeField | null = null
  private recoveryLight: THREE.PointLight | null = null
  private recoveryLegs: { node: THREE.Object3D; baseQuat: THREE.Quaternion }[] = []

  // 第 2 幕状态
  private heavyLaunchSite = new THREE.Group()
  private heavyLandingSite = new THREE.Group()
  private heavyLaunchTower: THREE.Group | null = null
  private heavyLaunchArms: THREE.Group[] = []
  private heavyLaunchClamps: THREE.Group[] = []
  private heavyCenterTruss: THREE.Object3D[] = []
  private stackFrame = new THREE.Group()
  private boosterLeft: THREE.Object3D | null = null
  private boosterRight: THREE.Object3D | null = null
  private boosterLeftStart = V3(0, 0, 0)
  private boosterRightStart = V3(0, 0, 0)
  private boosterLeftTarget = V3(0, 0, 0)
  private boosterRightTarget = V3(0, 0, 0)
  private heavyPlumes: { sprite: THREE.Sprite; anchor: () => THREE.Vector3 }[] = []
  private heavyLaunchSmoke: SmokeField | null = null
  private heavyLandSmokeL: SmokeField | null = null
  private heavyLandSmokeR: SmokeField | null = null
  private heavyLegs: THREE.Group[] = []

  // 第 3 幕状态
  private starmanRig = new THREE.Group()
  private smallMars: THREE.Mesh | null = null

  // 第 4 幕状态
  private satInstanced: { mesh: THREE.InstancedMesh; base: THREE.Matrix4 }[] = []
  private satCount = 100
  private orbitLines: THREE.Line[] = []
  private satData: { k: number; j: number; theta0: number; radius: number }[] = []
  private satMatrixDummy = new THREE.Object3D()

  // 第 5 幕状态
  private starmindRoot = new THREE.Group()
  private starmindSats: THREE.Group[] = []
  private starmindSwarm: THREE.InstancedMesh[] = []
  private starmindSwarmData: { x: number; y: number; order: number }[] = []
  private starmindSwarmAppear: number[] = []
  private starmindDummy = new THREE.Object3D()

  // 第 6 幕状态
  private marsBase = new THREE.Group()
  private marsBasePos = V3(0, 0, 0)
  private marsNormal = V3(0, 1, 0)
  private marsRight = V3(1, 0, 0)
  private marsFront = V3(0, 0, 1)

  constructor(scene: THREE.Scene) {
    this.scene = scene
    this.scene.environment = this.envTex
    this.scene.environmentIntensity = 0.72
    this.root.add(
      this.recoveryGroup,
      this.heavyGroup,
      this.starmanGroup,
      this.starlinkGroup,
      this.starmindGroup,
      this.marsGroup
    )
    this.scene.add(this.root)
    this.ready = this.setup()
    this.setPhase('recovery')
  }

  attachRenderer(renderer: THREE.WebGLRenderer): void {
    this.renderer = renderer
  }

  /**
   * 在后台把即将出现的模型离屏渲染一帧：提前编译着色器并上传贴图/几何缓冲，
   * 避免分镜切换、模型真正露出时出现首帧卡顿。
   */
  private warmupGroup(group: THREE.Object3D): void {
    const renderer = this.renderer
    if (!renderer || this.disposed || !group.parent) return
    const prevVisible = group.visible
    group.visible = true
    group.updateMatrixWorld(true)
    const box = new THREE.Box3().setFromObject(group)
    if (box.isEmpty()) {
      group.visible = prevVisible
      return
    }
    const center = box.getCenter(new THREE.Vector3())
    const radius = Math.max(box.getSize(new THREE.Vector3()).length() * 0.5, 0.01)
    if (!this.warmTarget) this.warmTarget = new THREE.WebGLRenderTarget(64, 64)
    if (!this.warmCamera) this.warmCamera = new THREE.PerspectiveCamera(35, 1, 0.01, 2000)
    const camera = this.warmCamera
    camera.position.copy(center).add(new THREE.Vector3(0.45, 0.35, 1).normalize().multiplyScalar((radius / Math.tan(THREE.MathUtils.degToRad(17.5))) * 1.35))
    camera.lookAt(center)
    camera.updateMatrixWorld(true)
    try {
      // 先按画布参数编译着色器，并显式上传模型/地球用到的全部贴图
      const previousTarget = renderer.getRenderTarget()
      renderer.setRenderTarget(null)
      renderer.compile(this.scene, camera)
      const textureKeys = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap', 'alphaMap', 'specularMap', 'clearcoatMap', 'clearcoatNormalMap', 'clearcoatRoughnessMap', 'transmissionMap', 'sheenColorMap', 'sheenRoughnessMap', 'thicknessMap']
      group.traverse((object) => {
        const mesh = object as THREE.Mesh
        if (!mesh.isMesh) return
        const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
        for (const material of materials) {
          const record = material as unknown as Record<string, unknown>
          for (const key of textureKeys) {
            const value = record[key] as THREE.Texture | undefined
            if (value?.isTexture) renderer.initTexture(value)
          }
          const uniforms = (material as THREE.ShaderMaterial).uniforms
          if (uniforms) {
            for (const uniform of Object.values(uniforms)) {
              const value = uniform?.value as THREE.Texture | undefined
              if (value?.isTexture) renderer.initTexture(value)
            }
          }
        }
      })
      // 离屏渲染一帧，上传几何缓冲并缓存渲染状态
      ;(this.warmTarget as unknown as { isXRRenderTarget?: boolean }).isXRRenderTarget = true
      this.warmTarget.texture.colorSpace = renderer.outputColorSpace
      renderer.setRenderTarget(this.warmTarget)
      renderer.render(this.scene, camera)
      renderer.setRenderTarget(previousTarget)
    } catch {
      renderer.setRenderTarget(null)
    }
    group.visible = prevVisible
  }

  private ensureEarth(): ReturnType<typeof createGlobeEarth> {
    if (!this.earth) {
      this.earth = createGlobeEarth(1)
      this.earth.root.visible = false
      this.root.add(this.earth.root)
    }
    return this.earth
  }

  /** 只等待第一幕所需的模型，其余模型在后台按分镜顺序加载，避免进场长时间白屏 */
  private async setup() {
    const falcon = await loadModel('falcon9-spacex.glb')
    if (this.disposed) return
    this.falconScene = falcon
    this.buildRecovery()
    this.buildStarmind()
    const earth = this.ensureEarth()
    this.warmupGroup(this.recoveryGroup)
    this.warmupGroup(this.starmindGroup)
    this.warmupGroup(earth.root)
    // 贴图异步加载完成后再次预热地球，确保首次露出时不再上传贴图
    void earth.ready.then(() => {
      if (!this.disposed) this.warmupGroup(earth.root)
    })
    void this.loadRemainingModels()
  }

  private async loadRemainingModels() {
    const tasks: Array<() => Promise<void>> = [
      async () => {
        this.heavyScene = await loadModel('falcon-heavy-v4.glb')
        if (!this.disposed) {
          this.buildFalconHeavy()
          this.warmupGroup(this.heavyGroup)
        }
      },
      async () => {
        const [car, driver] = await Promise.all([
          loadModel('tesla-roadster-2008.glb'),
          loadModel('starman-driver.glb')
        ])
        if (this.disposed) return
        this.carScene = car
        this.driverScene = driver
        this.buildStarman()
        this.warmupGroup(this.starmanGroup)
      },
      async () => {
        this.starlinkScene = await loadModel('starlink-sat.glb')
        if (!this.disposed) {
          this.buildStarlink()
          this.warmupGroup(this.starlinkGroup)
        }
      },
      async () => {
        this.marsBaseScene = await loadModel('mars-base-camp.glb')
        if (!this.disposed) {
          this.buildMars()
          this.warmupGroup(this.marsGroup)
        }
      }
    ]
    for (const task of tasks) {
      if (this.disposed) return
      try {
        await task()
      } catch (error) {
        console.warn('[spacexMoments] model load failed', error)
      }
    }
  }

  private buildRecovery() {
    const g = this.recoveryGroup
    const barriers = Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8
      return { x: Math.cos(a) * 3.55, z: Math.sin(a) * 3.55, rot: Math.PI / 2 - a }
    })
    buildLandingSite(g, {
      pads: [{ x: 0, z: 0, label: 'LZ-1', radius: 2.7 }],
      apron: { shape: 'circle', radius: 4.05 },
      // 只保留后侧与左侧灯塔，避免前景灯杆遮挡镜头
      towers: [
        [-3.2, -3.2],
        [3.2, -3.2],
        [-3.2, 3.2]
      ],
      streetLamps: false,
      barriers,
      building: { x: -4.95, z: -3.55, rot: 0.4 },
      tanks: [
        [4.15, -3.1],
        [4.72, -2.55]
      ],
      fence: { z: -5.0, width: 13 },
      road: { width: 2.4, length: 42, z: -25 },
      lights: [
        [0, 2.4, 3.8],
        [-2.6, 2.3, -2.6]
      ],
      glow: this.glow
    })

    const gltf = this.falconScene!
    gltf.updateMatrixWorld(true)
    const firstStage = findByNamePrefix(gltf, 'First Stage')
    hideExceptSubtree(gltf, firstStage)
    this.recoveryLegs = []
    gltf.traverse((obj) => {
      const name = obj.name.replace(/_/g, ' ')
      if (/^Landing Leg [1-4]$/.test(name)) {
        this.recoveryLegs.push({ node: obj, baseQuat: obj.quaternion.clone() })
      }
    })
    const target = firstStage ?? gltf
    const box = new THREE.Box3().setFromObject(target)
    const size = box.getSize(new THREE.Vector3())
    const center = box.getCenter(new THREE.Vector3())
    const targetHeight = 4.6
    const s = targetHeight / size.y
    const align = new THREE.Group()
    align.add(gltf)
    align.scale.setScalar(s)
    align.position.set(-center.x * s, -box.min.y * s, -center.z * s)
    this.rocketPivot.add(align)
    g.add(this.rocketPivot)

    const plume = makePlumeSprite(0xffb15a, this.glow)
    plume.scale.set(0.78, 2.4, 1)
    this.recoveryPlume = plume
    this.rocketPivot.add(plume)
    const core = makePlumeSprite(0xbfe2ff, this.glow)
    core.scale.set(0.3, 1.4, 1)
    this.recoveryPlumeCore = core
    this.rocketPivot.add(core)

    const light = new THREE.PointLight(0xff9448, 18, 9, 1.6)
    light.position.set(0, -0.4, 0)
    this.recoveryLight = light
    this.rocketPivot.add(light)

    const smoke = createSmokeField(26, 0xb8b2a8, 2.3, this.glow)
    this.recoverySmoke = smoke
    g.add(smoke.group)
  }

  private buildFalconHeavy() {
    const g = this.heavyGroup
    // 发射场与着陆场分属两个组，按进度切换可见性：起飞在 39A，分离后高空只剩天空，下降时再露出着陆场
    g.add(this.heavyLaunchSite, this.heavyLandingSite)
    const launchRig = buildLaunchSite(this.heavyLaunchSite, this.glow)
    this.heavyLaunchTower = launchRig.tower
    this.heavyLaunchArms = launchRig.arms
    this.heavyLaunchClamps = launchRig.clamps

    const barriers: { x: number; z: number; rot: number }[] = []
    for (const z of [-2.45, 2.45]) {
      for (const x of [-4.2, -2.8, -1.4, 0, 1.4, 2.8, 4.2]) {
        barriers.push({ x, z, rot: 0 })
      }
    }
    buildLandingSite(this.heavyLandingSite, {
      pads: [
        { x: -2.2, z: 0, label: 'LZ-1', radius: 1.55 },
        { x: 2.2, z: 0, label: 'LZ-2', radius: 1.55 }
      ],
      apron: { shape: 'rect', width: 8.8, depth: 4.4 },
      towers: [
        [-4.9, -2.1],
        [4.9, -2.1],
        [-4.9, 2.1],
        [4.9, 2.1],
        [-1.7, -2.75],
        [1.7, -2.75]
      ],
      barriers,
      building: { x: 0, z: -4.35, rot: 0 },
      tanks: [
        [-4.5, -3.5],
        [4.5, -3.5]
      ],
      fence: { z: -5.9, width: 16 },
      road: { width: 2.4, length: 42, z: -26 },
      lights: [
        [-2.2, 2.4, 3.4],
        [2.2, 2.4, 3.4]
      ],
      glow: this.glow
    })

    const gltf = this.heavyScene!
    // 模型根层级的 4 个连接桁架部件：助推器分离后会变成中央芯级底部的一圈“笼子”，分离时隐藏
    this.heavyCenterTruss = []
    for (const name of ['Object_39', 'Object_40', 'Object_41', 'Object_42']) {
      const part = gltf.getObjectByName(name)
      if (part) this.heavyCenterTruss.push(part)
    }
    gltf.updateMatrixWorld(true)
    const rawBox = new THREE.Box3().setFromObject(gltf)
    const rawSize = rawBox.getSize(new THREE.Vector3())
    const rawCenter = rawBox.getCenter(new THREE.Vector3())
    const targetHeight = 6.2
    const s = targetHeight / rawSize.y

    const align = new THREE.Group()
    align.add(gltf)
    align.scale.setScalar(s)
    align.position.set(-rawCenter.x * s, -rawBox.min.y * s, -rawCenter.z * s)
    this.stackFrame.add(align)
    this.stackFrame.rotation.y = Math.PI / 2
    g.add(this.stackFrame)
    g.updateMatrixWorld(true)

    const left = findByNamePrefix(gltf, 'Booster Left')
    const right = findByNamePrefix(gltf, 'Booster Right')
    this.boosterLeft = left
    this.boosterRight = right
    if (left && right) {
      const boxL = new THREE.Box3().setFromObject(left)
      const boxR = new THREE.Box3().setFromObject(right)
      const cL = boxL.getCenter(new THREE.Vector3())
      const cR = boxR.getCenter(new THREE.Vector3())
      // 将侧助推器从整箭层级中提起，保持世界变换，之后独立做分离与着陆
      g.attach(left)
      g.attach(right)
      addBoosterLegs(left, this.heavyLegs)
      addBoosterLegs(right, this.heavyLegs)
      this.boosterLeftStart.copy(left.position)
      this.boosterRightStart.copy(right.position)
      // 各侧助推器落在自己一侧的着陆区，避免两枚助推器航线交叉
      const sideL = cL.x >= 0 ? 1 : -1
      const sideR = cR.x >= 0 ? 1 : -1
      this.boosterLeftTarget.set(
        sideL * 2.2 + (left.position.x - cL.x),
        left.position.y - boxL.min.y,
        left.position.z - cL.z
      )
      const engineL = V3(cL.x - left.position.x, boxL.min.y - left.position.y + 0.05, cL.z - left.position.z)
      const engineR = V3(cR.x - right.position.x, boxR.min.y - right.position.y + 0.05, cR.z - right.position.z)
      this.boosterRightTarget.set(
        sideR * 2.2 + (right.position.x - cR.x),
        right.position.y - boxR.min.y,
        right.position.z - cR.z
      )
      const makePlume = (obj: THREE.Object3D, engine: THREE.Vector3) => {
        const sp = makePlumeSprite(0xffb15a, this.glow)
        sp.scale.set(1.15, 2.6, 1)
        g.add(sp)
        this.heavyPlumes.push({
          sprite: sp,
          anchor: () => obj.position.clone().add(engine)
        })
      }
      makePlume(left, engineL)
      makePlume(right, engineR)
    }
    // 中央芯级尾焰
    const centerPlume = makePlumeSprite(0xffb15a, this.glow)
    centerPlume.scale.set(1.3, 3.0, 1)
    g.add(centerPlume)
    this.heavyPlumes.push({
      sprite: centerPlume,
      anchor: () => V3(0, this.stackFrame.position.y - 0.05, 0)
    })

    this.heavyLaunchSmoke = createSmokeField(24, 0xa9a59c, 2.6, this.glow)
    g.add(this.heavyLaunchSmoke.group)
    this.heavyLandSmokeL = createSmokeField(18, 0xb9b3aa, 1.7, this.glow)
    this.heavyLandSmokeL.group.position.set(-2.2, 0, 0)
    g.add(this.heavyLandSmokeL.group)
    this.heavyLandSmokeR = createSmokeField(18, 0xb9b3aa, 1.7, this.glow)
    this.heavyLandSmokeR.group.position.set(2.2, 0, 0)
    g.add(this.heavyLandSmokeR.group)
  }

  private buildStarman() {
    const g = this.starmanGroup
    const car = this.carScene!
    prepareRoadster(car)
    car.updateMatrixWorld(true)
    const box = new THREE.Box3().setFromObject(car)
    const size = box.getSize(new THREE.Vector3())
    const center = box.getCenter(new THREE.Vector3())
    const s = 3.946 / size.z
    const carFrame = new THREE.Group()
    carFrame.scale.setScalar(s)
    carFrame.position.set(-center.x * s, -box.min.y * s, -center.z * s)
    carFrame.add(car)
    this.starmanRig.add(carFrame)

    const driver = this.driverScene!
    driver.scale.setScalar(0.01)
    driver.position.set(0.295, 0.32 - 84 * 0.01, -0.17 + 2 * 0.01)
    this.starmanRig.add(driver)

    // 远处的火星小点，呼应“越过火星轨道”
    const marsDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.34, 24, 18),
      new THREE.MeshStandardMaterial({ color: 0xb85632, roughness: 0.9, emissive: 0x34140a, emissiveIntensity: 0.35 })
    )
    marsDot.position.set(-5.6, 1.4, -16)
    this.smallMars = marsDot
    g.add(marsDot)
    g.add(this.starmanRig)
  }

  private buildStarlink() {
    const g = this.starlinkGroup
    const root = this.starlinkScene!
    root.updateMatrixWorld(true)
    const box = new THREE.Box3().setFromObject(root)
    const size = box.getSize(new THREE.Vector3())
    const center = box.getCenter(new THREE.Vector3())
    const scale = 0.42 / Math.max(size.x, size.y, size.z)
    const norm = new THREE.Matrix4()
      .makeScale(scale, scale, scale)
      .multiply(new THREE.Matrix4().makeTranslation(-center.x, -center.y, -center.z))
    const invRoot = new THREE.Matrix4().copy(root.matrixWorld).invert()
    root.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return
      const local = new THREE.Matrix4().multiplyMatrices(invRoot, obj.matrixWorld)
      const base = new THREE.Matrix4().multiplyMatrices(norm, local)
      const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material
      const inst = new THREE.InstancedMesh(obj.geometry, mat, this.satCount)
      inst.frustumCulled = false
      inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
      g.add(inst)
      this.satInstanced.push({ mesh: inst, base })
    })

    // 100 颗：6 个轨道面（前 4 个轨道面 17 颗，后 2 个 16 颗）；前 60 颗先从一列展开，其余 40 颗随后逐步出现
    for (let i = 0; i < this.satCount; i += 1) {
      const k = i % 6
      const j = Math.floor(i / 6)
      this.satData.push({
        k,
        j,
        theta0: 0.7 + i * 0.024,
        radius: 7.9 + (k % 3) * 0.36
      })
    }

    // 几条很淡的轨道参考线
    for (let k = 0; k < 3; k += 1) {
      const pts: THREE.Vector3[] = []
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(53 * (Math.PI / 180), (k * Math.PI) / 3, 0, 'YXZ'))
      for (let i = 0; i <= 128; i += 1) {
        const a = (i / 128) * Math.PI * 2
        pts.push(V3(Math.cos(a) * 8.6, 0, Math.sin(a) * 8.6).applyQuaternion(q))
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts)
      const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0x5ea1e6, transparent: true, opacity: 0.14 }))
      g.add(line)
      this.orbitLines.push(line)
    }
  }

  private buildStarmind() {
    const base = buildStarmind()
    this.starmindRoot.add(base)
    this.starmindSats.push(base)
    for (let i = 1; i < 10; i += 1) {
      const clone = base.clone(true)
      this.starmindRoot.add(clone)
      this.starmindSats.push(clone)
    }

    // 41 × 48 的整齐阵列共 1968 颗：中央 5 × 2 的 10 颗用精细模型，其余 1958 颗复用同一套几何做实例化
    const cols = 41
    const rows = 48
    const spacingX = 74
    const spacingY = 28
    const centerC = 20
    const centerR = 23.5
    const cellPos = (c: number, r: number) => V3((c - centerC) * spacingX, (r - centerR) * spacingY, 0)
    const detailedCells = new Set<string>()
    let detailedIndex = 0
    for (let r = 23; r <= 24; r += 1) {
      for (let c = 18; c <= 22; c += 1) {
        detailedCells.add(`${c},${r}`)
        this.starmindSats[detailedIndex].position.copy(cellPos(c, r))
        detailedIndex += 1
      }
    }

    // 按材质合并精细模型的全部部件，实例化阵列与精细模型使用完全相同的几何与材质
    base.updateMatrixWorld(true)
    const invBase = new THREE.Matrix4().copy(base.matrixWorld).invert()
    const byMaterial = new Map<THREE.Material, THREE.BufferGeometry[]>()
    base.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return
      const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material
      const local = new THREE.Matrix4().multiplyMatrices(invBase, obj.matrixWorld)
      const geo = obj.geometry.clone()
      geo.applyMatrix4(local)
      const list = byMaterial.get(mat)
      if (list) list.push(geo)
      else byMaterial.set(mat, [geo])
    })

    const maxDist = Math.hypot(centerC * spacingX, centerR * spacingY)
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        if (detailedCells.has(`${c},${r}`)) continue
        const p = cellPos(c, r)
        this.starmindSwarmData.push({
          x: p.x,
          y: p.y,
          order: Math.min(1, Math.hypot(p.x, p.y) / maxDist)
        })
      }
    }
    const zero = new THREE.Matrix4().makeScale(0, 0, 0)
    for (const [mat, geos] of byMaterial) {
      const merged = mergeGeometries(geos, false)
      for (const geo of geos) geo.dispose()
      if (!merged) continue
      const inst = new THREE.InstancedMesh(merged, mat, this.starmindSwarmData.length)
      inst.frustumCulled = false
      inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
      for (let i = 0; i < this.starmindSwarmData.length; i += 1) inst.setMatrixAt(i, zero)
      inst.instanceMatrix.needsUpdate = true
      this.starmindRoot.add(inst)
      this.starmindSwarm.push(inst)
    }
    this.starmindSwarmAppear = new Array(this.starmindSwarmData.length).fill(-1)
    this.starmindGroup.add(this.starmindRoot)
  }

  private buildMars() {
    const R = 20
    const mars = createMarsGlobe(R)
    this.mars = mars
    this.marsGroup.add(mars.root)

    const n = V3(0.22, 0.42, 0.88).normalize()
    this.marsNormal.copy(n)
    const p = n.clone().multiplyScalar(R)
    this.marsBasePos.copy(p)
    const base = this.marsBase
    base.position.copy(p)
    const q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), n)
    base.quaternion.copy(q)
    this.marsRight.set(1, 0, 0).applyQuaternion(q)
    this.marsFront.set(0, 0, 1).applyQuaternion(q)
    this.marsGroup.add(base)

    // 贴合球面的基地地表
    const rings = 10
    const segs = 40
    const maxR = 1.85
    const posArr: number[] = []
    const colArr: number[] = []
    const idxArr: number[] = []
    for (let r = 0; r <= rings; r += 1) {
      const d = (r / rings) * maxR
      const y = Math.sqrt(Math.max(0, R * R - d * d)) - R + 0.02 + (r === 0 ? 0.01 : 0)
      for (let s = 0; s <= segs; s += 1) {
        const a = (s / segs) * Math.PI * 2
        posArr.push(Math.cos(a) * d, y, Math.sin(a) * d)
        const n1 = Math.sin(a * 5 + r * 0.7) * 0.5 + Math.sin(d * 2.4 + a * 2) * 0.5
        const baseC = new THREE.Color(0xa25a3a).lerp(new THREE.Color(0x7c452d), 0.5 + n1 * 0.5)
        colArr.push(baseC.r, baseC.g, baseC.b)
      }
    }
    for (let r = 0; r < rings; r += 1) {
      for (let s = 0; s < segs; s += 1) {
        const a = r * (segs + 1) + s
        const b = a + 1
        const c = a + segs + 1
        const d = c + 1
        idxArr.push(a, b, c, b, d, c)
      }
    }
    const patchGeo = new THREE.BufferGeometry()
    patchGeo.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3))
    patchGeo.setAttribute('color', new THREE.Float32BufferAttribute(colArr, 3))
    patchGeo.setIndex(idxArr)
    patchGeo.computeVertexNormals()
    // 基地地表边缘做透明渐隐，避免在火星表面呈现生硬的圆斑边界
    const fadeCanvas = document.createElement('canvas')
    fadeCanvas.width = fadeCanvas.height = 256
    const fadeCtx = fadeCanvas.getContext('2d')!
    const fadeGrad = fadeCtx.createRadialGradient(128, 128, 60, 128, 128, 128)
    fadeGrad.addColorStop(0, '#ffffff')
    fadeGrad.addColorStop(0.68, '#ffffff')
    fadeGrad.addColorStop(1, '#000000')
    fadeCtx.fillStyle = fadeGrad
    fadeCtx.fillRect(0, 0, 256, 256)
    const fadeTex = new THREE.CanvasTexture(fadeCanvas)
    const patch = new THREE.Mesh(
      patchGeo,
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 1,
        metalness: 0,
        transparent: true,
        alphaMap: fadeTex,
        depthWrite: false
      })
    )
    base.add(patch)

    // 火星基地模型：隐藏模型自带的大块方形地形，只保留居住舱、塔架、太阳能阵列等建筑
    const gltf = this.marsBaseScene!
    gltf.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material]
      if (obj.name === 'Object_4' || mats.some((m) => m?.name?.startsWith('earth_low'))) {
        obj.visible = false
      }
    })
    gltf.updateMatrixWorld(true)
    const box = new THREE.Box3()
    const tmpBox = new THREE.Box3()
    gltf.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh) || !obj.visible) return
      const geo = obj.geometry
      if (!geo.boundingBox) geo.computeBoundingBox()
      if (!geo.boundingBox) return
      tmpBox.copy(geo.boundingBox).applyMatrix4(obj.matrixWorld)
      box.union(tmpBox)
    })
    const size = box.getSize(new THREE.Vector3())
    const center = box.getCenter(new THREE.Vector3())
    const targetWidth = 2.4
    const s = targetWidth / Math.max(size.x, size.z)
    const frame = new THREE.Group()
    frame.scale.setScalar(s)
    frame.position.set(-center.x * s, -box.min.y * s + 0.025, -center.z * s)
    frame.add(gltf)
    base.add(frame)
  }

  /** 暂停自由观察时的镜头约束：按当前幕的地面、地球与主体模型防止旋转/缩放穿模 */
  getPauseLookLimits(): PauseLookLimits {
    const spheres: PauseLookSphere[] = []
    const addModel = (obj: THREE.Object3D | null | undefined, padding = 1.08) => {
      if (!obj) return
      const sphere = visibleBoundingSphere(obj, padding)
      if (sphere) spheres.push(sphere)
    }
    const addEarth = () => {
      if (!this.earth || !this.earth.root.visible) return
      const center = this.earth.root.getWorldPosition(new THREE.Vector3())
      const scale = this.earth.root.getWorldScale(new THREE.Vector3()).x
      spheres.push({ center, radius: scale * 1.045 + scale * 0.02 })
    }
    let minDistance = 0.4
    let maxDistance = 80
    let minY: number | undefined
    switch (this.phase) {
      case 'recovery':
        minY = 0.12
        addModel(this.rocketPivot)
        minDistance = 0.35
        maxDistance = 40
        break
      case 'falconHeavy':
        minY = 0.12
        addModel(this.stackFrame)
        addModel(this.boosterLeft)
        addModel(this.boosterRight)
        minDistance = 0.5
        maxDistance = 70
        break
      case 'starman':
        addEarth()
        addModel(this.smallMars)
        addModel(this.starmanRig)
        minDistance = 0.4
        maxDistance = 80
        break
      case 'starlink':
        addEarth()
        minDistance = 2
        maxDistance = 120
        break
      case 'starmind':
        addEarth()
        minDistance = 20
        maxDistance = 12000
        break
      case 'marsBase':
        spheres.push({ center: new THREE.Vector3(0, 0, 0), radius: 20.05 })
        addEarth()
        addModel(this.marsBase, 1.02)
        minDistance = 0.4
        maxDistance = 160
        break
    }
    return { spheres, minDistance, maxDistance, minY }
  }

  setPhase(phase: string) {
    this.phase = (phase in MOMENTS_ACT_MS ? phase : 'recovery') as MomentsActId
    this.elapsed = 0
    this.recoveryGroup.visible = this.phase === 'recovery'
    this.heavyGroup.visible = this.phase === 'falconHeavy'
    this.starmanGroup.visible = this.phase === 'starman'
    this.starlinkGroup.visible = this.phase === 'starlink'
    this.starmindGroup.visible = this.phase === 'starmind'
    this.marsGroup.visible = this.phase === 'marsBase'

    const needsEarth = this.phase === 'starman' || this.phase === 'starlink' || this.phase === 'starmind' || this.phase === 'marsBase'
    if (needsEarth) {
      const earth = this.ensureEarth()
      earth.root.visible = true
      if (this.phase === 'starman') {
        earth.root.position.set(-4.4, -2.2, -12.5)
        earth.root.scale.setScalar(4.6)
        earth.root.rotation.set(0, 0.5, 0.38)
      } else if (this.phase === 'starlink') {
        earth.root.position.set(0, 0, 0)
        earth.root.scale.setScalar(5.5)
        earth.root.rotation.set(0, 0, 0.12)
      } else if (this.phase === 'starmind') {
        earth.root.position.set(24, -168, -330)
        earth.root.scale.setScalar(118)
        earth.root.rotation.set(0, 0.4, 0.2)
      } else {
        earth.root.position.set(-33, 14, -22)
        earth.root.scale.setScalar(4.4)
        earth.root.rotation.set(0, 0.8, 0.18)
      }
    } else if (this.earth) {
      this.earth.root.visible = false
    }
    if (this.phase === 'recovery') this.applyRecovery(0)
    if (this.phase === 'falconHeavy') this.applyHeavy(0)
    if (this.phase === 'starman') this.applyStarman(0)
    if (this.phase === 'starlink') this.applyStarlink(0)
    if (this.phase === 'starmind') this.applyStarmind(0)
    if (this.phase === 'marsBase') this.applyMars(0)
  }

  private applyRecovery(p: number) {
    const t = Math.max(0, this.elapsed)
    const landAt = 0.6
    const descend = clamp01(p / landAt)
    // 着陆后让箭体落在支架上，避免箭体底部和着陆腿穿进停机坪
    const landingLift = 0.28
    const rocketY = lerp(8.4, landingLift, easeOut(descend))
    this.rocketPivot.position.y = rocketY
    this.rocketPivot.rotation.z = Math.sin(t * 1.15) * 0.022 * (1 - descend)
    this.rocketPivot.rotation.x = Math.cos(t * 0.9) * 0.016 * (1 - descend)

    // 着陆腿比原先提前 1 秒展开，展开角度让脚垫刚好落在停机坪表面
    const legDeploy = smooth((p - 0.355) / 0.18)
    const legQuat = new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), -2.0 * legDeploy)
    for (const leg of this.recoveryLegs) {
      leg.node.quaternion.copy(leg.baseQuat).multiply(legQuat)
    }

    const burning = p < landAt
    if (this.recoveryPlume) {
      this.recoveryPlume.visible = burning
      const pulse = 0.85 + Math.sin(t * 28) * 0.12 + Math.sin(t * 11.3) * 0.06
      this.recoveryPlume.scale.set(0.78 * pulse, (2.0 + descend * 0.7) * pulse, 1)
      this.recoveryPlume.material.opacity = 0.55 + descend * 0.4
    }
    if (this.recoveryPlumeCore) {
      this.recoveryPlumeCore.visible = burning
      const pulse = 0.9 + Math.sin(t * 33) * 0.1
      this.recoveryPlumeCore.scale.set(0.3 * pulse, 1.35 * pulse, 1)
    }
    if (this.recoveryLight) this.recoveryLight.intensity = burning ? 16 + Math.sin(t * 24) * 5 : 0

    const smokeAge = (p - landAt) * (MOMENTS_ACT_MS.recovery / 1000)
    this.recoverySmoke?.update(smokeAge)

    sampleCamera(
      [
        { p: 0, pos: [6.4, 6.0, 11.6], look: [0.5, 7.9, 0] },
        { p: 0.22, pos: [5.8, 3.9, 10.2], look: [0.5, 4.3, 0] },
        { p: 0.45, pos: [4.9, 2.5, 7.9], look: [0.55, 2.3, 0] },
        { p: 0.62, pos: [4.5, 2.1, 7.0], look: [0.55, 2.06, 0] },
        { p: 0.8, pos: [4.2, 2.05, 6.6], look: [0.55, 2.0, 0] },
        { p: 1, pos: [3.9, 2.0, 6.2], look: [0.55, 1.95, 0] }
      ],
      p,
      this.cameraGoal,
      this.lookGoal
    )
  }

  private applyHeavy(p: number) {
    const t = Math.max(0, this.elapsed)
    const sep = 0.42
    const landStart = sep
    const landEnd = 0.82
    const ascentHeight = 10.5
    const launchLift = 0.28
    // 起飞阶段只显示 39A 发射场；分离时地面与塔架已完全移出画面，再切到双着陆场
    this.heavyLaunchSite.visible = p < 0.4
    this.heavyLandingSite.visible = p >= 0.56
    // 点火起飞：压紧臂松开、服务臂摆开、塔架后仰让出箭体
    const rigRetract = smooth((p - 0.004) / 0.075)
    const clampRelease = smooth((p - 0.002) / 0.045)
    if (this.heavyLaunchTower) this.heavyLaunchTower.rotation.z = 0.13 * rigRetract
    this.heavyLaunchArms.forEach((arm, index) => {
      arm.rotation.y = (index === 0 ? 1.2 : -1.05) * rigRetract
    })
    for (const clamp of this.heavyLaunchClamps) clamp.rotation.x = -1.05 * clampRelease
    // 助推器分离后隐藏中央芯级底部的连接桁架
    for (const part of this.heavyCenterTruss) part.visible = p < sep
    let ascent = 0
    if (p < sep) {
      ascent = launchLift + ascentHeight * easeIn(p / sep)
      this.stackFrame.position.y = ascent
      if (this.boosterLeft) this.boosterLeft.position.copy(this.boosterLeftStart).add(V3(0, ascent, 0))
      if (this.boosterRight) this.boosterRight.position.copy(this.boosterRightStart).add(V3(0, ascent, 0))
    } else {
      ascent = launchLift + ascentHeight
      this.stackFrame.position.y = ascent + (p - sep) * 32
      const tLand = (p - landStart) / (landEnd - landStart)
      const e = smooth(tLand)
      // 分离后先向两侧略微散开，再折返各自着陆区
      const drift = Math.sin(clamp01(tLand) * Math.PI) * 1.3
      if (this.boosterLeft) {
        this.boosterLeft.position.set(
          lerp(this.boosterLeftStart.x, this.boosterLeftTarget.x, e) + drift * Math.sign(this.boosterLeftStart.x || 1),
          lerp(this.boosterLeftStart.y + ascent, this.boosterLeftTarget.y, e),
          lerp(this.boosterLeftStart.z, this.boosterLeftTarget.z, e)
        )
      }
      if (this.boosterRight) {
        this.boosterRight.position.set(
          lerp(this.boosterRightStart.x, this.boosterRightTarget.x, e) + drift * Math.sign(this.boosterRightStart.x || 1),
          lerp(this.boosterRightStart.y + ascent, this.boosterRightTarget.y, e),
          lerp(this.boosterRightStart.z, this.boosterRightTarget.z, e)
        )
      }
    }

    // 侧助推器着陆腿在触地前展开
    const legDeploy = smooth((p - (landEnd - 0.14)) / 0.11)
    for (const leg of this.heavyLegs) leg.rotation.z = -2.0 * legDeploy

    const liftingOff = p < 0.4
    const landingBurn = p >= sep && p < landEnd
    this.heavyPlumes.forEach((item, index) => {
      // 侧助推器：起飞段与返场着陆段点火；中央芯级持续燃烧直至飞出画面
      const burning = index < 2 ? landingBurn || liftingOff : p < 0.94
      item.sprite.visible = burning
      if (!burning) return
      const pos = item.anchor()
      item.sprite.position.copy(pos)
      const pulse = 0.85 + Math.sin(t * 26 + index) * 0.12
      const grow = index < 2 ? 1 + (1 - clamp01((p - landStart) / (landEnd - landStart))) * 0.12 : 1.15
      item.sprite.scale.set((index < 2 ? 1.0 : 1.25) * grow * pulse, (index < 2 ? 2.2 : 2.8) * pulse, 1)
      ;(item.sprite.material as THREE.SpriteMaterial).opacity = landingBurn && p > landEnd - 0.13 ? 0.4 : 0.88
    })

    // 起飞烟尘 0~0.22，着陆烟尘 landEnd 之后
    const launchAge = p < 0.32 ? p * (MOMENTS_ACT_MS.falconHeavy / 1000) : -1
    this.heavyLaunchSmoke?.update(launchAge)
    const landAge = p >= landEnd ? (p - landEnd) * (MOMENTS_ACT_MS.falconHeavy / 1000) : -1
    this.heavyLandSmokeL?.update(landAge)
    this.heavyLandSmokeR?.update(landAge)

    sampleCamera(
      [
        { p: 0, pos: [5.4, 3.4, 12.8], look: [0.2, 3.5, 0] },
        { p: 0.1, pos: [5.6, 4.2, 13.6], look: [0.15, 4.4, 0] },
        { p: 0.22, pos: [5.8, 6.0, 14.8], look: [0.5, 6.8, 0] },
        { p: 0.33, pos: [5.3, 9.6, 15.8], look: [1.25, 10.8, 0] },
        { p: 0.42, pos: [5.0, 12.8, 15.6], look: [1.45, 14.8, 0] },
        { p: 0.52, pos: [4.6, 8.8, 15.2], look: [1.25, 8.8, 0] },
        { p: 0.68, pos: [3.4, 5.0, 13.2], look: [1.15, 4.6, 0] },
        { p: 0.82, pos: [2.8, 2.9, 11.2], look: [1.15, 2.35, 0] },
        { p: 1, pos: [2.5, 2.6, 10.4], look: [1.15, 2.2, 0] }
      ],
      p,
      this.cameraGoal,
      this.lookGoal
    )
  }

  private applyStarman(p: number) {
    const t = Math.max(0, this.elapsed)
    this.starmanRig.position.y = Math.sin(t * 0.35) * 0.025
    this.starmanRig.rotation.z = Math.sin(t * 0.22) * 0.012
    if (this.smallMars) this.smallMars.position.x = -5.6 + Math.sin(t * 0.05) * 0.12
    const center = V3(0.3, 0.64, -0.05)
    // 原第 3 秒（24 秒幕）起以 Starman 与 Roadster 为中心环绕；整体加速 20% 后按比例对应 2.4 秒
    const orbitStart = 3 / 24
    if (p < orbitStart) {
      sampleCamera(
        [
          { p: 0, pos: [3.4, 1.46, 3.5], look: [0.42, 0.64, -0.06] },
          { p: 0.06, pos: [3.25, 1.43, 3.35], look: [0.38, 0.64, -0.06] },
          { p: orbitStart, pos: [3.0, 1.42, 3.12], look: [0.3, 0.64, -0.05] }
        ],
        p,
        this.cameraGoal,
        this.lookGoal
      )
      return
    }
    // 末端以 Starman 与 Roadster 为中心环绕
    const k = smooth((p - orbitStart) / (1 - orbitStart))
    const theta = 0.705 - k * 1.15
    const radius = 4.16
    this.cameraGoal.set(
      center.x + Math.sin(theta) * radius,
      center.y + 0.78,
      center.z + Math.cos(theta) * radius
    )
    this.lookGoal.copy(center)
  }

  private applyStarlink(p: number) {
    const t = Math.max(0, this.elapsed)
    const orbitSpeed = 0.12
    const qInit = new THREE.Quaternion().setFromEuler(new THREE.Euler((53 * Math.PI) / 180, 0, 0, 'YXZ'))
    const dummy = this.satMatrixDummy
    const totalByPlane = [17, 17, 17, 17, 16, 16]
    for (let i = 0; i < this.satCount; i += 1) {
      const d = this.satData[i]
      const k = d.k
      const j = d.j
      const total = totalByPlane[k]
      const qFinal = new THREE.Quaternion().setFromEuler(
        new THREE.Euler((53 * Math.PI) / 180, (k * Math.PI) / 3, 0, 'YXZ')
      )
      const thetaFinal = j * ((Math.PI * 2) / total) + k * 0.42 + t * orbitSpeed
      let qPlane: THREE.Quaternion
      let theta: number
      let radius: number
      let scale = 1
      if (i < 60) {
        // 首批 60 颗从一列展开到 6 个轨道面
        const e = smooth((p - (0.1 + (i % 10) * 0.006)) / 0.6)
        qPlane = qInit.clone().slerp(qFinal, e)
        theta = lerp(d.theta0 + t * orbitSpeed, thetaFinal, e)
        radius = lerp(7.05, d.radius, e)
      } else {
        // 后续 40 颗在阵列铺开后逐步出现，在轨总数增至 100 颗
        const appear = smooth((p - (0.6 + (i - 60) * 0.004)) / 0.12)
        qPlane = qFinal
        theta = thetaFinal
        radius = lerp(7.2, d.radius, appear)
        scale = appear
      }
      const pos = V3(Math.cos(theta) * radius, 0, Math.sin(theta) * radius).applyQuaternion(qPlane)
      const tan = V3(-Math.sin(theta), 0, Math.cos(theta)).applyQuaternion(qPlane).normalize()
      const normal = V3(0, 1, 0).applyQuaternion(qPlane).normalize()
      const side = new THREE.Vector3().crossVectors(tan, normal).normalize()
      const basis = new THREE.Matrix4().makeBasis(tan, normal, side)
      dummy.position.copy(pos)
      dummy.quaternion.setFromRotationMatrix(basis)
      dummy.scale.setScalar(scale)
      dummy.updateMatrix()
      for (const item of this.satInstanced) {
        const m = new THREE.Matrix4().multiplyMatrices(dummy.matrix, item.base)
        item.mesh.setMatrixAt(i, m)
      }
    }
    for (const item of this.satInstanced) item.mesh.instanceMatrix.needsUpdate = true
    for (const line of this.orbitLines) line.rotation.y = t * 0.01
    sampleCamera(
      [
        { p: 0, pos: [0.8, 1.6, 12.6], look: [0.4, 0.25, 0] },
        { p: 0.5, pos: [1.4, 2.1, 14.8], look: [0.35, 0.15, 0] },
        { p: 1, pos: [2.0, 2.7, 17.6], look: [0.3, 0.05, 0] }
      ],
      p,
      this.cameraGoal,
      this.lookGoal
    )
  }

  private applyStarmind(p: number) {
    const t = Math.max(0, this.elapsed)
    // 其余 1958 颗由中心向外逐步显现，全部位于同一平面、朝向一致，拉远后铺满整个画面直至本幕结束
    const dummy = this.starmindDummy
    let changed = false
    for (let i = 0; i < this.starmindSwarmData.length; i += 1) {
      const d = this.starmindSwarmData[i]
      const appear = smooth((p - (0.32 + d.order * 0.26)) / 0.08)
      if (Math.abs(appear - this.starmindSwarmAppear[i]) < 0.0005) continue
      this.starmindSwarmAppear[i] = appear
      dummy.position.set(d.x, d.y, 0)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.setScalar(appear)
      dummy.updateMatrix()
      for (const inst of this.starmindSwarm) inst.setMatrixAt(i, dummy.matrix)
      changed = true
    }
    if (changed) {
      for (const inst of this.starmindSwarm) inst.instanceMatrix.needsUpdate = true
    }

    const retreat = smooth((p - 0.3) / 0.45)
    this.starmindRoot.position.y = Math.sin(t * 0.2) * 1.2
    this.starmindRoot.rotation.y = lerp(-0.16, 0.1, smooth(p))
    const closePos = V3(8, 8, 126)
    const farPos = V3(26, 70, 1180)
    const pos = closePos.clone().lerp(farPos, retreat)
    pos.x += Math.sin(t * 0.12) * 10 * retreat
    pos.y += Math.sin(t * 0.16) * 6 * retreat
    const look = V3(0, 0, 0).lerp(V3(0, -14, 0), retreat)
    this.cameraGoal.copy(pos)
    this.lookGoal.copy(look)
  }

  private applyMars(p: number) {
    const n = this.marsNormal
    const p0 = this.marsBasePos
    // 近景：从基地侧前方平视并缓慢绕行；后半段拉远到火星与地球同框
    const closeStart = p0.clone().addScaledVector(n, 0.95).addScaledVector(this.marsRight, 1.35).addScaledVector(this.marsFront, 2.45)
    const closeEnd = p0.clone().addScaledVector(n, 1.0).addScaledVector(this.marsRight, -1.15).addScaledVector(this.marsFront, 2.55)
    const closeLook = p0.clone().addScaledVector(n, 0.3)
    const widePos = V3(2.5, 4.2, 68)
    const wideLook = V3(-1.5, 2.4, -2)
    const out = smooth((p - 0.42) / 0.5)
    if (p < 0.45) {
      const w = smooth(p / 0.45)
      this.cameraGoal.copy(closeStart).lerp(closeEnd, w)
      this.lookGoal.copy(closeLook)
    } else {
      this.cameraGoal.copy(closeEnd).lerp(widePos, out)
      this.lookGoal.copy(closeLook).lerp(wideLook, out)
    }
  }

  update(dt: number) {
    if (this.disposed) return
    const delta = Math.min(dt, 0.1)
    this.elapsed += delta
    const totalMs = MOMENTS_ACT_MS[this.phase]
    const p = clamp01(this.elapsed / (totalMs / 1000))
    if (this.earth?.root.visible) {
      this.earth.update(delta, this.phase === 'starmind' ? 0.004 : 0.016)
    }
    if (this.mars && this.phase === 'marsBase') this.mars.update(delta, 0)
    switch (this.phase) {
      case 'recovery':
        this.applyRecovery(p)
        break
      case 'falconHeavy':
        this.applyHeavy(p)
        break
      case 'starman':
        this.applyStarman(p)
        break
      case 'starlink':
        this.applyStarlink(p)
        break
      case 'starmind':
        this.applyStarmind(p)
        break
      case 'marsBase':
        this.applyMars(p)
        break
    }
  }

  dispose() {
    this.disposed = true
    this.warmTarget?.dispose()
    this.warmTarget = null
    this.scene.remove(this.root)
    if (this.scene.environment === this.envTex) this.scene.environment = null
    this.root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry?.dispose()
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material]
        for (const m of mats) {
          (m as THREE.MeshStandardMaterial)?.alphaMap?.dispose()
          m?.dispose()
        }
      } else if (obj instanceof THREE.Sprite) {
        obj.material.dispose()
      } else if (obj instanceof THREE.Line) {
        obj.geometry.dispose()
        ;(obj.material as THREE.Material).dispose()
      }
    })
    this.envTex.dispose()
    this.glow.dispose()
  }
}
