import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { createHoshoModel } from './hosho'

export type PlaneModelKey = 'pby' | 'zero' | 'kate' | 'wildcat' | 'tbd' | 'sbd' | 'val' | 'buffalo' | 'avenger' | 'b17e' | 'b26'
export type MidwayModelKey =
  | 'enterprise' | 'akagi' | 'kaga' | 'yorktown' | 'hiryu' | 'soryu'
  | 'yamato' | 'nagato' | 'haruna' | 'hosho' | 'tone' | 'isuzu' | 'kagero' | 'ryujo'
  | 'hornet' | 'portland' | 'pensacola' | 'neworleans' | 'atlanta' | 'porter'
  | PlaneModelKey

type ShipModelKey = Exclude<MidwayModelKey, PlaneModelKey>
type CarrierKind = 'us' | 'kaga' | 'wt' | 'hosho'

const MODEL_FILES: Record<MidwayModelKey, string> = {
  enterprise: 'enterprise.glb',
  akagi: 'akagi.glb',
  kaga: 'kaga.glb',
  yorktown: 'yorktown.glb',
  hiryu: 'hiryu.glb',
  soryu: 'soryu.glb',
  pby: 'pby5.glb',
  zero: 'zero.glb',
  kate: 'kate.glb',
  wildcat: 'wildcat.glb',
  tbd: 'tbd.glb',
  sbd: 'sbd.glb',
  val: 'val.glb',
  buffalo: 'buffalo.glb',
  avenger: 'avenger.glb',
  b17e: 'b17e.glb',
  b26: 'b26.glb',
  yamato: 'yamato.glb',
  nagato: 'nagato.glb',
  haruna: 'haruna.glb',
  hosho: 'hosho.glb',
  tone: 'tone.glb',
  isuzu: 'isuzu.glb',
  kagero: 'kagero.glb',
  ryujo: 'ryujo.glb',
  hornet: 'hornet.glb',
  portland: 'portland.glb',
  pensacola: 'pensacola.glb',
  neworleans: 'neworleans.glb',
  atlanta: 'atlanta.glb',
  porter: 'porter.glb'
}

/**
 * 展厅高清版模型（位于 models/midway/hd/）。
 * 仅在模型展厅展示时加载；卡片与 3D 场景仍加载同名的场景 LOD（带减面与 1024 贴图）。
 */
const HD_MODEL_FILES: Partial<Record<MidwayModelKey, string>> = {
  akagi: 'akagi.glb',
  hornet: 'hornet.glb'
}

/** 文件改动后递增，避免长期缓存拿到旧模型 */
const MODEL_VERSION = '6'

/**
 * 展示与场景统一尺度：1 单位 ≈ 10 米。
 * 航母 / 战列舰 / 巡洋舰 / 驱逐舰归一到真实舰长，舰载机归一到真实机长，卡片与场景共用同一批模型。
 */
const CARRIERS: Record<ShipModelKey, { length: number; kind: CarrierKind }> = {
  enterprise: { length: 24.6, kind: 'us' },
  yorktown: { length: 25.1, kind: 'us' },
  akagi: { length: 26.0, kind: 'wt' },
  kaga: { length: 24.7, kind: 'kaga' },
  hiryu: { length: 22.8, kind: 'wt' },
  soryu: { length: 22.7, kind: 'wt' },
  // 序幕补充的双方舰队：全部为 Sketchfab 免费下载的 War Thunder / 独立作者模型
  yamato: { length: 26.3, kind: 'wt' },
  nagato: { length: 22.5, kind: 'wt' },
  haruna: { length: 22.2, kind: 'wt' },
  hosho: { length: 16.8, kind: 'hosho' },
  tone: { length: 20.2, kind: 'wt' },
  isuzu: { length: 16.2, kind: 'wt' },
  kagero: { length: 11.85, kind: 'wt' },
  ryujo: { length: 18.0, kind: 'wt' },
  hornet: { length: 25.1, kind: 'wt' },
  portland: { length: 18.6, kind: 'wt' },
  pensacola: { length: 17.85, kind: 'wt' },
  neworleans: { length: 17.9, kind: 'wt' },
  atlanta: { length: 16.5, kind: 'wt' },
  porter: { length: 11.5, kind: 'wt' }
}

/** rotateY：源模型机头不在 +Z 时，先绕 Y 轴旋转（弧度）摆正，再按机长归一 */
const CRAFT: Record<PlaneModelKey, { length: number; rotateY?: number; noFlip?: boolean }> = {
  pby: { length: 1.95 },
  zero: { length: 0.9 },
  // 野猫源模型机头本就在 +Z；尾翼截面比机头宽，自动判定会误翻，固定不翻转
  wildcat: { length: 0.88, noFlip: true },
  sbd: { length: 1.0 },
  kate: { length: 1.0, rotateY: -Math.PI / 2 },
  val: { length: 1.0, rotateY: -Math.PI / 2 },
  tbd: { length: 1.07, rotateY: -Math.PI / 2 },
  // 中途岛岸基航空兵：F2A-3 水牛、TBF-1 复仇者、B-17E 空中堡垒、B-26 掠夺者
  buffalo: { length: 0.81 },
  avenger: { length: 1.22 },
  b17e: { length: 2.27, rotateY: Math.PI / 2, noFlip: true },
  // 新版 B-26G 源模型机身为 Z 轴（翼展 X、机长 Z），无需绕 Y 旋转
  b26: { length: 1.78 }
}

/** 部分模型舰艏方向的自动判定可能受甲板外飘干扰，允许用固定翻转修正 */
const BOW_FLIP: Partial<Record<MidwayModelKey, boolean>> = {
  // kaga: true,
  // soryu: true
}

/** 延迟到浏览器环境再解析 baseURI，避免 Node 自检时访问 document */
function modelBase(): string {
  return new URL(`${import.meta.env.BASE_URL}assets/models/midway/`, document.baseURI).href
}

async function loadRaw(key: MidwayModelKey, hd = false): Promise<THREE.Group> {
  const loader = new GLTFLoader()
  loader.setMeshoptDecoder(MeshoptDecoder)
  const file = hd && HD_MODEL_FILES[key] ? `hd/${HD_MODEL_FILES[key]}` : MODEL_FILES[key]
  const gltf = await loader.loadAsync(`${modelBase()}${file}?v=${MODEL_VERSION}`)
  return gltf.scene
}

