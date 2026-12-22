import * as THREE from 'three'

/**
 * 凤翔号（Hōshō）程序化精细模型（1 单位 ≈ 10 m）。
 * 历史特征：全通木制飞行甲板（无舰岛）、右舷前部小型舰桥与三脚桅、
 * 右舷折叠放倒的双烟囱、两部升降机、艉部横向拦阻索、舷侧 14cm 炮廓与高炮。
 * 坐标：舰艏 +Z，右舷 -X，水线 y=0，舰长 16.8。
 */

const L = 16.8
const HALF = L / 2
const DECK_Y = 0.95
const KEEL_Y = -0.45
const HULL_TOP = 0.72

function deckHalfWidth(z: number): number {
  const t = z / HALF
  if (t > 0.82) {
    const k = (t - 0.82) / 0.18
    return 1.1 * Math.sqrt(Math.max(0.1, 1 - 0.62 * Math.pow(k, 2.2)))
  }
  if (t < -0.9) {
    const k = (-t - 0.9) / 0.1
    return 1.1 * (1 - 0.08 * k * k)
  }
  return 1.1
}

function hullHalfBeam(z: number): number {
  const t = z / HALF
  if (t > 0.55) {
    const k = (t - 0.55) / 0.45
    return 0.06 + 0.88 * Math.pow(Math.max(0, 1 - k * k), 0.55)
  }
  if (t < -0.72) {
    const k = (-t - 0.72) / 0.28
    return 0.52 + 0.42 * Math.sqrt(Math.max(0, 1 - k * k))
  }
  return 0.94
}

function canvasTexture(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  anisotropy = 4
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  draw(ctx, w, h)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = anisotropy
  return tex
}

