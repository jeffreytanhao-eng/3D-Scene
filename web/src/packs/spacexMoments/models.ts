import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'

/** 延迟到真正加载模型时再解析 baseURI，避免 Node 环境（scene:check）导入模块时报错 */
function modelBase(): string {
  return new URL(`${import.meta.env.BASE_URL}assets/models/`, document.baseURI).href
}

/**
 * 模型文件名不带哈希，而服务器对 /assets/ 配置了长期 immutable 缓存；
 * 替换模型后必须提升对应版本号，否则老用户浏览器会继续使用旧模型。
 */
const MODEL_VERSION: Record<string, string> = {
  'tesla-roadster-2008.glb': '3',
  'mars-base-camp.glb': '3',
  'starman-driver.glb': '3',
  'starlink-sat.glb': '3',
  'falcon9-spacex.glb': '3',
  'falcon-heavy-v4.glb': '3'
}

export async function loadModel(file: string): Promise<THREE.Group> {
  const loader = new GLTFLoader()
  loader.setMeshoptDecoder(MeshoptDecoder)
  const version = MODEL_VERSION[file]
  const url = `${modelBase()}${file}${version ? `?v=${version}` : ''}`
  const gltf = await loader.loadAsync(url)
  return gltf.scene
}

/** 仅保留前风挡玻璃连通分量，去掉侧窗与后窗 */
function keepWindshieldOnly(mesh: THREE.Mesh) {
  const geo = mesh.geometry
  const index = geo.index
  if (!index) return
  const idx = index.array as ArrayLike<number>
  const pos = geo.attributes.position
  const n = pos.count
  const parent = new Int32Array(n)
  for (let i = 0; i < n; i += 1) parent[i] = i
  const find = (x: number): number => {
    let root = x
    while (parent[root] !== root) root = parent[root]
    let cur = x
    while (parent[cur] !== root) {
      const next = parent[cur]
      parent[cur] = root
      cur = next
    }
    return root
  }
  const union = (a: number, b: number) => {
    const ra = find(a)
    const rb = find(b)
    if (ra !== rb) parent[ra] = rb
  }
  const weld = new Map<string, number>()
  for (let i = 0; i < n; i += 1) {
    const key = `${Math.round(pos.getX(i) * 1000)},${Math.round(pos.getY(i) * 1000)},${Math.round(pos.getZ(i) * 1000)}`
    const first = weld.get(key)
    if (first === undefined) weld.set(key, i)
    else union(i, first)
  }
  for (let t = 0; t < idx.length; t += 3) {
    union(idx[t], idx[t + 1])
    union(idx[t + 1], idx[t + 2])
  }
  const counts = new Map<number, number>()
  for (let t = 0; t < idx.length; t += 3) {
    const root = find(idx[t])
    counts.set(root, (counts.get(root) ?? 0) + 1)
  }
  let bestRoot = -1
  let bestCount = -1
  for (const [root, count] of counts) {
    if (count > bestCount) {
      bestCount = count
      bestRoot = root
    }
  }
  const keep: number[] = []
  for (let t = 0; t < idx.length; t += 3) {
    if (find(idx[t]) === bestRoot) keep.push(idx[t], idx[t + 1], idx[t + 2])
  }
  geo.setIndex(keep)
  geo.computeBoundingBox()
  geo.computeBoundingSphere()
}