function srgb(hex: number): THREE.Color {
  return new THREE.Color(hex)
}

const IJN_GRAY = 0x6f7b7d
const IJN_DECK = 0x8d7350
const US_GRAY = 0x7c8994
const US_DECK = 0xcdb189

/** 凤翔 IJN 涂装色：舰体灰 / 上层建筑灰 / 木甲板 / 水线下舰底红 */
const HOSHO_HULL_GRAY = 0x74807c
const HOSHO_SUPER_GRAY = 0x8a9591
const HOSHO_DECK_WOOD = 0x866b49
const HOSHO_BOTTOM_RED = 0x7a322b

const sharpenedTextures = new WeakSet<THREE.Texture>()

/** 对舰体底色贴图做锐化/轻微对比与颗粒增强；upscale=2 时同步 2x 重采样，近景更清晰 */
function sharpenShipTexture(tex: THREE.Texture, upscale = 1): THREE.Texture {
  if (typeof document === 'undefined' || sharpenedTextures.has(tex)) return tex
  const img = tex.image as (CanvasImageSource & { width?: number; height?: number }) | undefined
  const iw = Number(img && img.width)
  const ih = Number(img && img.height)
  if (!img || !iw || !ih || iw < 32 || ih < 32) return tex
  sharpenedTextures.add(tex)
  const w = Math.min(2048, Math.round(iw * upscale))
  const h = Math.min(2048, Math.round(ih * upscale))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return tex
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, 0, 0, w, h)
  try {
    const frame = ctx.getImageData(0, 0, w, h)
    const data = frame.data
    const copy = new Uint8ClampedArray(data)
    const amount = 0.7
    const contrast = 1.12
    let sumR = 0
    let sumG = 0
    let sumB = 0
    let samples = 0
    for (let y = 1; y < h - 1; y += 1) {
      for (let x = 1; x < w - 1; x += 1) {
        const i = (y * w + x) * 4
        if ((x & 7) === 0 && (y & 7) === 0) {
          sumR += copy[i]
          sumG += copy[i + 1]
          sumB += copy[i + 2]
          samples += 1
        }
        const blotch = Math.sin((x * 0.13 + y * 0.09) * 0.8) * Math.cos((x * 0.06 - y * 0.11) * 1.2)
        const fine = Math.sin((x * 0.47 + y * 0.31) * 1.9)
        const grime = 1 + blotch * 0.055 + fine * 0.022
        for (let c = 0; c < 3; c += 1) {
          const idx = i + c
          const center = copy[idx]
          const sum = copy[idx - 4] + copy[idx + 4] + copy[idx - w * 4] + copy[idx + w * 4]
          let v = center + (amount * (center * 4 - sum)) / 4
          v = (v - 128) * contrast + 128
          v = v * grime + (((x * 13 + y * 7 + c * 5) % 7) - 3) * 0.8
          data[idx] = v
        }
      }
    }
    ctx.putImageData(frame, 0, 0)
    // 低饱和度的舰体钢面：叠加细密钢板接缝与铆钉，提升近景清晰度
    const avgR = samples ? sumR / samples : 128
    const avgG = samples ? sumG / samples : 128
    const avgB = samples ? sumB / samples : 128
    const mx = Math.max(avgR, avgG, avgB)
    const mn = Math.min(avgR, avgG, avgB)
    const sat = mx > 0 ? (mx - mn) / mx : 0
    if (sat < 0.34 && mx > 45) {
      const step = Math.max(64, Math.round(w / 8))
      const seamAlpha = upscale > 1 ? 0.32 : 0.22
      ctx.strokeStyle = 'rgba(22, 26, 30, ' + seamAlpha + ')'
      ctx.fillStyle = 'rgba(22, 26, 30, ' + seamAlpha + ')'
      ctx.lineWidth = Math.max(1.2, w / 760)
      for (let row = 0; row * step < h; row += 1) {
        const y = row * step + (row % 2) * 3
        ctx.beginPath()
        ctx.moveTo(0, y + 0.5)
        ctx.lineTo(w, y + 0.5)
        ctx.stroke()
        const offset = (row % 2) * step * 0.5
        for (let x = offset; x < w; x += step) {
          ctx.beginPath()
          ctx.moveTo(x + 0.5, y)
          ctx.lineTo(x + 0.5, Math.min(h, y + step))
          ctx.stroke()
          for (let ry = y + 5; ry < Math.min(h, y + step); ry += 9) {
            ctx.beginPath()
            ctx.arc(x + 3.5, ry, Math.max(0.8, w / 900), 0, Math.PI * 2)
            ctx.fill()
          }
        }
      }
    }
  } catch {
    return tex
  }
  const next = new THREE.CanvasTexture(canvas)
  next.colorSpace = tex.colorSpace
  next.wrapS = tex.wrapS
  next.wrapT = tex.wrapT
  next.flipY = tex.flipY
  next.offset.copy(tex.offset)
  next.repeat.copy(tex.repeat)
  next.center.copy(tex.center)
  next.rotation = tex.rotation
  next.anisotropy = 8
  next.needsUpdate = true
  return next
}

interface ShipDetailTextures {
  normalMap: THREE.DataTexture
  roughnessMap: THREE.DataTexture
}

let shipDetailCache: ShipDetailTextures | null | undefined