/** 飞行甲板：木板纹、艏部日之丸、两部升降机、艉部拦阻索与中线 */
function makeDeckTexture(): THREE.CanvasTexture | null {
  return canvasTexture(
    512,
    2048,
    (ctx, W, H) => {
      ctx.fillStyle = '#75603f'
      ctx.fillRect(0, 0, W, H)
      const planks = 28
      const pw = W / planks
      for (let i = 0; i < planks; i += 1) {
        const shade = 0.86 + ((i * 41) % 19) / 100
        ctx.fillStyle = `rgb(${Math.round(118 * shade)}, ${Math.round(95 * shade)}, ${Math.round(63 * shade)})`
        ctx.fillRect(i * pw, 0, pw + 1, H)
        for (let g = 0; g < 4; g += 1) {
          const gx = i * pw + pw * (0.14 + g * 0.24)
          ctx.strokeStyle = g % 2 === 0 ? 'rgba(42, 30, 18, 0.14)' : 'rgba(230, 208, 172, 0.06)'
          ctx.lineWidth = 1
          ctx.beginPath()
          ctx.moveTo(gx, 0)
          ctx.lineTo(gx + (g % 2 === 0 ? 3 : -3), H)
          ctx.stroke()
        }
        ctx.strokeStyle = 'rgba(26, 19, 12, 0.62)'
        ctx.lineWidth = 1.2
        ctx.beginPath()
        ctx.moveTo(i * pw + 0.5, 0)
        ctx.lineTo(i * pw + 0.5, H)
        ctx.stroke()
        const step = 140 + ((i * 59) % 130)
        ctx.strokeStyle = 'rgba(32, 22, 14, 0.36)'
        ctx.lineWidth = 1
        for (let y = (i * 71) % step; y < H; y += step) {
          ctx.beginPath()
          ctx.moveTo(i * pw, y + 0.5)
          ctx.lineTo((i + 1) * pw, y + 0.5)
          ctx.stroke()
        }
      }
      // 甲板分段压条
      ctx.strokeStyle = 'rgba(28, 20, 12, 0.4)'
      ctx.lineWidth = 2
      for (let s = 1; s < 12; s += 1) {
        const y = (H * s) / 12
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(W, y)
        ctx.stroke()
      }
      // 甲板边缘压暗
      const edge = ctx.createLinearGradient(0, 0, W, 0)
      edge.addColorStop(0, 'rgba(20, 14, 8, 0.55)')
      edge.addColorStop(0.07, 'rgba(0, 0, 0, 0)')
      edge.addColorStop(0.93, 'rgba(0, 0, 0, 0)')
      edge.addColorStop(1, 'rgba(20, 14, 8, 0.55)')
      ctx.fillStyle = edge
      ctx.fillRect(0, 0, W, H)

      // 中线（做旧虚线）
      ctx.strokeStyle = 'rgba(228, 220, 198, 0.58)'
      ctx.lineWidth = 4
      ctx.setLineDash([46, 26])
      ctx.beginPath()
      ctx.moveTo(W * 0.5, H * 0.09)
      ctx.lineTo(W * 0.5, H * 0.91)
      ctx.stroke()
      ctx.setLineDash([])

      // 艏部日之丸（画布顶部对应舰艏）
      const radius = W * 0.2
      const hy = H * 0.135
      ctx.beginPath()
      ctx.arc(W / 2, hy, radius + 8, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(226, 218, 196, 0.86)'
      ctx.fill()
      ctx.beginPath()
      ctx.arc(W / 2, hy, radius, 0, Math.PI * 2)
      ctx.fillStyle = '#ad2a21'
      ctx.fill()

      // 两部升降机（前 z≈+2.2、后 z≈-3.0；画布 y = (1 - v) * H）
      const elevators: [number, number, number, number][] = [
        [W * 0.5, H * 0.369, W * 0.3, H * 0.062],
        [W * 0.5, H * 0.679, W * 0.3, H * 0.068]
      ]
      for (const [cx, cy, ew, eh] of elevators) {
        ctx.fillStyle = 'rgba(44, 36, 26, 0.42)'
        ctx.fillRect(cx - ew / 2 - 4, cy - eh / 2 - 4, ew + 8, eh + 8)
        ctx.fillStyle = 'rgba(105, 86, 60, 0.92)'
        ctx.fillRect(cx - ew / 2, cy - eh / 2, ew, eh)
        ctx.strokeStyle = 'rgba(34, 27, 19, 0.9)'
        ctx.lineWidth = 4
        ctx.strokeRect(cx - ew / 2, cy - eh / 2, ew, eh)
        ctx.strokeStyle = 'rgba(160, 148, 124, 0.32)'
        ctx.lineWidth = 1.2
        ctx.strokeRect(cx - ew / 2 + 5, cy - eh / 2 + 5, ew - 10, eh - 10)
      }

      // 艉部 6 道横向拦阻索
      ctx.fillStyle = 'rgba(36, 38, 40, 0.78)'
      for (let i = 0; i < 6; i += 1) {
        const y = H * (0.765 + i * 0.033)
        ctx.fillRect(W * 0.07, y, W * 0.86, 3)
        ctx.fillStyle = 'rgba(200, 196, 180, 0.22)'
        ctx.fillRect(W * 0.07, y, W * 0.86, 1)
        ctx.fillStyle = 'rgba(36, 38, 40, 0.78)'
      }

      // 轮胎擦痕与日晒斑驳
      for (let i = 0; i < 44; i += 1) {
        const tx = W * (0.24 + ((i * 53) % 520) / 1000)
        const ty = H * (0.05 + ((i * 197) % 900) / 1000)
        ctx.fillStyle = `rgba(24, 20, 16, ${0.04 + (i % 5) * 0.012})`
        ctx.fillRect(tx, ty, 5 + (i % 4) * 3, 40 + (i % 6) * 18)
      }
      for (let k = 0; k < 520; k += 1) {
        const px = ((k * 197) % W) + ((k * 13) % 3)
        const py = (k * 733) % H
        ctx.fillStyle = k % 2 === 0 ? 'rgba(255, 244, 222, 0.04)' : 'rgba(38, 28, 18, 0.05)'
        ctx.fillRect(px, py, 2 + (k % 5), 1 + (k % 3))
      }
    },
    8
  )
}

/** 舰体侧板：灰漆钢板、板缝、舷窗、黑色水线条与舰底红 */
function makeHullTexture(): THREE.CanvasTexture | null {
  return canvasTexture(
    1024,
    256,
    (ctx, W, H) => {
      const grad = ctx.createLinearGradient(0, 0, 0, H)
      grad.addColorStop(0, '#7c898c')
      grad.addColorStop(0.55, '#6d7a7e')
      grad.addColorStop(1, '#5d6a6d')
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, W, H)
      // 钢板板缝与铆钉带
      ctx.strokeStyle = 'rgba(30, 38, 42, 0.16)'
      ctx.lineWidth = 1
      for (let x = 32; x < W; x += 58) {
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x, H * 0.6)
        ctx.stroke()
      }
      for (const y of [26, 66, 104, 138]) {
        ctx.strokeStyle = 'rgba(230, 236, 236, 0.07)'
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(W, y)
        ctx.stroke()
        ctx.strokeStyle = 'rgba(22, 28, 31, 0.18)'
        ctx.beginPath()
        ctx.moveTo(0, y + 2)
        ctx.lineTo(W, y + 2)
        ctx.stroke()
      }
      // 水线：y=0 对应画布约 61.5%
      const wlY = H * 0.615
      ctx.fillStyle = '#7a3831'
      ctx.fillRect(0, wlY + 4, W, H - wlY)
      const redGrad = ctx.createLinearGradient(0, wlY, 0, H)
      redGrad.addColorStop(0, 'rgba(40, 20, 18, 0.16)')
      redGrad.addColorStop(0.5, 'rgba(0, 0, 0, 0)')
      redGrad.addColorStop(1, 'rgba(20, 10, 9, 0.28)')
      ctx.fillStyle = redGrad
      ctx.fillRect(0, wlY, W, H - wlY)
      // 黑色水线带
      ctx.fillStyle = '#22282b'
      ctx.fillRect(0, wlY - 3, W, 9)
      // 吃水线附近锈迹与水渍
      for (let i = 0; i < 64; i += 1) {
        const x = (i * 137) % W
        const hgt = 8 + ((i * 29) % 34)
        ctx.fillStyle = `rgba(96, 58, 40, ${0.06 + (i % 4) * 0.03})`
        ctx.fillRect(x, wlY - 4 - hgt, 2 + (i % 3), hgt)
      }
      // 两排舷窗
      for (const [py, step, r] of [[98, 30, 2.2], [126, 30, 2.0]] as [number, number, number][]) {
        for (let x = 46; x < W - 28; x += step) {
          if (x > W * 0.84 && py < 110) continue
          ctx.fillStyle = '#1c2529'
          ctx.beginPath()
          ctx.arc(x, py, r, 0, Math.PI * 2)
          ctx.fill()
          ctx.fillStyle = 'rgba(190, 205, 208, 0.22)'
          ctx.beginPath()
          ctx.arc(x - 0.6, py - 0.6, r * 0.5, 0, Math.PI * 2)
          ctx.fill()
        }
      }
      // 艏部锚穴
      ctx.fillStyle = '#1b2224'
      ctx.beginPath()
      ctx.ellipse(W * 0.89, 118, 10, 14, 0.1, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = 'rgba(190, 200, 200, 0.25)'
      ctx.lineWidth = 2
      ctx.stroke()
      // 消磁电缆线
      ctx.strokeStyle = 'rgba(30, 36, 38, 0.34)'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(0, 146)
      ctx.lineTo(W, 146)
      ctx.stroke()
      // 局部高光/斑驳
      for (let k = 0; k < 260; k += 1) {
        const px = (k * 181) % W
        const py = (k * 73) % Math.floor(wlY - 6)
        ctx.fillStyle = k % 2 === 0 ? 'rgba(255, 255, 255, 0.035)' : 'rgba(20, 26, 28, 0.05)'
        ctx.fillRect(px, py, 2 + (k % 4), 1 + (k % 3))
      }
    },
    8
  )
}