/** 2008 Roadster：隐藏硬顶、只保留前风挡、调红色车漆与深色轮毂 */
export function prepareRoadster(root: THREE.Object3D) {
  root.traverse((obj) => {
    if (obj.name === 'Roof' || obj.name.startsWith('Roof_')) obj.visible = false
  })
  const glassMeshes: THREE.Mesh[] = []
  const done = new Set<THREE.Material>()
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material]
    for (const mat of mats) {
      if (!mat || done.has(mat)) continue
      done.add(mat)
      if (mat.name === 'Paint') {
        const m = mat as THREE.MeshPhysicalMaterial
        m.color.setHex(0xb0121c)
        m.metalness = 0.35
        m.roughness = 0.3
        m.envMapIntensity = 0.95
      } else if (mat.name === 'Rims') {
        const m = mat as THREE.MeshStandardMaterial
        m.color.setHex(0x3c4047)
        m.metalness = 0.8
        m.roughness = 0.3
        m.envMapIntensity = 0.8
      } else if (mat.name === 'Glass') {
        const m = mat as THREE.MeshPhysicalMaterial
        m.color.setHex(0xbfe0f5)
        m.transparent = true
        m.depthWrite = false
        m.opacity = 0.3
        m.roughness = 0.06
        m.metalness = 0
        m.envMapIntensity = 1.4
      }
      const physical = mat as THREE.MeshPhysicalMaterial
      if (physical.transmission > 0) {
        // 透射材质会触发 three 每帧额外渲染一遍整场景；车灯罩与仪表指针面积很小，
        // 改为普通半透明材质，保留色泽同时省去整场景二次绘制
        const transmission = physical.transmission
        physical.transmission = 0
        physical.transparent = true
        physical.opacity = Math.min(0.85, Math.max(0.5, 1 - transmission * 0.55))
      }
      mat.needsUpdate = true
    }
    if (!Array.isArray(obj.material) && obj.material?.name === 'Glass') glassMeshes.push(obj)
  })
  for (const mesh of glassMeshes) keepWindshieldOnly(mesh)
}

function makeSolarTexture(): THREE.CanvasTexture {
  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  const bg = ctx.createLinearGradient(0, 0, size, size)
  bg.addColorStop(0, '#183b74')
  bg.addColorStop(0.45, '#0b2148')
  bg.addColorStop(1, '#1d4d8e')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, size, size)
  const cols = 16
  const rows = 6
  const cw = size / cols
  const ch = size / rows
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const a = 0.04 + Math.random() * 0.1
      ctx.fillStyle = `rgba(${Math.floor(70 + Math.random() * 60)}, ${Math.floor(130 + Math.random() * 70)}, ${Math.floor(210 + Math.random() * 40)}, ${a})`
      ctx.fillRect(c * cw, r * ch, cw, ch)
    }
  }
  ctx.strokeStyle = 'rgba(150, 192, 238, 0.3)'
  ctx.lineWidth = 1
  for (let c = 0; c <= cols; c += 1) {
    ctx.beginPath()
    ctx.moveTo(c * cw, 0)
    ctx.lineTo(c * cw, size)
    ctx.stroke()
  }
  for (let r = 0; r <= rows; r += 1) {
    ctx.beginPath()
    ctx.moveTo(0, r * ch)
    ctx.lineTo(size, r * ch)
    ctx.stroke()
  }
  ctx.strokeStyle = 'rgba(205, 226, 252, 0.42)'
  ctx.lineWidth = 2
  for (let c = 0; c <= cols; c += 4) {
    ctx.beginPath()
    ctx.moveTo(c * cw, 0)
    ctx.lineTo(c * cw, size)
    ctx.stroke()
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

function makeRadiatorTexture(): THREE.CanvasTexture {
  const w = 256
  const h = 1024
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  const bg = ctx.createLinearGradient(0, 0, w, h)
  bg.addColorStop(0, '#f7f9fc')
  bg.addColorStop(0.5, '#e3e9f1')
  bg.addColorStop(1, '#f2f5f9')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = 'rgba(150, 164, 184, 0.65)'
  ctx.lineWidth = 2
  for (const x of [w / 3, (w * 2) / 3]) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, h)
    ctx.stroke()
  }
  for (let i = 0; i <= 10; i += 1) {
    const y = (h / 10) * i
    ctx.strokeStyle = 'rgba(166, 178, 196, 0.55)'
    ctx.lineWidth = i % 5 === 0 ? 3 : 1.5
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(w, y)
    ctx.stroke()
  }
  ctx.strokeStyle = 'rgba(190, 200, 214, 0.28)'
  ctx.lineWidth = 1
  for (let x = 6; x < w; x += 8) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, h)
    ctx.stroke()
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