/** 生成可平铺的舰体钢板接缝/铆钉细节法线与粗糙度变化图（运行时 Canvas/DataTexture 生成并缓存） */
function getShipDetailTextures(): ShipDetailTextures | null {
  if (typeof document === 'undefined') return null
  if (shipDetailCache !== undefined) return shipDetailCache
  const size = 256
  const height = new Float32Array(size * size)
  const rough = new Float32Array(size * size)
  const seamH = 64
  const seamV = 128
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const u = x / size
      const v = y / size
      let h = 0.5
      h += Math.sin(u * Math.PI * 2 * 7 + Math.sin(v * Math.PI * 2 * 3) * 1.2) * 0.022
      h += Math.sin(v * Math.PI * 2 * 11 + Math.cos(u * Math.PI * 2 * 4) * 1.1) * 0.018
      h += Math.sin((u + v) * Math.PI * 2 * 9) * 0.012
      const row = Math.floor(y / seamH)
      const dy = (y + 0.5) % seamH
      if (dy < 1.4 || dy > seamH - 1.4) h -= 0.14
      const offset = (row % 2) * (seamV / 2)
      const dx = (x + offset + 0.5) % seamV
      if (dx < 1.3 || dx > seamV - 1.3) h -= 0.1
      const rivetRow = Math.min(Math.abs(dy - 3.2), Math.abs(dy - (seamH - 3.2)))
      const rivetCol = ((x + offset) % 16) - 8
      if (rivetRow < 1.2 && Math.abs(rivetCol) < 1.4) h += 0.06
      height[y * size + x] = h
      rough[y * size + x] = 0.66 + (h - 0.5) * 0.45
    }
  }
  const normalData = new Uint8Array(size * size * 4)
  const roughData = new Uint8Array(size * size * 4)
  const strength = 2.6
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const xl = (x - 1 + size) % size
      const xr = (x + 1) % size
      const yu = (y - 1 + size) % size
      const yd = (y + 1) % size
      const dx = (height[y * size + xr] - height[y * size + xl]) * strength
      const dy = (height[yd * size + x] - height[yu * size + x]) * strength
      const len = Math.sqrt(dx * dx + dy * dy + 1)
      const i = (y * size + x) * 4
      normalData[i] = Math.round(((-dx / len) * 0.5 + 0.5) * 255)
      normalData[i + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255)
      normalData[i + 2] = Math.round(((1 / len) * 0.5 + 0.5) * 255)
      normalData[i + 3] = 255
      const r = Math.max(0, Math.min(1, rough[y * size + x]))
      const g = Math.round(r * 255)
      roughData[i] = g
      roughData[i + 1] = g
      roughData[i + 2] = g
      roughData[i + 3] = 255
    }
  }
  const normalMap = new THREE.DataTexture(normalData, size, size, THREE.RGBAFormat)
  normalMap.wrapS = normalMap.wrapT = THREE.RepeatWrapping
  normalMap.repeat.set(3, 3)
  normalMap.colorSpace = THREE.NoColorSpace
  normalMap.anisotropy = 8
  normalMap.needsUpdate = true
  const roughnessMap = new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat)
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping
  roughnessMap.repeat.set(3, 3)
  roughnessMap.colorSpace = THREE.NoColorSpace
  roughnessMap.anisotropy = 8
  roughnessMap.needsUpdate = true
  shipDetailCache = { normalMap, roughnessMap }
  return shipDetailCache
}

/** 统一提升舰体材质：各向异性过滤 + 钢板细节法线/粗糙度 + 合理的漆面金属度/粗糙度 */
function applyShipDetail(
  std: THREE.MeshStandardMaterial,
  opts: { roughness: number; metalness: number; env: number; normalScale?: number; keepRoughnessMap?: boolean; textureUpscale?: number }
): void {
  if (std.map) {
    if (opts.textureUpscale && opts.textureUpscale > 0) {
      std.map = sharpenShipTexture(std.map, opts.textureUpscale)
    }
    std.map.anisotropy = 8
    std.map.minFilter = THREE.LinearMipmapLinearFilter
    std.map.magFilter = THREE.LinearFilter
    std.map.needsUpdate = true
  }
  std.envMapIntensity = opts.env
  if (std.alphaTest) std.alphaTest = 0.35
  const detail = getShipDetailTextures()
  if (detail) {
    if (!std.normalMap) {
      std.normalMap = detail.normalMap
      std.normalScale.set(opts.normalScale ?? 0.32, opts.normalScale ?? 0.32)
    }
    if (!std.roughnessMap && !opts.keepRoughnessMap) {
      std.roughnessMap = detail.roughnessMap
      std.roughness = 1.0
    } else {
      std.roughness = opts.roughness
    }
    std.metalness = opts.metalness
  } else {
    std.roughness = opts.roughness
    std.metalness = opts.metalness
  }
  std.needsUpdate = true
}

// 仅对近景主角舰做贴图锐化/颗粒增强，避免拖慢场景首次加载
const SHARPEN_KEYS = new Set<ShipModelKey>(['yamato', 'enterprise', 'yorktown'])

/** 3D Warehouse / SketchUp 来源的模型普遍偏白或偏粉，按材质名与明度重新着色 */
function recolorCarrier(root: THREE.Object3D, kind: CarrierKind, key?: ShipModelKey): void {
  const upscale = key === 'yamato' ? 2 : key && SHARPEN_KEYS.has(key) ? 1 : 0
  const seen = new Set<THREE.Material>()
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh
    if (!mesh.isMesh) return
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
    for (const raw of mats) {
      if (!raw || seen.has(raw)) continue
      seen.add(raw)
      const mat = raw as THREE.MeshStandardMaterial
      const name = mat.name || ''
      const std = mat as THREE.MeshStandardMaterial
      if (!('isMeshStandardMaterial' in std)) continue

      if (kind === 'kaga') {
        if (!std.map) {
          const c = std.color
          const max = Math.max(c.r, c.g, c.b)
          const min = Math.min(c.r, c.g, c.b)
          const sat = max > 0 ? (max - min) / max : 0
          if (sat < 0.16 && max > 0.45) {
            // 白色/浅灰船体与上层建筑压暗为涂装灰
            std.color.copy(srgb(IJN_GRAY)).multiplyScalar(0.8 + max * 0.25)
            std.roughness = 0.84
            std.metalness = 0.06
          }
        } else {
          std.roughness = 0.85
          std.metalness = 0.05
        }
        applyShipDetail(std, { roughness: 0.7, metalness: 0.14, env: 0.85, textureUpscale: upscale })
        mat.needsUpdate = true
        continue
      }

      if (kind === 'us') {
        // 约克城 3DW：白壳 → 蓝灰涂装；粉红木甲板加深；红底压暗
        if (name === '<LightGray>' || name === '[0130_Gainsboro]' || name === '<Silver>' || name === '<DimGray>') {
          std.color.copy(srgb(US_GRAY)).multiplyScalar(name === '[0130_Gainsboro]' ? 0.95 : 0.8)
          std.roughness = 0.8
          std.metalness = 0.1
        } else if (name === '<Crimson>') {
          std.color.setHex(0x7c2a25)
          std.roughness = 0.75
          std.metalness = 0.05
        } else if (name === '<DarkKhaki>') {
          std.color.copy(srgb(US_DECK))
          std.roughness = 0.9
          std.metalness = 0.02
        } else if (std.map) {
          // 约克城 3DW 贴图本身偏粉，保留暖木色调；企业号为完整贴图不改色
          if (key === 'yorktown') std.color.copy(srgb(0xdfc7a2))
          else std.color.setHex(0xffffff)
          std.roughness = 0.88
          std.metalness = 0.03
        }
        if (name === '<DarkKhaki>' || name === '<Crimson>') {
          applyShipDetail(std, { roughness: 0.88, metalness: 0.02, env: 0.55, keepRoughnessMap: true, textureUpscale: upscale })
        } else {
          applyShipDetail(std, { roughness: 0.72, metalness: 0.14, env: 0.9, textureUpscale: upscale })
        }
        mat.needsUpdate = true
        continue
      }

      if (kind === 'hosho') {
        // 凤翔的 IJN 涂装由 paintHosho 写入顶点色并叠加甲板贴图，这里保留顶点色并统一材质参数
        std.color.setHex(0xffffff)
        std.roughness = 0.82
        std.metalness = 0.05
        std.envMapIntensity = 0.65
        mat.needsUpdate = true
        continue
      }

      // War Thunder 来源的舰艇：保留原贴图，叠加钢板细节法线/粗糙度与漆面高光
      if (std.map) std.color.setHex(0xffffff)
      applyShipDetail(std, { roughness: 0.68, metalness: 0.16, env: 0.9, normalScale: 0.45, textureUpscale: upscale })
    }
  })
}