/** 旭日旗贴图 */
function makeFlagTexture(): THREE.CanvasTexture | null {
  return canvasTexture(160, 108, (ctx, W, H) => {
    ctx.fillStyle = '#ece8dc'
    ctx.fillRect(0, 0, W, H)
    const cx = W * 0.5
    const cy = H * 0.5
    ctx.fillStyle = '#b02520'
    for (let i = 0; i < 16; i += 1) {
      const a = (i / 16) * Math.PI * 2
      const a1 = a - 0.09
      const a2 = a + 0.09
      const R = Math.hypot(W, H)
      ctx.beginPath()
      ctx.moveTo(cx, cy)
      ctx.lineTo(cx + Math.cos(a1) * R, cy + Math.sin(a1) * R)
      ctx.lineTo(cx + Math.cos(a2) * R, cy + Math.sin(a2) * R)
      ctx.closePath()
      ctx.fill()
    }
    ctx.beginPath()
    ctx.arc(cx, cy, H * 0.24, 0, Math.PI * 2)
    ctx.fillStyle = '#b02520'
    ctx.fill()
  })
}

function buildHull(mat: THREE.Material, capMat: THREE.Material): THREE.Mesh {
  const stations = 34
  const profile: [number, number][] = [
    [1.0, HULL_TOP],
    [1.0, 0.5],
    [0.99, 0.24],
    [0.96, 0.03],
    [0.9, -0.15],
    [0.75, -0.31],
    [0.46, -0.42]
  ]
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []
  const ringLen = profile.length * 2 + 1
  for (let s = 0; s <= stations; s += 1) {
    const z = -HALF + (s / stations) * L
    const w = hullHalfBeam(z)
    const ring: [number, number][] = []
    for (const [f, y] of profile) ring.push([w * f, y])
    ring.push([0, KEEL_Y])
    for (let i = profile.length - 1; i >= 0; i -= 1) ring.push([-w * profile[i][0], profile[i][1]])
    for (const [x, y] of ring) {
      positions.push(x, y, z)
      uvs.push((z + HALF) / L, (y - KEEL_Y) / (HULL_TOP - KEEL_Y))
    }
    if (s < stations) {
      for (let r = 0; r < ringLen - 1; r += 1) {
        const a = s * ringLen + r
        const b = s * ringLen + r + 1
        const c = (s + 1) * ringLen + r
        const d = (s + 1) * ringLen + r + 1
        indices.push(a, c, b, b, c, d)
      }
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const mesh = new THREE.Mesh(geo, mat)

  // 舰艉 / 舰艏封板
  for (const z of [-HALF, HALF]) {
    const w = hullHalfBeam(z)
    const ring: [number, number][] = []
    for (const [f, y] of profile) ring.push([w * f, y])
    ring.push([0, KEEL_Y])
    for (let i = profile.length - 1; i >= 0; i -= 1) ring.push([-w * profile[i][0], profile[i][1]])
    const capPos: number[] = []
    for (let i = 0; i < ring.length; i += 1) {
      const p0 = ring[i]
      const p1 = ring[(i + 1) % ring.length]
      const center: [number, number] = [0, 0.12]
      if (z < 0) {
        capPos.push(center[0], center[1], z, p0[0], p0[1], z, p1[0], p1[1], z)
      } else {
        capPos.push(center[0], center[1], z, p1[0], p1[1], z, p0[0], p0[1], z)
      }
    }
    const capGeo = new THREE.BufferGeometry()
    capGeo.setAttribute('position', new THREE.Float32BufferAttribute(capPos, 3))
    capGeo.computeVertexNormals()
    mesh.add(new THREE.Mesh(capGeo, capMat))
  }
  return mesh
}

function buildDeck(topMat: THREE.Material, slabMat: THREE.Material): THREE.Group {
  const group = new THREE.Group()
  const stations = 64
  const cols = 10
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []
  for (let s = 0; s <= stations; s += 1) {
    const z = -HALF + (s / stations) * L
    const w = deckHalfWidth(z)
    for (let c = 0; c <= cols; c += 1) {
      const xf = -1 + (2 * c) / cols
      positions.push(xf * w, 0, z)
      uvs.push((xf + 1) / 2, (z + HALF) / L)
    }
    if (s < stations) {
      for (let c = 0; c < cols; c += 1) {
        const a = s * (cols + 1) + c
        const b = (s + 1) * (cols + 1) + c
        const cc = s * (cols + 1) + c + 1
        const d = (s + 1) * (cols + 1) + c + 1
        indices.push(a, b, cc, b, d, cc)
      }
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const top = new THREE.Mesh(geo, topMat)
  top.position.y = DECK_Y + 0.003
  group.add(top)

  // 甲板厚度与木质侧边
  const shape = new THREE.Shape()
  const steps = 56
  for (let i = 0; i <= steps; i += 1) {
    const z = -HALF + (i / steps) * L
    const x = deckHalfWidth(z)
    if (i === 0) shape.moveTo(x, -z)
    else shape.lineTo(x, -z)
  }
  for (let i = steps; i >= 0; i -= 1) {
    const z = -HALF + (i / steps) * L
    shape.lineTo(-deckHalfWidth(z), -z)
  }
  const slabGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.07, bevelEnabled: false, curveSegments: 1 })
  slabGeo.rotateX(-Math.PI / 2)
  const slab = new THREE.Mesh(slabGeo, slabMat)
  slab.position.y = DECK_Y - 0.071
  group.add(slab)
  return group
}

function addBox(
  parent: THREE.Object3D,
  mat: THREE.Material,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  rx = 0,
  ry = 0,
  rz = 0
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat)
  mesh.position.set(x, y, z)
  mesh.rotation.set(rx, ry, rz)
  parent.add(mesh)
  return mesh
}

function addCylinder(
  parent: THREE.Object3D,
  mat: THREE.Material,
  rTop: number,
  rBottom: number,
  length: number,
  x: number,
  y: number,
  z: number,
  rx = 0,
  ry = 0,
  rz = 0,
  segments = 10
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBottom, length, segments), mat)
  mesh.position.set(x, y, z)
  mesh.rotation.set(rx, ry, rz)
  parent.add(mesh)
  return mesh
}