/** Starmind 概念卫星（单位：米）：20 m 散热器 + 中央计算舱 + 两侧共 70 m 翼展，无文字、无端部支架 */
export function buildStarmind(): THREE.Group {
  const group = new THREE.Group()
  const solarMat = new THREE.MeshStandardMaterial({
    map: makeSolarTexture(),
    color: 0xffffff,
    roughness: 0.3,
    metalness: 0.55,
    side: THREE.DoubleSide,
    emissive: 0x0b2148,
    emissiveIntensity: 0.35
  })
  const radiatorMat = new THREE.MeshStandardMaterial({
    map: makeRadiatorTexture(),
    color: 0xffffff,
    roughness: 0.36,
    metalness: 0.22,
    side: THREE.DoubleSide
  })
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xe4e9f1, metalness: 0.28, roughness: 0.4 })
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x9aa3b2, metalness: 0.88, roughness: 0.28 })
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x3f4755, metalness: 0.78, roughness: 0.42 })

  const box = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat)
    mesh.position.set(x, y, z)
    group.add(mesh)
    return mesh
  }
  const rod = (a: [number, number, number], b: [number, number, number], r: number, mat: THREE.Material) => {
    const va = new THREE.Vector3(...a)
    const vb = new THREE.Vector3(...b)
    const len = va.distanceTo(vb)
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 8), mat)
    mesh.position.copy(va).add(vb).multiplyScalar(0.5)
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize())
    group.add(mesh)
    return mesh
  }

  // 1. 可展开液体散热器：20 m 高 × 5.5 m 宽（110 m²）
  const radiator = new THREE.Mesh(new THREE.BoxGeometry(0.24, 20, 5.5), radiatorMat)
  group.add(radiator)
  box(0.4, 0.26, 5.76, whiteMat, 0, 10.0, 0)
  box(0.4, 0.26, 5.76, whiteMat, 0, -10.0, 0)
  box(0.4, 20, 0.2, whiteMat, 0, 0, 2.76)
  box(0.4, 20, 0.2, whiteMat, 0, 0, -2.76)
  for (const sy of [-5, 5]) box(0.5, 0.5, 2.2, darkMat, 0, sy, 0)

  // 2. 中央计算舱 + 4 个圆柱计算模块
  box(1.7, 1.05, 1.5, whiteMat, 0, 0, 0)
  box(1.3, 0.34, 1.72, darkMat, 0, 0, 0)
  const podGeo = new THREE.CylinderGeometry(0.42, 0.42, 3.9, 20)
  const capGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.12, 20)
  for (const sy of [-0.86, 0.86]) {
    for (const sz of [-0.76, 0.76]) {
      const pod = new THREE.Mesh(podGeo, metalMat)
      pod.rotation.z = Math.PI / 2
      pod.position.set(0, sy, sz)
      group.add(pod)
      for (const sx of [-1.98, 1.98]) {
        const cap = new THREE.Mesh(capGeo, whiteMat)
        cap.rotation.z = Math.PI / 2
        cap.position.set(sx, sy, sz)
        group.add(cap)
      }
    }
  }

  // 3. 两侧太阳翼：总翼展 70 m（每侧 8 m 主梁 + 25 m 太阳翼）
  for (const sgn of [1, -1]) {
    const inner = 8.0
    const len = 25.0
    const width = 12.0
    const gap = 0.2
    const stripW = (width - gap * 2) / 3
    rod([sgn * 0.9, 0, 0], [sgn * inner, 0, 0], 0.1, metalMat)
    rod([sgn * 1.2, 0, 0], [sgn * inner, 0, 4.7], 0.045, metalMat)
    rod([sgn * 1.2, 0, 0], [sgn * inner, 0, -4.7], 0.045, metalMat)
    for (let i = 0; i < 3; i += 1) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(len, 0.14, stripW), solarMat)
      strip.position.set(sgn * (inner + len / 2), 0, -width / 2 + stripW / 2 + i * (stripW + gap))
      group.add(strip)
    }
    box(0.3, 0.32, width + 0.24, whiteMat, sgn * inner, 0, 0)
    box(0.3, 0.32, width + 0.24, metalMat, sgn * (inner + len), 0, 0)
    box(len, 0.26, 0.22, darkMat, sgn * (inner + len / 2), 0, width / 2 + 0.07)
    box(len, 0.26, 0.22, darkMat, sgn * (inner + len / 2), 0, -width / 2 - 0.07)
  }

  return group
}