/** 生成凤翔飞行甲板贴图：纵向木板纹 + 白色中线 + 艏部日之丸（画布顶部对应舰艏） */
function makeHoshoDeckTexture(planeWidth: number, planeLength: number): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null
  const cw = 512
  const ch = Math.max(256, Math.round((cw * planeLength) / Math.max(1e-6, planeWidth)))
  const canvas = document.createElement('canvas')
  canvas.width = cw
  canvas.height = ch
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  ctx.fillStyle = '#7b6243'
  ctx.fillRect(0, 0, cw, ch)
  const planks = 24
  const pw = cw / planks
  for (let i = 0; i < planks; i += 1) {
    const shade = 0.86 + ((i * 37) % 17) / 100
    ctx.fillStyle = `rgb(${Math.round(128 * shade)}, ${Math.round(102 * shade)}, ${Math.round(70 * shade)})`
    ctx.fillRect(i * pw, 0, pw + 1, ch)
    // 纵向木纹（深浅交替的细条）
    for (let g = 0; g < 4; g += 1) {
      const gx = i * pw + pw * (0.15 + g * 0.22)
      ctx.strokeStyle = g % 2 === 0 ? 'rgba(48, 34, 20, 0.12)' : 'rgba(232, 210, 174, 0.07)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(gx, 0)
      ctx.lineTo(gx + (g % 2 === 0 ? 3 : -3), ch)
      ctx.stroke()
    }
    // 木板纵缝
    ctx.strokeStyle = 'rgba(30, 22, 14, 0.62)'
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.moveTo(i * pw + 0.5, 0)
    ctx.lineTo(i * pw + 0.5, ch)
    ctx.stroke()
    // 错缝拼接的横向板端接缝
    const step = 150 + ((i * 53) % 130)
    ctx.strokeStyle = 'rgba(34, 24, 15, 0.38)'
    ctx.lineWidth = 1
    for (let y = (i * 67) % step; y < ch; y += step) {
      ctx.beginPath()
      ctx.moveTo(i * pw, y + 0.5)
      ctx.lineTo((i + 1) * pw, y + 0.5)
      ctx.stroke()
    }
  }
  // 甲板横向压条 / 分段接缝（每约 1/9 舰长一道）
  ctx.strokeStyle = 'rgba(32, 23, 14, 0.42)'
  ctx.lineWidth = Math.max(1.5, cw * 0.004)
  for (let s = 1; s < 9; s += 1) {
    const y = (ch * s) / 9
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(cw, y)
    ctx.stroke()
  }
  // 甲板边缘轻微压暗
  const edge = ctx.createLinearGradient(0, 0, cw, 0)
  edge.addColorStop(0, 'rgba(24, 17, 10, 0.46)')
  edge.addColorStop(0.05, 'rgba(0, 0, 0, 0)')
  edge.addColorStop(0.95, 'rgba(0, 0, 0, 0)')
  edge.addColorStop(1, 'rgba(24, 17, 10, 0.46)')
  ctx.fillStyle = edge
  ctx.fillRect(0, 0, cw, ch)
  // 白色中线（略做旧）
  ctx.strokeStyle = 'rgba(230, 223, 204, 0.72)'
  ctx.lineWidth = Math.max(2, cw * 0.008)
  ctx.beginPath()
  ctx.moveTo(cw / 2, ch * 0.075)
  ctx.lineTo(cw / 2, ch * 0.925)
  ctx.stroke()
  // 艏部日之丸（带浅色描边）
  const radius = cw * 0.195
  const hy = ch * 0.13
  ctx.beginPath()
  ctx.arc(cw / 2, hy, radius + Math.max(2, cw * 0.012), 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(228, 220, 198, 0.82)'
  ctx.fill()
  ctx.beginPath()
  ctx.arc(cw / 2, hy, radius, 0, Math.PI * 2)
  ctx.fillStyle = '#ad2820'
  ctx.fill()
  // 轻微日晒斑驳（确定性伪随机，避免每次加载外观变化）
  for (let k = 0; k < 420; k += 1) {
    const px = ((k * 197) % cw) + ((k * 13) % 3)
    const py = (k * 733) % ch
    const light = k % 2 === 0
    ctx.fillStyle = light ? 'rgba(255, 244, 222, 0.045)' : 'rgba(38, 28, 18, 0.05)'
    ctx.fillRect(px, py, 2 + (k % 5), 1 + (k % 3))
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

/**
 * 凤翔（kriss50）原模型不含贴图、全部网格合并为单材质：
 * 按 IJN 涂装逐三角写入顶点色（舰体灰、上层建筑灰、木甲板、水线下舰底红），
 * 再在飞行甲板上叠加一片程序化甲板贴图（木纹 / 中线 / 日之丸）。
 */
function paintHosho(root: THREE.Object3D): void {
  root.updateMatrixWorld(true)
  const meshes: THREE.Mesh[] = []
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) meshes.push(obj as THREE.Mesh)
  })
  if (!meshes.length) return

  const pa = new THREE.Vector3()
  const pb = new THREE.Vector3()
  const pc = new THREE.Vector3()
  const e1 = new THREE.Vector3()
  const e2 = new THREE.Vector3()
  const n = new THREE.Vector3()
  const centroid = new THREE.Vector3()
  const box = new THREE.Box3()

  for (const mesh of meshes) {
    const pos = mesh.geometry?.getAttribute('position')
    if (!pos) continue
    for (let i = 0; i < pos.count; i += 1) {
      pa.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld)
      box.expandByPoint(pa)
    }
  }
  if (box.isEmpty()) return
  const size = box.getSize(new THREE.Vector3())
  const height = size.y
  if (height <= 1e-6) return

  const forEachTriangle = (
    mesh: THREE.Mesh,
    cb: (ax: number, ay: number, az: number, bx: number, by: number, bz: number, cx: number, cy: number, cz: number, ny: number) => void
  ): void => {
    const geom = mesh.geometry
    const pos = geom?.getAttribute('position')
    if (!pos) return
    const index = geom.index
    const count = index ? index.count : pos.count
    for (let i = 0; i < count; i += 3) {
      const ia = index ? index.getX(i) : i
      const ib = index ? index.getX(i + 1) : i + 1
      const ic = index ? index.getX(i + 2) : i + 2
      pa.fromBufferAttribute(pos, ia).applyMatrix4(mesh.matrixWorld)
      pb.fromBufferAttribute(pos, ib).applyMatrix4(mesh.matrixWorld)
      pc.fromBufferAttribute(pos, ic).applyMatrix4(mesh.matrixWorld)
      e1.subVectors(pb, pa)
      e2.subVectors(pc, pa)
      n.crossVectors(e1, e2)
      const len = n.length()
      cb(pa.x, pa.y, pa.z, pb.x, pb.y, pb.z, pc.x, pc.y, pc.z, len > 1e-9 ? n.y / len : 0)
    }
  }

  // 1) 找飞行甲板高度：按高度分桶累计朝上水平面的面积，最大的一层即飞行甲板
  const bucket = height * 0.0025
  const buckets = new Map<number, { area: number; ySum: number }>()
  for (const mesh of meshes) {
    forEachTriangle(mesh, (ax, ay, az, bx, by, bz, cx, cy, cz, ny) => {
      if (ny < 0.85) return
      const axx = bx - ax; const ayy = by - ay; const azz = bz - az
      const bxx = cx - ax; const byy = cy - ay; const bzz = cz - az
      const area3 = Math.hypot(ayy * bzz - azz * byy, azz * bxx - axx * bzz, axx * byy - ayy * bxx) / 2
      if (area3 <= 0) return
      const yc = (ay + by + cy) / 3
      const key = Math.round(yc / bucket)
      const rec = buckets.get(key) || { area: 0, ySum: 0 }
      rec.area += area3
      rec.ySum += yc * area3
      buckets.set(key, rec)
    })
  }
  if (!buckets.size) return
  let deckKey = 0
  let bestArea = -1
  for (const [key, rec] of buckets) {
    if (rec.area > bestArea) {
      bestArea = rec.area
      deckKey = key
    }
  }
  const deckRec = buckets.get(deckKey)
  if (!deckRec) return
  const deckY = deckRec.ySum / deckRec.area
  const waterlineY = box.min.y + height * 0.22
  const deckBand = height * 0.0035
  const deckMinX = { v: Infinity }
  const deckMaxX = { v: -Infinity }
  const deckMinZ = { v: Infinity }
  const deckMaxZ = { v: -Infinity }

  const hullColor = srgb(HOSHO_HULL_GRAY)
  const superColor = srgb(HOSHO_SUPER_GRAY)
  const deckColor = srgb(HOSHO_DECK_WOOD)
  const bottomColor = srgb(HOSHO_BOTTOM_RED)

  // 2) 非索引化并逐三角写入顶点色
  for (const mesh of meshes) {
    const oldGeom = mesh.geometry
    const pos = oldGeom?.getAttribute('position')
    if (!pos) continue
    const geom = oldGeom.index ? oldGeom.toNonIndexed() : oldGeom
    const newPos = geom.getAttribute('position')
    const colors = new Float32Array(newPos.count * 3)
    let vOffset = 0
    const triCount = newPos.count / 3
    for (let t = 0; t < triCount; t += 1) {
      const i0 = t * 3
      pa.fromBufferAttribute(newPos, i0).applyMatrix4(mesh.matrixWorld)
      pb.fromBufferAttribute(newPos, i0 + 1).applyMatrix4(mesh.matrixWorld)
      pc.fromBufferAttribute(newPos, i0 + 2).applyMatrix4(mesh.matrixWorld)
      e1.subVectors(pb, pa)
      e2.subVectors(pc, pa)
      n.crossVectors(e1, e2)
      const len = n.length()
      const ny = len > 1e-9 ? n.y / len : 0
      centroid.set((pa.x + pb.x + pc.x) / 3, (pa.y + pb.y + pc.y) / 3, (pa.z + pb.z + pc.z) / 3)
      if (ny > 0.62 && Math.abs(centroid.y - deckY) <= deckBand) {
        if (centroid.x < deckMinX.v) deckMinX.v = centroid.x
        if (centroid.x > deckMaxX.v) deckMaxX.v = centroid.x
        if (centroid.z < deckMinZ.v) deckMinZ.v = centroid.z
        if (centroid.z > deckMaxZ.v) deckMaxZ.v = centroid.z
        colors[vOffset] = deckColor.r; colors[vOffset + 1] = deckColor.g; colors[vOffset + 2] = deckColor.b
        colors[vOffset + 3] = deckColor.r; colors[vOffset + 4] = deckColor.g; colors[vOffset + 5] = deckColor.b
        colors[vOffset + 6] = deckColor.r; colors[vOffset + 7] = deckColor.g; colors[vOffset + 8] = deckColor.b
      } else if (centroid.y > deckY + height * 0.003) {
        colors[vOffset] = superColor.r; colors[vOffset + 1] = superColor.g; colors[vOffset + 2] = superColor.b
        colors[vOffset + 3] = superColor.r; colors[vOffset + 4] = superColor.g; colors[vOffset + 5] = superColor.b
        colors[vOffset + 6] = superColor.r; colors[vOffset + 7] = superColor.g; colors[vOffset + 8] = superColor.b
      } else {
        // 舰体按顶点高度在吃水线处分色：跨线三角面线性过渡，水线保持平直而不出现棋盘格
        const vy = [pa.y, pb.y, pc.y]
        for (let v = 0; v < 3; v += 1) {
          const c = vy[v] < waterlineY ? bottomColor : hullColor
          const o = vOffset + v * 3
          colors[o] = c.r; colors[o + 1] = c.g; colors[o + 2] = c.b
        }
      }
      vOffset += 9
    }
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    geom.computeBoundingBox()
    geom.computeBoundingSphere()
    if (oldGeom.index) {
      mesh.geometry = geom
      oldGeom.dispose()
    }
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
    for (const mat of mats) {
      if (!mat) continue
      const std = mat as THREE.MeshStandardMaterial
      std.vertexColors = true
      std.color.setHex(0xffffff)
      std.roughness = 0.82
      std.metalness = 0.05
      std.envMapIntensity = 0.55
      std.needsUpdate = true
    }
  }

  // 3) 飞行甲板贴图（木纹 + 中线 + 艏部日之丸）
  if (!Number.isFinite(deckMinX.v)) return
  // 舰艏判定与 prepareCarrier 保持一致：水线附近较窄的一端为舰艏
  const hullTop = box.min.y + height * 0.42
  const endSpan = size.z * 0.14
  let plusMin = Infinity
  let plusMax = -Infinity
  let minusMin = Infinity
  let minusMax = -Infinity
  for (const mesh of meshes) {
    const pos = mesh.geometry?.getAttribute('position')
    if (!pos) continue
    const index = mesh.geometry.index
    const count = index ? index.count : pos.count
    for (let i = 0; i < count; i += 3) {
      pa.fromBufferAttribute(pos, index ? index.getX(i) : i).applyMatrix4(mesh.matrixWorld)
      if (pa.y >= hullTop) continue
      if (pa.z > box.max.z - endSpan) { if (pa.x < plusMin) plusMin = pa.x; if (pa.x > plusMax) plusMax = pa.x }
      else if (pa.z < box.min.z + endSpan) { if (pa.x < minusMin) minusMin = pa.x; if (pa.x > minusMax) minusMax = pa.x }
    }
  }
  const plusSpan = plusMax - plusMin
  const minusSpan = minusMax - minusMin
  const bowAtPlusZ = !(minusSpan < plusSpan)

  const rawWidth = deckMaxX.v - deckMinX.v
  const rawLength = deckMaxZ.v - deckMinZ.v
  if (rawWidth <= 0 || rawLength <= 0) return
  const planeWidth = rawWidth * 0.985
  const planeLength = rawLength * 0.99
  const texture = makeHoshoDeckTexture(planeWidth, planeLength)
  if (!texture) return
  const plane = new THREE.PlaneGeometry(planeWidth, planeLength)
  plane.rotateX(-Math.PI / 2)
  if (bowAtPlusZ) plane.rotateY(Math.PI)
  const decalMat = new THREE.MeshStandardMaterial({
    map: texture,
    roughness: 0.9,
    metalness: 0.02,
    envMapIntensity: 0.4,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2
  })
  const decal = new THREE.Mesh(plane, decalMat)
  const worldMatrix = new THREE.Matrix4().makeTranslation(
    (deckMinX.v + deckMaxX.v) / 2,
    deckY + height * 0.0012,
    (deckMinZ.v + deckMaxZ.v) / 2
  )
  decal.matrixAutoUpdate = false
  decal.matrix.copy(root.matrixWorld).invert().multiply(worldMatrix)
  root.add(decal)
  root.updateMatrixWorld(true)
}