function addBiplane(parent: THREE.Object3D, x: number, z: number, yaw: number, mat: THREE.Material, dark: THREE.Material): void {
  const g = new THREE.Group()
  g.position.set(x, DECK_Y + 0.09, z)
  g.rotation.y = yaw
  const fus = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.56, 4, 8), mat)
  fus.rotation.x = Math.PI / 2
  g.add(fus)
  addCylinder(g, dark, 0.075, 0.075, 0.12, 0, 0, 0.36, Math.PI / 2, 0, 0, 8)
  addBox(g, dark, 0.03, 0.11, 0.1, 0, 0.04, 0.43)
  // 上下翼
  addBox(g, mat, 1.0, 0.026, 0.25, 0, 0.2, 0.12)
  addBox(g, mat, 0.84, 0.024, 0.22, 0, -0.02, 0.08)
  // 尾翼
  addBox(g, mat, 0.34, 0.02, 0.12, 0, 0.04, -0.4)
  addBox(g, mat, 0.022, 0.16, 0.14, 0, 0.1, -0.41)
  // 翼间支柱
  for (const [sx, sz] of [[-0.3, 0.16], [0.3, 0.16], [-0.26, 0.02], [0.26, 0.02]] as [number, number][]) {
    addCylinder(g, dark, 0.012, 0.012, 0.23, sx, 0.09, sz, 0, 0, sx > 0 ? 0.15 : -0.15, 5)
  }
  parent.add(g)
}