/** 采样世界坐标点云，用于自动判断舰艏 / 机头朝向 */
function sampleWorldPoints(root: THREE.Object3D, maxPoints = 16000): THREE.Vector3[] {
  root.updateMatrixWorld(true)
  const points: THREE.Vector3[] = []
  const v = new THREE.Vector3()
  let meshCount = 0
  root.traverse((obj) => { if ((obj as THREE.Mesh).isMesh) meshCount += 1 })
  const perMesh = Math.max(60, Math.floor(maxPoints / Math.max(1, meshCount)))
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh
    if (!mesh.isMesh) return
    const pos = mesh.geometry?.attributes?.position
    if (!pos) return
    const stride = Math.max(1, Math.floor(pos.count / perMesh))
    for (let i = 0; i < pos.count; i += stride) {
      v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld)
      points.push(v.clone())
    }
  })
  return points
}

function getBox(root: THREE.Object3D): THREE.Box3 {
  root.updateMatrixWorld(true)
  return new THREE.Box3().setFromObject(root)
}

function range(values: number[]): number {
  if (values.length === 0) return 0
  let min = Infinity
  let max = -Infinity
  for (const value of values) {
    if (value < min) min = value
    if (value > max) max = value
  }
  return max - min
}

const SURFACE_DETAIL_KEYS = new Set<ShipModelKey>([
  'yamato', 'nagato', 'haruna', 'tone', 'isuzu', 'kagero',
  'portland', 'pensacola', 'neworleans', 'atlanta', 'porter'
])

/**
 * 清理 WT 舰艇减面后残留在桅顶/上层建筑上方的细碎悬空线状网格：
 * 只删除「顶点数很少、且整体位于舰体高度 80% 以上」的孤立连通分量，
 * 不影响与主体相连的桅杆/上层建筑，也不影响航母。
 */
function stripFloatingBits(root: THREE.Group): void {
  root.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(root)
  const H = box.max.y - box.min.y
  if (H <= 0.5) return
  const threshold = box.min.y + H * 0.8
  const v = new THREE.Vector3()
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh
    if (!mesh.isMesh) return
    const geom = mesh.geometry
    const pos = geom.getAttribute('position')
    const index = geom.getIndex()
    if (!pos || !index) return
    const count = pos.count
    const parent = new Int32Array(count)
    for (let i = 0; i < count; i += 1) parent[i] = i
    const find = (x: number): number => {
      let r = x
      while (parent[r] !== r) r = parent[r]
      while (parent[x] !== r) {
        const next = parent[x]
        parent[x] = r
        x = next
      }
      return r
    }
    const union = (a: number, b: number) => {
      const ra = find(a)
      const rb = find(b)
      if (ra !== rb) parent[ra] = rb
    }
    const triCount = Math.floor(index.count / 3)
    for (let t = 0; t < triCount; t += 1) {
      const a = index.getX(t * 3)
      const b = index.getX(t * 3 + 1)
      const c = index.getX(t * 3 + 2)
      union(a, b)
      union(b, c)
    }
    const compMin = new Map<number, number>()
    const compCount = new Map<number, number>()
    for (let i = 0; i < count; i += 1) {
      v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld)
      const r = find(i)
      compMin.set(r, Math.min(compMin.get(r) ?? Infinity, v.y))
      compCount.set(r, (compCount.get(r) ?? 0) + 1)
    }
    const removeRoots = new Set<number>()
    compCount.forEach((n, r) => {
      if (n <= 80 && (compMin.get(r) ?? 0) > threshold) removeRoots.add(r)
    })
    if (!removeRoots.size) return
    const keep: number[] = []
    for (let t = 0; t < triCount; t += 1) {
      const a = index.getX(t * 3)
      const b = index.getX(t * 3 + 1)
      const c = index.getX(t * 3 + 2)
      if (removeRoots.has(find(a))) continue
      keep.push(a, b, c)
    }
    if (!keep.length) {
      mesh.visible = false
      return
    }
    if (keep.length === index.count) return
    geom.setIndex(keep)
    geom.computeBoundingBox()
    geom.computeBoundingSphere()
  })
}