function addGunEmplacement(parent: THREE.Object3D, grey: THREE.Material, dark: THREE.Material, side: 1 | -1, z: number): void {
  const x = side * 1.03
  addBox(parent, grey, 0.22, 0.26, 0.42, x, 0.58, z)
  addBox(parent, dark, 0.05, 0.12, 0.26, x + side * 0.12, 0.62, z)
  addCylinder(parent, dark, 0.022, 0.03, 0.55, x + side * 0.3, 0.64, z, 0, 0, side * (Math.PI / 2 - 0.12), 7)
}

function addTripleAa(parent: THREE.Object3D, grey: THREE.Material, dark: THREE.Material, x: number, z: number, y: number): void {
  addCylinder(parent, grey, 0.15, 0.12, 0.1, x, y + 0.05, z, 0, 0, 0, 10)
  addCylinder(parent, dark, 0.05, 0.06, 0.16, x, y + 0.17, z, 0, 0, 0, 7)
  for (const dz of [-0.035, 0, 0.035]) {
    addCylinder(parent, dark, 0.012, 0.012, 0.34, x, y + 0.27, z + dz, Math.PI / 2 - 0.16, 0, 0, 5)
  }
}

export function createHoshoModel(): THREE.Group {
  const root = new THREE.Group()
  root.name = 'hosho-procedural'

  const hullTex = makeHullTexture()
  const deckTex = makeDeckTexture()
  const flagTex = makeFlagTexture()

  const hullMat = new THREE.MeshStandardMaterial({
    map: hullTex, color: hullTex ? 0xffffff : 0x728083, roughness: 0.74, metalness: 0.18, envMapIntensity: 0.6
  })
  const hullCapMat = new THREE.MeshStandardMaterial({ color: 0x5f6c6f, roughness: 0.8, metalness: 0.15, side: THREE.DoubleSide })
  const deckMat = new THREE.MeshStandardMaterial({
    map: deckTex, color: deckTex ? 0xffffff : 0x7b6444, roughness: 0.9, metalness: 0.03, envMapIntensity: 0.4
  })
  const deckSlabMat = new THREE.MeshStandardMaterial({ color: 0x4b3c2a, roughness: 0.92, metalness: 0.02 })
  const greyMat = new THREE.MeshStandardMaterial({ color: 0x778487, roughness: 0.74, metalness: 0.2, envMapIntensity: 0.6 })
  const lightGreyMat = new THREE.MeshStandardMaterial({ color: 0x8a9597, roughness: 0.72, metalness: 0.18, envMapIntensity: 0.6 })
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x272f33, roughness: 0.82, metalness: 0.12 })
  const hangarMat = new THREE.MeshStandardMaterial({ color: 0x374247, roughness: 0.9, metalness: 0.08 })
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xd4d2c7, roughness: 0.78, metalness: 0.04 })
  const planeGreenMat = new THREE.MeshStandardMaterial({ color: 0x46513e, roughness: 0.82, metalness: 0.08 })
  const brassMat = new THREE.MeshStandardMaterial({ color: 0x9c8450, roughness: 0.6, metalness: 0.35 })

  // 1) 舰体与飞行甲板
  root.add(buildHull(hullMat, hullCapMat))
  root.add(buildDeck(deckMat, deckSlabMat))

  // 2) 甲板下机库侧壁与支撑立柱
  addBox(root, hangarMat, 1.76, 0.26, 13.4, 0, 0.79, 0)
  const pillarGeo = new THREE.BoxGeometry(0.065, 0.28, 0.09)
  const pillarCount = 32
  const pillars = new THREE.InstancedMesh(pillarGeo, lightGreyMat, pillarCount)
  const dummy = new THREE.Object3D()
  let pi = 0
  for (const side of [-1, 1]) {
    for (let i = 0; i < 16; i += 1) {
      const z = -6.7 + i * (13.4 / 15)
      dummy.position.set(side * 0.94, 0.795, z)
      dummy.updateMatrix()
      pillars.setMatrixAt(pi, dummy.matrix)
      pi += 1
    }
  }
  pillars.instanceMatrix.needsUpdate = true
  root.add(pillars)

  // 3) 右舷前部小型舰桥平台、指挥室与三脚桅（历史特征：无舰岛，仅前部舷侧小平台）
  const bx = -1.42
  const bz = 3.9
  addBox(root, greyMat, 0.62, 0.07, 1.35, -1.34, 0.9, bz)
  addBox(root, hangarMat, 0.06, 0.4, 0.1, -1.15, 0.7, 3.35, 0, 0, -0.35)
  addBox(root, hangarMat, 0.06, 0.4, 0.1, -1.15, 0.7, 4.45, 0, 0, -0.35)
  addBox(root, greyMat, 0.5, 0.4, 0.86, bx, 1.13, bz)
  // 指挥室窗带（前、外侧）
  addBox(root, darkMat, 0.035, 0.13, 0.7, bx - 0.255, 1.22, bz)
  addBox(root, darkMat, 0.38, 0.13, 0.035, bx, 1.22, bz + 0.44)
  addBox(root, lightGreyMat, 0.58, 0.06, 0.96, bx, 1.36, bz)
  // 测距仪与探照灯
  addBox(root, darkMat, 0.12, 0.1, 0.4, bx - 0.08, 1.45, bz + 0.18)
  addCylinder(root, greyMat, 0.08, 0.08, 0.16, bx + 0.12, 1.44, bz - 0.28, 0, 0, Math.PI / 2, 10)
  // 三脚桅
  const mastTop = 2.42
  const mastBaseY = 1.38
  const mastX = bx - 0.05
  const mastZ = bz - 0.08
  for (const [ox, oz] of [[-0.18, -0.34], [-0.18, 0.34], [0.16, 0]] as [number, number][]) {
    const x0 = mastX + ox * 0.9
    const z0 = mastZ + oz * 0.9
    const dx = mastX - x0
    const dz = mastZ - z0
    const dy = mastTop - mastBaseY
    const len = Math.hypot(dx, dy, dz)
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, len, 6), greyMat)
    leg.position.set((x0 + mastX) / 2, (mastBaseY + mastTop) / 2, (z0 + mastZ) / 2)
    leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / len, dy / len, dz / len))
    root.add(leg)
  }
  addBox(root, greyMat, 0.05, 0.05, 1.1, mastX, 2.05, mastZ)
  addBox(root, greyMat, 0.035, 0.035, 0.52, mastX, 2.26, mastZ)
  addCylinder(root, greyMat, 0.012, 0.016, 0.4, mastX, mastTop + 0.16, mastZ, 0, 0, 0, 5)
  // 桅顶至甲板前后支索
  const wireMat = new THREE.LineBasicMaterial({ color: 0x3f484c, transparent: true, opacity: 0.7 })
  for (const [x1, y1, z1] of [[mastX, mastTop + 0.3, mastZ], [mastX - 0.18, 2.05, mastZ - 0.55], [mastX - 0.18, 2.05, mastZ + 0.55]] as [number, number, number][]) {
    const pts = [new THREE.Vector3(x1, y1, z1), new THREE.Vector3(x1 * 0.75, 0.97, z1 > mastZ ? 5.4 : 2.1)]
    const lineGeo = new THREE.BufferGeometry().setFromPoints(pts)
    root.add(new THREE.Line(lineGeo, wireMat))
  }

  // 4) 右舷折叠放倒的双烟囱（横卧于甲板下外侧）
  for (const fz of [0.25, -1.35]) {
    const funnel = addCylinder(root, greyMat, 0.15, 0.17, 1.25, -1.16, 0.73, fz, Math.PI / 2, 0, 0, 12)
    funnel.rotation.z = 0.05
    addCylinder(root, darkMat, 0.155, 0.155, 0.05, -1.16, 0.728, fz - 0.64, Math.PI / 2, 0, 0, 12)
    addCylinder(root, darkMat, 0.18, 0.18, 0.07, -1.15, 0.74, fz + 0.2, Math.PI / 2, 0, 0, 12)
    addBox(root, hangarMat, 0.2, 0.16, 0.55, -1.02, 0.66, fz)
  }

  // 5) 延长甲板支撑梁（舷侧纵梁）
  for (const side of [-1, 1]) {
    addBox(root, greyMat, 0.08, 0.07, 13.2, side * 0.98, 0.64, 0)
  }

  // 6) 舷侧 14cm 炮廓 ×4
  for (const side of [-1, 1] as (1 | -1)[]) {
    addGunEmplacement(root, greyMat, darkMat, side, 1.55)
    addGunEmplacement(root, greyMat, darkMat, side, -1.05)
  }

  // 7) 甲板边缘 25mm 机炮与 8cm 高炮
  for (const [x, z] of [[-0.86, 4.95], [0.86, 4.95], [-0.86, -5.55], [0.86, -5.55]] as [number, number][]) {
    addTripleAa(root, greyMat, darkMat, x, z, DECK_Y + 0.02)
  }
  for (const side of [-1, 1] as (1 | -1)[]) {
    const x = side * 0.82
    const z = -2.15
    addBox(root, greyMat, 0.2, 0.16, 0.22, x, DECK_Y + 0.1, z)
    addCylinder(root, darkMat, 0.035, 0.04, 0.46, x, DECK_Y + 0.26, z, 0, 0, side * (Math.PI / 2 - 0.15), 7)
  }

  // 8) 舷侧救生艇与吊架（左舷）
  for (const bz2 of [-4.4, -5.6]) {
    const boat = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.46, 4, 8), whiteMat)
    boat.rotation.x = Math.PI / 2
    boat.position.set(1.03, 0.56, bz2)
    root.add(boat)
    addBox(root, greyMat, 0.05, 0.26, 0.05, 1.0, 0.68, bz2 - 0.24)
    addBox(root, greyMat, 0.05, 0.26, 0.05, 1.0, 0.68, bz2 + 0.24)
  }

  // 9) 艉部右舷吊车（航空起重机）
  const craneX = -0.95
  const craneZ = -6.5
  addCylinder(root, greyMat, 0.07, 0.09, 0.75, craneX, 0.72, craneZ, 0, 0, 0, 8)
  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 1.15, 6), greyMat)
  boom.position.set(craneX - 0.12, 1.18, craneZ - 0.32)
  boom.rotation.set(0.85, 0, 0.22)
  root.add(boom)
  addCylinder(root, darkMat, 0.016, 0.016, 0.55, craneX - 0.28, 0.88, craneZ - 0.78, 0, 0, 0, 5)

  // 10) 艉部旗杆与海军旗
  addCylinder(root, lightGreyMat, 0.022, 0.03, 1.25, 0, DECK_Y + 0.52, -HALF + 0.15, 0, 0, 0, 6)
  if (flagTex) {
    const flagMat = new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide, roughness: 0.86, metalness: 0 })
    const flagGeo = new THREE.PlaneGeometry(0.52, 0.35)
    flagGeo.translate(-0.26, 0, 0)
    const flag = new THREE.Mesh(flagGeo, flagMat)
    flag.position.set(0.01, DECK_Y + 0.97, -HALF + 0.15)
    flag.rotation.y = -Math.PI / 2
    root.add(flag)
  }

  // 11) 甲板上的两架 B4Y 舰攻（缩小示意，停在艉部）
  addBiplane(root, 0.34, -6.35, 0.08, planeGreenMat, darkMat)
  addBiplane(root, -0.34, -6.95, -0.06, planeGreenMat, darkMat)

  // 12) 艏部锚链与系留桩
  addBox(root, brassMat, 0.06, 0.05, 0.16, 0.27, DECK_Y + 0.03, 6.2)
  addBox(root, brassMat, 0.06, 0.05, 0.16, -0.27, DECK_Y + 0.03, 6.2)
  addBox(root, darkMat, 0.32, 0.02, 0.08, 0, DECK_Y + 0.012, 7.7)

  root.updateMatrixWorld(true)
  return root
}