/** 航母归一：舰艏 +Z、舰长固定、吃水线贴近 y=0（约 22% 吃水） */
function prepareCarrier(root: THREE.Object3D, key: keyof typeof CARRIERS): THREE.Group {
  const config = CARRIERS[key]
  if (config.kind === 'hosho') paintHosho(root)
  recolorCarrier(root, config.kind, key)

  const wrap = new THREE.Group()
  wrap.add(root)
  let box = getBox(wrap)
  let size = box.getSize(new THREE.Vector3())
  if (size.x > size.z) {
    wrap.rotation.y = Math.PI / 2
    box = getBox(wrap)
    size = box.getSize(new THREE.Vector3())
  }

  // 舰艏自动判定：船体水线附近，两端中较窄的一端为舰艏；目标舰艏朝 +Z
  const points = sampleWorldPoints(wrap)
  const minZ = box.min.z
  const maxZ = box.max.z
  const hullTop = box.min.y + size.y * 0.42
  const endSpan = 0.14 * size.z
  const plusEnd = range(points.filter((p) => p.z > maxZ - endSpan && p.y < hullTop).map((p) => p.x))
  const minusEnd = range(points.filter((p) => p.z < minZ + endSpan && p.y < hullTop).map((p) => p.x))
  let flip = minusEnd < plusEnd
  if (BOW_FLIP[key] !== undefined) flip = BOW_FLIP[key] as boolean
  if (flip) {
    wrap.rotation.y += Math.PI
    box = getBox(wrap)
    size = box.getSize(new THREE.Vector3())
  }

  const out = new THREE.Group()
  const frame = new THREE.Group()
  frame.add(wrap)
  out.add(frame)
  const s = config.length / size.z
  const center = box.getCenter(new THREE.Vector3())
  frame.scale.setScalar(s)
  frame.position.set(-center.x * s, -box.min.y * s - 0.22 * size.y * s, -center.z * s)
  out.updateMatrixWorld(true)
  if (SURFACE_DETAIL_KEYS.has(key)) stripFloatingBits(out)
  return out
}

function recolorAircraft(root: THREE.Object3D, key: keyof typeof CRAFT): void {
  const seen = new Set<THREE.Material>()
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh
    if (!mesh.isMesh) return
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
    for (const raw of mats) {
      if (!raw || seen.has(raw)) continue
      seen.add(raw)
      const mat = raw as THREE.MeshStandardMaterial
      if (!('isMeshStandardMaterial' in mat)) continue
      if (key === 'wildcat') {
        // 原模型的金属度贴图叠加强环境光后会偏镜面，压低金属度并降低环境反射
        mat.metalness = 0.18
        mat.roughness = 0.72
        mat.envMapIntensity = 0.55
      } else if (key === 'pby') {
        // 钴蓝过饱和，降低饱和度贴近 1942 年的蓝灰涂装
        mat.color.setHex(0xb9c2c8)
        mat.roughness = 0.62
        mat.metalness = 0.12
        mat.envMapIntensity = 0.6
      } else if (key === 'zero' || key === 'val') {
        mat.color.setHex(0xf4f2ec)
        mat.envMapIntensity = 0.6
      } else if (key === 'kate') {
        // 高清九七舰攻带完整贴图：不叠色，略降粗糙度凸显金属蒙皮
        mat.color.setHex(0xffffff)
        mat.roughness = 0.66
        mat.metalness = 0.12
        mat.envMapIntensity = 0.58
      } else if (key === 'b17e') {
        // 高清 B-17 带完整贴图（表面蒙皮/涂装/仪表），保留贴图色彩并统一哑光漆面参数
        mat.color.setHex(0xffffff)
        mat.roughness = 0.64
        mat.metalness = 0.1
        mat.envMapIntensity = 0.52
      } else if (key === 'buffalo' || key === 'avenger' || key === 'b26') {
        mat.color.setHex(0xffffff)
        mat.roughness = 0.66
        mat.metalness = 0.14
        mat.envMapIntensity = 0.58
      } else {
        mat.color.setHex(0xffffff)
        mat.envMapIntensity = 0.65
      }
    }
  })
}

/** 给野猫补一副静止的三叶螺旋桨（黑色桨叶 + 黄色桨尖），替代原模型的旋转模糊圆环 */
function addWildcatStaticPropeller(out: THREE.Group): void {
  out.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(out)
  const length = Math.max(0.001, box.max.z - box.min.z)
  const pts = sampleWorldPoints(out, 5000)
  const nose = pts.filter((p) => p.z > box.max.z - length * 0.12)
  const cy = nose.length ? nose.reduce((sum, p) => sum + p.y, 0) / nose.length : 0
  const group = new THREE.Group()
  const hubMat = new THREE.MeshStandardMaterial({ color: 0x24272b, roughness: 0.5, metalness: 0.35 })
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.45, metalness: 0.3 })
  const tipMat = new THREE.MeshStandardMaterial({ color: 0xe0b422, roughness: 0.5, metalness: 0.2 })
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.036, 0.05, 10), hubMat)
  hub.rotation.x = Math.PI / 2
  group.add(hub)
  const radius = 0.17
  for (let i = 0; i < 3; i += 1) {
    const arm = new THREE.Group()
    arm.rotation.z = (i * Math.PI * 2) / 3
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.036, radius * 0.92, 0.012), bladeMat)
    blade.position.y = radius * 0.46
    arm.add(blade)
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.03, 0.013), tipMat)
    tip.position.y = radius - 0.016
    arm.add(tip)
    group.add(arm)
  }
  group.position.set(0, cy, box.max.z + 0.012)
  out.add(group)
}

/** 舰载机归一：机头 +Z、机长固定、包围盒居中 */
function prepareAircraft(root: THREE.Object3D, key: keyof typeof CRAFT): THREE.Group {
  const config = CRAFT[key]
  recolorAircraft(root, key)

  // 野猫模型的螺旋桨网格带有异常放大的顶点（量纲错误），且带有一个旋转模糊圆环控制网格；
  // 两者一并移除，稍后在归一化后补一副静止的三叶螺旋桨
  if (key === 'wildcat') {
    const junk: THREE.Object3D[] = []
    root.traverse((obj) => {
      const line = obj as THREE.Line
      if (line.isLine) {
        // 原模型的螺旋桨控制圆环是 LINE_STRIP（Line 对象），不是 Mesh
        const lineLabel = (obj.name || '') + ' ' + (obj.parent?.name || '')
        if (/Helice_CTRL/i.test(lineLabel) || /DEFAULT/i.test((line.material as THREE.Material | undefined)?.name || '')) junk.push(obj)
        return
      }
      const mesh = obj as THREE.Mesh
      if (!mesh.isMesh) return
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
      const label = (mesh.name || '') + ' ' + (mesh.parent?.name || '')
      const isPropMesh = mats.some((mat) => mat && /Helice/i.test(mat.name || ''))
      const isControlRing = /Helice_CTRL/i.test(label)
      const isDefaultMat = mats.some((mat) => mat && /DEFAULT/i.test(mat.name || ''))
      if (isPropMesh || isControlRing || isDefaultMat) junk.push(mesh)
    })
    for (const obj of junk) obj.removeFromParent()
  }

  const wrap = new THREE.Group()
  wrap.add(root)
  if (config.rotateY) wrap.rotation.y = config.rotateY
  let box = getBox(wrap)
  let size = box.getSize(new THREE.Vector3())

  // 若旋转后仍然是翼展更长（Z > X），再转 90°，保证机身为 Z 轴
  if (size.z > size.x && Math.abs(size.z / size.x - 15 / 10) < 0.05 && !config.rotateY) {
    // 兜底：个别模型轴向与预期不同
  }

  // 机头自动判定：机头（发动机罩）端部截面积大于尾翼端
  const points = sampleWorldPoints(wrap, 9000)
  const minZ = box.min.z
  const maxZ = box.max.z
  const endLen = 0.16 * size.z
  const section = (list: THREE.Vector3[]) => {
    return range(list.map((p) => p.x)) * range(list.map((p) => p.y))
  }
  const plusArea = section(points.filter((p) => p.z > maxZ - endLen))
  const minusArea = section(points.filter((p) => p.z < minZ + endLen))
  if (!config.noFlip && minusArea > plusArea * 1.15) {
    wrap.rotation.y += Math.PI
    box = getBox(wrap)
    size = box.getSize(new THREE.Vector3())
  }

  const out = new THREE.Group()
  const frame = new THREE.Group()
  frame.add(wrap)
  out.add(frame)
  const s = config.length / Math.max(size.z, 0.0001)
  const center = box.getCenter(new THREE.Vector3())
  frame.scale.setScalar(s)
  frame.position.set(-center.x * s, -center.y * s, -center.z * s)
  out.updateMatrixWorld(true)
  if (key === 'wildcat') addWildcatStaticPropeller(out)
  return out
}

async function buildPrepared(key: MidwayModelKey, hd = false): Promise<THREE.Group> {
  // 凤翔号使用程序化精细模型重建（全通木甲板、右舷舰桥/三脚桅、折叠烟囱、升降机与拦阻索）
  if (key === 'hosho') return createHoshoModel()
  // 赤城是序幕第二段近景主角，场景内也直接加载高清版（约 20 万面 / 1024 贴图）
  const raw = await loadRaw(key, hd || key === 'akagi')
  if (key in CARRIERS) return prepareCarrier(raw, key as keyof typeof CARRIERS)
  return prepareAircraft(raw, key as keyof typeof CRAFT)
}

/** 场景运行时使用的主副本缓存（克隆时共享几何与材质） */
const masterCache = new Map<MidwayModelKey, Promise<THREE.Group>>()

export function getMidwayMaster(key: MidwayModelKey): Promise<THREE.Group> {
  let task = masterCache.get(key)
  if (!task) {
    task = buildPrepared(key)
    masterCache.set(key, task)
  }
  return task
}

/** 场景实例：与主副本共享几何/材质 */
export async function createMidwayInstance(key: MidwayModelKey): Promise<THREE.Group> {
  const master = await getMidwayMaster(key)
  return master.clone(true)
}

/** 卡片模型：每次独立加载并归一，卸载时可安全释放（场景 LOD） */
export async function createMidwayCardModel(key: MidwayModelKey): Promise<THREE.Group> {
  return buildPrepared(key, false)
}

/** 模型展厅：有高清版时加载 hd/ 下的高清模型，否则回退到场景模型；每次独立加载 */
export async function createMidwayShowroomModel(key: MidwayModelKey): Promise<THREE.Group> {
  return buildPrepared(key, true)
}
