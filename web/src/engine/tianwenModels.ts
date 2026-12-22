import * as THREE from 'three'
import { buildTianwenLander } from './marsLander'

/**
 * 天问一号细化模型（已确认版）：
 * 1. 环绕器：六面柱金箔本体 + 2.5 m 高增益定向天线 + 两翼三片太阳翼 + 10 m 雷达偶极天线 + 磁强计伸杆。
 * 2. 着陆过程：进入舱（背罩 + 防热大底）、红白盘缝带主降落伞、折叠状态着陆器与展开后的着陆平台。
 * 全部按真实米制建模，再乘以 meterScale 换算成场景单位。
 */

const TAU = Math.PI * 2
const UP = new THREE.Vector3(0, 1, 0)

function canvasTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  { srgb = true, repeat = [1, 1] as [number, number] } = {}
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  draw(ctx, width, height)
  const tex = new THREE.CanvasTexture(canvas)
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(repeat[0], repeat[1])
  tex.anisotropy = 8
  return tex
}

function makeFoilBump(): THREE.CanvasTexture {
  return canvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#888'
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 1000; i += 1) {
      const x = Math.random() * w
      const y = Math.random() * h
      const r = 4 + Math.random() * 24
      const v = 70 + Math.floor(Math.random() * 170)
      ctx.fillStyle = `rgba(${v},${v},${v},0.55)`
      ctx.beginPath()
      ctx.ellipse(x, y, r, r * (0.25 + Math.random() * 0.85), Math.random() * TAU, 0, TAU)
      ctx.fill()
    }
    ctx.strokeStyle = 'rgba(245,245,245,0.5)'
    ctx.lineWidth = 1.4
    for (let i = 0; i < 180; i += 1) {
      let x = Math.random() * w
      let y = Math.random() * h
      ctx.beginPath()
      ctx.moveTo(x, y)
      for (let s = 0; s < 4; s += 1) {
        x += (Math.random() - 0.5) * 46
        y += (Math.random() - 0.5) * 46
        ctx.lineTo(x, y)
      }
      ctx.stroke()
    }
  }, { srgb: false, repeat: [2, 2] })
}

function makeSolarTexture(): THREE.CanvasTexture {
  return canvasTexture(512, 768, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, w, h)
    bg.addColorStop(0, '#061326')
    bg.addColorStop(0.5, '#0a2140')
    bg.addColorStop(1, '#05101f')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, w, h)
    const cols = 6
    const rows = 12
    const cw = w / cols
    const ch = h / rows
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const x = c * cw + 4
        const y = r * ch + 4
        const g = ctx.createLinearGradient(x, y, x + cw, y + ch)
        g.addColorStop(0, '#123a68')
        g.addColorStop(0.45, '#0a2344')
        g.addColorStop(1, '#0f335d')
        ctx.fillStyle = g
        ctx.fillRect(x, y, cw - 8, ch - 8)
        ctx.strokeStyle = 'rgba(120,165,215,0.3)'
        ctx.lineWidth = 1
        for (let k = 1; k < 5; k += 1) {
          ctx.beginPath()
          ctx.moveTo(x, y + ((ch - 8) * k) / 5)
          ctx.lineTo(x + cw - 8, y + ((ch - 8) * k) / 5)
          ctx.stroke()
        }
        ctx.beginPath()
        ctx.moveTo(x + (cw - 8) / 2, y)
        ctx.lineTo(x + (cw - 8) / 2, y + ch - 8)
        ctx.stroke()
        ctx.fillStyle = 'rgba(190,202,216,0.5)'
        ctx.fillRect(x + cw * 0.18, y, 2, ch - 8)
        ctx.fillRect(x + cw * 0.62, y, 2, ch - 8)
      }
    }
    ctx.strokeStyle = 'rgba(196,205,216,0.58)'
    ctx.lineWidth = 4
    for (let c = 0; c <= cols; c += 1) {
      ctx.beginPath()
      ctx.moveTo(c * cw, 0)
      ctx.lineTo(c * cw, h)
      ctx.stroke()
    }
    for (let r = 0; r <= rows; r += 1) {
      ctx.beginPath()
      ctx.moveTo(0, r * ch)
      ctx.lineTo(w, r * ch)
      ctx.stroke()
    }
  })
}

function makeFlagTexture(): THREE.CanvasTexture {
  return canvasTexture(300, 200, (ctx, w, h) => {
    ctx.fillStyle = '#c8102e'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#ffde00'
    const star = (cx: number, cy: number, r: number, rot = -Math.PI / 2): void => {
      ctx.beginPath()
      for (let i = 0; i < 5; i += 1) {
        const a = rot + (i * TAU) / 5
        const b = a + TAU / 10
        const x1 = cx + Math.cos(a) * r
        const y1 = cy + Math.sin(a) * r
        const x2 = cx + Math.cos(b) * r * 0.4
        const y2 = cy + Math.sin(b) * r * 0.4
        if (i === 0) ctx.moveTo(x1, y1)
        else ctx.lineTo(x1, y1)
        ctx.lineTo(x2, y2)
      }
      ctx.closePath()
      ctx.fill()
    }
    star(w * 0.16, h * 0.3, h * 0.17)
    star(w * 0.3, h * 0.12, h * 0.06, -1.2)
    star(w * 0.34, h * 0.28, h * 0.06, -1.6)
    star(w * 0.32, h * 0.46, h * 0.06, -2.1)
    star(w * 0.25, h * 0.6, h * 0.06, -2.5)
  })
}

function makeDishTexture(): THREE.CanvasTexture {
  return canvasTexture(1024, 1024, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2)
    g.addColorStop(0, '#eef1f4')
    g.addColorStop(0.55, '#dfe5ea')
    g.addColorStop(0.9, '#cfd6dc')
    g.addColorStop(1, '#b9c2ca')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = 'rgba(120,132,144,0.35)'
    ctx.lineWidth = 2
    for (let i = 0; i < 24; i += 1) {
      const a = (i / 24) * TAU
      ctx.beginPath()
      ctx.moveTo(w / 2, h / 2)
      ctx.lineTo(w / 2 + Math.cos(a) * w * 0.5, h / 2 + Math.sin(a) * h * 0.5)
      ctx.stroke()
    }
    for (const r of [0.18, 0.36, 0.54, 0.72, 0.88]) {
      ctx.beginPath()
      ctx.arc(w / 2, h / 2, (r * w) / 2, 0, TAU)
      ctx.stroke()
    }
    for (let i = 0; i < 500; i += 1) {
      const x = Math.random() * w
      const y = Math.random() * h
      ctx.fillStyle = `rgba(255,255,255,${0.02 + Math.random() * 0.04})`
      ctx.fillRect(x, y, 12, 12)
    }
  })
}

function makeAblativeTexture(): THREE.CanvasTexture {
  return canvasTexture(1024, 512, (ctx, w, h) => {
    ctx.fillStyle = '#2b2826'
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 260; i += 1) {
      const x = Math.random() * w
      const y = Math.random() * h
      const r = 8 + Math.random() * 46
      const v = 26 + Math.floor(Math.random() * 58)
      ctx.fillStyle = `rgba(${v + 14},${v + 7},${v},${0.22 + Math.random() * 0.28})`
      ctx.beginPath()
      ctx.ellipse(x, y, r, r * (0.3 + Math.random() * 0.8), Math.random() * TAU, 0, TAU)
      ctx.fill()
    }
    ctx.strokeStyle = 'rgba(95,84,74,0.5)'
    ctx.lineWidth = 1.6
    for (let i = 0; i < 36; i += 1) {
      const x = (i / 36) * w
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, h)
      ctx.stroke()
    }
    for (let i = 0; i < 14; i += 1) {
      const y = (i / 14) * h
      ctx.strokeStyle = 'rgba(18,16,15,0.5)'
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(w, y)
      ctx.stroke()
    }
  })
}

function makeBackshellTexture(): THREE.CanvasTexture {
  return canvasTexture(1024, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, '#d9d8d2')
    g.addColorStop(0.5, '#c9c4b9')
    g.addColorStop(0.82, '#b6a48c')
    g.addColorStop(1, '#9c8467')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 160; i += 1) {
      const x = Math.random() * w
      const y = Math.random() * h
      const r = 10 + Math.random() * 50
      const tone = Math.random() > 0.5 ? '255,250,240' : '120,98,74'
      ctx.fillStyle = `rgba(${tone},${0.03 + Math.random() * 0.05})`
      ctx.beginPath()
      ctx.ellipse(x, y, r, r * 0.5, Math.random() * TAU, 0, TAU)
      ctx.fill()
    }
    ctx.strokeStyle = 'rgba(105,96,84,0.45)'
    ctx.lineWidth = 2
    for (let i = 0; i < 12; i += 1) {
      const x = (i / 12) * w
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, h)
      ctx.stroke()
    }
    for (let i = 1; i < 6; i += 1) {
      const y = (i / 6) * h
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(w, y)
      ctx.stroke()
    }
  })
}

function makeChuteTexture(): THREE.CanvasTexture {
  return canvasTexture(1024, 512, (ctx, w, h) => {
    const gores = 16
    const gw = w / gores
    for (let i = 0; i < gores; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? '#d23a2e' : '#f1ece0'
      ctx.fillRect(i * gw, 0, gw + 1, h)
    }
    ctx.strokeStyle = 'rgba(80,60,50,0.35)'
    ctx.lineWidth = 2
    for (let i = 0; i <= gores; i += 1) {
      ctx.beginPath()
      ctx.moveTo(i * gw, 0)
      ctx.lineTo(i * gw, h)
      ctx.stroke()
    }
    for (let i = 1; i < 8; i += 1) {
      const y = (i / 8) * h
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(w, y)
      ctx.stroke()
    }
    for (let i = 0; i < 80; i += 1) {
      const x = Math.random() * w
      ctx.fillStyle = `rgba(60,40,30,${0.02 + Math.random() * 0.04})`
      ctx.fillRect(x, 0, 2 + Math.random() * 8, h)
    }
  })
}

function makePlumeTexture(): THREE.CanvasTexture {
  return canvasTexture(256, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, 'rgba(255,255,255,0.95)')
    g.addColorStop(0.18, 'rgba(255,238,190,0.85)')
    g.addColorStop(0.48, 'rgba(255,168,86,0.5)')
    g.addColorStop(0.8, 'rgba(255,110,50,0.14)')
    g.addColorStop(1, 'rgba(255,90,40,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 40; i += 1) {
      const x = Math.random() * w
      ctx.fillStyle = `rgba(255,255,255,${0.02 + Math.random() * 0.05})`
      ctx.fillRect(x, 0, 2 + Math.random() * 4, h * (0.4 + Math.random() * 0.5))
    }
  })
}

function makeGlowTexture(): THREE.CanvasTexture {
  return canvasTexture(256, 256, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2)
    g.addColorStop(0, 'rgba(255,236,190,0.95)')
    g.addColorStop(0.28, 'rgba(255,168,80,0.6)')
    g.addColorStop(0.62, 'rgba(230,90,35,0.22)')
    g.addColorStop(1, 'rgba(200,60,20,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
  })
}

function makeDustTexture(): THREE.CanvasTexture {
  return canvasTexture(256, 256, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2)
    g.addColorStop(0, 'rgba(248,196,150,0.8)')
    g.addColorStop(0.5, 'rgba(222,152,104,0.4)')
    g.addColorStop(1, 'rgba(190,116,74,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
  })
}

function standard(
  color: number,
  roughness = 0.5,
  metalness = 0.2,
  extra: THREE.MeshStandardMaterialParameters = {}
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra })
}

function mesh(geometry: THREE.BufferGeometry, material: THREE.Material, position?: [number, number, number]): THREE.Mesh {
  const item = new THREE.Mesh(geometry, material)
  if (position) item.position.set(position[0], position[1], position[2])
  return item
}

function lathe(points: Array<[number, number]>, segments: number, material: THREE.Material): THREE.Mesh {
  return new THREE.Mesh(
    new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.0001), y)), segments),
    material
  )
}

function addStrut(
  parent: THREE.Object3D,
  a: THREE.Vector3,
  b: THREE.Vector3,
  radius: number,
  material: THREE.Material,
  segments = 10
): THREE.Mesh {
  const strut = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, a.distanceTo(b), segments), material)
  strut.position.copy(a).add(b).multiplyScalar(0.5)
  strut.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize())
  parent.add(strut)
  return strut
}

function buildBell(radius: number, length: number, material: THREE.Material, segments = 28): THREE.Group {
  const group = new THREE.Group()
  const profile: Array<[number, number]> = [
    [radius * 0.3, 0],
    [radius * 0.34, -length * 0.2],
    [radius * 0.5, -length * 0.48],
    [radius * 0.74, -length * 0.74],
    [radius * 0.94, -length * 0.92],
    [radius, -length]
  ]
  const bellMaterial = material.clone() as THREE.MeshStandardMaterial
  bellMaterial.side = THREE.DoubleSide
  group.add(lathe(profile, segments, bellMaterial))
  const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, radius * 0.045, 8, segments), material)
  rim.rotation.x = Math.PI / 2
  rim.position.y = -length
  group.add(rim)
  return group
}

/* ------------------------------------------------------------------ */
/* 天问一号环绕器                                                      */
/* ------------------------------------------------------------------ */

export function buildTianwenOrbiter(scale = 1): THREE.Group {
  const root = new THREE.Group()
  root.name = 'tianwen-orbiter'

  const foilBump = makeFoilBump()
  const gold = standard(0xc79a3f, 0.42, 0.72, { bumpMap: foilBump, bumpScale: 0.05 })
  const goldDark = standard(0x92702c, 0.52, 0.62, { bumpMap: foilBump, bumpScale: 0.035 })
  const white = standard(0xe6e9ec, 0.48, 0.18)
  const dark = standard(0x1d2228, 0.58, 0.35)
  const metal = standard(0x9aa4ad, 0.34, 0.82)
  const darkMetal = standard(0x48525a, 0.42, 0.82)
  const dishMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: makeDishTexture(),
    roughness: 0.3,
    metalness: 0.52,
    side: THREE.DoubleSide
  })
  const solarMat = new THREE.MeshStandardMaterial({
    map: makeSolarTexture(),
    color: 0xffffff,
    roughness: 0.28,
    metalness: 0.52,
    emissive: 0x030c18,
    emissiveIntensity: 0.3
  })
  const solarBack = standard(0x6c5a3a, 0.55, 0.5)
  const flagMat = new THREE.MeshBasicMaterial({ map: makeFlagTexture(), side: THREE.DoubleSide })

  // 六面柱本体：外部金箔 + 中心承力结构
  const bus = new THREE.Group()
  root.add(bus)
  const busBody = mesh(new THREE.CylinderGeometry(1.16, 1.16, 2.05, 6, 1, false), gold)
  busBody.rotation.y = Math.PI / 6
  bus.add(busBody)
  for (const y of [-1.02, 1.02]) {
    const cap = mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.1, 6), darkMetal, [0, y, 0])
    cap.rotation.y = Math.PI / 6
    bus.add(cap)
    const trim = mesh(new THREE.CylinderGeometry(1.19, 1.19, 0.035, 6), metal, [0, y + Math.sign(y) * 0.06, 0])
    trim.rotation.y = Math.PI / 6
    bus.add(trim)
  }
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * TAU + Math.PI / 6
    const rib = mesh(new THREE.BoxGeometry(0.07, 1.98, 0.07), darkMetal, [Math.sin(a) * 1.17, 0, Math.cos(a) * 1.17])
    rib.rotation.y = a
    bus.add(rib)
  }
  const topDeck = mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.08, 24), goldDark, [0, 1.09, 0])
  bus.add(topDeck)
  const bottomDeck = mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.08, 24), darkMetal, [0, -1.09, 0])
  bus.add(bottomDeck)
  const mainEngine = buildBell(0.3, 0.66, darkMetal, 24)
  mainEngine.position.set(0, -1.12, 0)
  bus.add(mainEngine)
  const engineSkirtMat = goldDark.clone()
  engineSkirtMat.side = THREE.DoubleSide
  const engineSkirt = mesh(new THREE.CylinderGeometry(0.46, 0.34, 0.22, 24, 1, true), engineSkirtMat, [0, -1.12, 0])
  bus.add(engineSkirt)
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * TAU + Math.PI / 4
    for (const y of [0.86, -0.86]) {
      const pod = mesh(new THREE.BoxGeometry(0.2, 0.16, 0.18), darkMetal, [Math.sin(a) * 1.08, y, Math.cos(a) * 1.08])
      pod.rotation.y = a
      bus.add(pod)
      for (const s of [-1, 1]) {
        const bell = mesh(new THREE.CylinderGeometry(0.028, 0.06, 0.1, 10), metal, [Math.sin(a) * 1.16, y + s * 0.05, Math.cos(a) * 1.16])
        bell.rotation.x = s * 0.5
        bus.add(bell)
      }
    }
  }
  const faceDist = 1.16 * Math.cos(Math.PI / 6)
  const faceAt = (a: number): { x: number; z: number; rot: number } => ({
    x: Math.sin(a) * faceDist,
    z: Math.cos(a) * faceDist,
    rot: a
  })
  const panelSpecs: Array<{ a: number; box: [number, number, number]; y: number; mat: THREE.Material }> = [
    { a: Math.PI, box: [1.0, 0.86, 0.08], y: 0.12, mat: white },
    { a: Math.PI * 0.5, box: [0.62, 0.7, 0.12], y: -0.2, mat: dark },
    { a: Math.PI * 1.5, box: [0.58, 0.62, 0.12], y: -0.15, mat: dark },
    { a: Math.PI / 3, box: [0.4, 0.5, 0.14], y: 0.5, mat: goldDark },
    { a: -Math.PI / 3, box: [0.42, 0.34, 0.14], y: -0.42, mat: white }
  ]
  for (const spec of panelSpecs) {
    const face = faceAt(spec.a)
    const item = mesh(new THREE.BoxGeometry(spec.box[0], spec.box[1], spec.box[2]), spec.mat, [face.x, spec.y, face.z])
    item.rotation.y = face.rot
    bus.add(item)
    if (spec.mat === dark) {
      const lens = mesh(
        new THREE.CylinderGeometry(0.13, 0.16, 0.2, 18),
        darkMetal,
        [face.x + Math.sin(face.rot) * 0.1, spec.y + 0.06, face.z + Math.cos(face.rot) * 0.1]
      )
      lens.rotation.x = Math.PI / 2
      lens.rotation.z = -face.rot
      bus.add(lens)
    }
  }
  const flagFace = faceAt(-Math.PI / 2)
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.28), flagMat)
  flag.position.set(
    flagFace.x + Math.sin(flagFace.rot) * 0.055,
    0.42,
    flagFace.z + Math.cos(flagFace.rot) * 0.055
  )
  flag.rotation.y = flagFace.rot
  bus.add(flag)
  for (const [x, y, len, rot] of [[0.45, 0.75, 0.9, 0.2], [-0.5, -0.7, 0.8, -0.25]] as Array<[number, number, number, number]>) {
    const pipe = mesh(new THREE.CylinderGeometry(0.022, 0.022, len, 8), metal, [x, y, faceDist + 0.06])
    pipe.rotation.z = Math.PI / 2
    pipe.rotation.y = rot
    bus.add(pipe)
  }

  // 2.5 m 口径高增益定向天线（朝 +Z）
  const dishGroup = new THREE.Group()
  dishGroup.position.set(0, 0.06, 1.22)
  root.add(dishGroup)
  const dishR = 1.25
  const dishDepth = 0.4
  const profile: Array<[number, number]> = []
  const steps = 22
  for (let i = 0; i <= steps; i += 1) {
    const r = (i / steps) * dishR
    profile.push([r, dishDepth * (r / dishR) ** 2])
  }
  const dishSurface = lathe(profile, 64, dishMat)
  dishSurface.rotation.x = Math.PI / 2
  dishGroup.add(dishSurface)
  const dishRim = new THREE.Mesh(new THREE.TorusGeometry(dishR, 0.032, 10, 64), metal)
  dishRim.position.z = dishDepth
  dishGroup.add(dishRim)
  for (let i = 0; i < 16; i += 1) {
    const a = (i / 16) * TAU
    const end = new THREE.Vector3(Math.cos(a) * dishR * 0.97, Math.sin(a) * dishR * 0.97, dishDepth * 0.94 - 0.02)
    addStrut(dishGroup, new THREE.Vector3(0, 0, -0.02), end, 0.018, goldDark)
  }
  for (const r of [0.42, 0.84]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.014, 6, 48), goldDark)
    ring.position.z = dishDepth * (r / dishR) ** 2 - 0.02
    dishGroup.add(ring)
  }
  const dishHub = mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.2, 20), gold, [0, 0, 0.02])
  dishHub.rotation.x = Math.PI / 2
  dishGroup.add(dishHub)
  const feedPoint = new THREE.Vector3(0, 0, 0.84)
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * TAU + Math.PI / 2
    addStrut(
      dishGroup,
      new THREE.Vector3(Math.cos(a) * dishR * 0.9, Math.sin(a) * dishR * 0.9, dishDepth * 0.84),
      feedPoint,
      0.016,
      metal,
      8
    )
  }
  const feedHorn = mesh(new THREE.CylinderGeometry(0.1, 0.17, 0.24, 20), gold, [0, 0, 0.86])
  feedHorn.rotation.x = Math.PI / 2
  dishGroup.add(feedHorn)
  const feedCap = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 20), white, [0, 0, 0.74])
  feedCap.rotation.x = Math.PI / 2
  dishGroup.add(feedCap)
  const gimbalBase = mesh(new THREE.BoxGeometry(0.54, 0.54, 0.26), darkMetal, [0, 0, -0.12])
  dishGroup.add(gimbalBase)
  const gimbalJoint = mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.44, 18), metal, [0, 0, -0.06])
  gimbalJoint.rotation.z = Math.PI / 2
  dishGroup.add(gimbalJoint)
  for (const s of [-1, 1]) {
    addStrut(dishGroup, new THREE.Vector3(s * 0.3, 0.16, -0.2), new THREE.Vector3(s * 0.5, 0.1, 0.08), 0.03, darkMetal)
  }

  // 两翼三片太阳翼（沿 ±X 展开，受光面朝 +Z）
  for (const side of [-1, 1]) {
    for (const y of [-0.42, 0.42]) {
      addStrut(root, new THREE.Vector3(side * 1.02, y, -0.18), new THREE.Vector3(side * 1.78, 0, 0), 0.032, metal)
    }
    const rootHinge = mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.34, 16), darkMetal, [side * 1.78, 0, 0])
    rootHinge.rotation.x = Math.PI / 2
    root.add(rootHinge)
    for (let i = 0; i < 3; i += 1) {
      const panelW = 1.14
      const panelH = 1.92
      const cx = side * (1.84 + panelW / 2 + i * (panelW + 0.07))
      const frame = mesh(new THREE.BoxGeometry(panelW, panelH, 0.05), metal, [cx, 0, 0])
      root.add(frame)
      const face = new THREE.Mesh(new THREE.PlaneGeometry(panelW - 0.05, panelH - 0.05), solarMat)
      face.position.set(cx, 0, 0.027)
      root.add(face)
      const back = new THREE.Mesh(new THREE.PlaneGeometry(panelW - 0.05, panelH - 0.05), solarBack)
      back.position.set(cx, 0, -0.027)
      back.rotation.y = Math.PI
      root.add(back)
      for (const sx of [-1, 1]) {
        const strip = mesh(new THREE.BoxGeometry(0.035, panelH, 0.062), darkMetal, [cx + sx * (panelW / 2 - 0.017), 0, 0])
        root.add(strip)
      }
      if (i < 2) {
        const hinge = mesh(
          new THREE.CylinderGeometry(0.04, 0.04, 0.36, 12),
          darkMetal,
          [side * (1.84 + panelW + i * (panelW + 0.07) + 0.035), 0, 0]
        )
        hinge.rotation.x = Math.PI / 2
        root.add(hinge)
      }
    }
  }

  // 次表层探测雷达：两根 10 m 偶极天线，与太阳翼平行
  for (const y of [1.28, -1.28]) {
    const boom = mesh(new THREE.CylinderGeometry(0.03, 0.03, 10, 8), metal, [0, y, -0.18])
    boom.rotation.z = Math.PI / 2
    root.add(boom)
    for (const side of [-1, 1]) {
      const tip = mesh(new THREE.SphereGeometry(0.06, 10, 8), darkMetal, [side * 5, y, -0.18])
      root.add(tip)
    }
    const feed = mesh(new THREE.BoxGeometry(0.18, 0.18, 0.18), goldDark, [0, y, -0.18])
    root.add(feed)
    addStrut(root, new THREE.Vector3(0, Math.sign(y) * 1.02, -0.18), new THREE.Vector3(0, y, -0.18), 0.05, darkMetal)
  }

  // 磁强计伸杆（向左上方伸出）
  const boomStart = new THREE.Vector3(-0.72, 0.86, -0.12)
  const boomDir = new THREE.Vector3(-0.58, 0.76, 0.3).normalize()
  const boomEnd = boomStart.clone().addScaledVector(boomDir, 2.7)
  addStrut(root, boomStart, boomEnd, 0.022, metal, 8)
  addStrut(root, boomStart.clone().lerp(boomEnd, 0.5), boomStart.clone().lerp(boomEnd, 0.62), 0.045, gold, 10)
  const magSensor = mesh(new THREE.BoxGeometry(0.18, 0.18, 0.24), dark, [boomEnd.x, boomEnd.y, boomEnd.z])
  magSensor.quaternion.setFromUnitVectors(UP, boomDir)
  root.add(magSensor)
  const magTip = mesh(
    new THREE.SphereGeometry(0.07, 12, 10),
    white,
    [boomEnd.x + boomDir.x * 0.14, boomEnd.y + boomDir.y * 0.14, boomEnd.z + boomDir.z * 0.14]
  )
  root.add(magTip)

  // 相机与载荷细节
  const telescope = mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.56, 20), white, [-0.35, 0.18, -1.14])
  telescope.rotation.x = Math.PI / 2
  root.add(telescope)
  const telescopeLens = mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.03, 20), dark, [-0.35, 0.18, -1.43])
  telescopeLens.rotation.x = Math.PI / 2
  root.add(telescopeLens)
  for (const x of [0.36, 0.58]) {
    const cam = mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.22, 16), darkMetal, [x, 0.5, -1.12])
    cam.rotation.x = Math.PI / 2
    root.add(cam)
    const lens = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 16), dark, [x, 0.5, -1.24])
    lens.rotation.x = Math.PI / 2
    root.add(lens)
  }
  const lowGain = mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.34, 12), goldDark, [0.42, 1.28, 0.2])
  root.add(lowGain)
  const lowGainCap = mesh(new THREE.SphereGeometry(0.08, 12, 10), white, [0.42, 1.46, 0.2])
  root.add(lowGainCap)

  root.scale.setScalar(scale)
  return root
}

/* ------------------------------------------------------------------ */
/* 天问一号着陆过程模型                                                 */
/* ------------------------------------------------------------------ */

export interface TianwenDescentParts {
  /** 根节点：原点在着陆腿着地面，整体按 meterScale 缩放 */
  root: THREE.Group
  /** 展开后的着陆平台（含双坡道） */
  platform: THREE.Group
  /** 两条驶离坡道，降落过程中收起 */
  ramps: THREE.Group[]
  /** 背罩（含顶部伞舱与降落伞） */
  backshell: THREE.Group
  /** 防热大底 */
  heatshield: THREE.Group
  /** 舱内折叠状态的着陆器（抛大底后、背罩分离前可见） */
  stowed: THREE.Group
  /** 盘缝带主降落伞（挂在背罩顶部） */
  chuteGroup: THREE.Group
  /** 主发动机喷流 */
  plume: THREE.Group
  /** 喷流材质（用于随油门调整透明度） */
  plumeMats: THREE.MeshBasicMaterial[]
  /** 进入段气动加热光晕 */
  entryGlow: THREE.Sprite
  /** 触地扬尘 */
  dusts: THREE.Sprite[]
  /** 背罩下缘相对平台脚底的高度（米） */
  rimY: number
}

export function buildTianwenDescent(meterScale: number): TianwenDescentParts {
  const root = new THREE.Group()
  root.name = 'tianwen-descent'

  const foilBump = makeFoilBump()
  const gold = standard(0xc49a3f, 0.5, 0.6, { bumpMap: foilBump, bumpScale: 0.03 })
  const goldDark = standard(0x99752e, 0.58, 0.52, { bumpMap: foilBump, bumpScale: 0.025 })
  const white = standard(0xe4e7ea, 0.5, 0.18)
  const dark = standard(0x20252a, 0.62, 0.3)
  const metal = standard(0x9ba4ac, 0.36, 0.8)
  const darkMetal = standard(0x4b545c, 0.42, 0.82)
  const ablativeTex = makeAblativeTexture()
  const ablativeMat = new THREE.MeshStandardMaterial({
    map: ablativeTex,
    bumpMap: ablativeTex,
    bumpScale: 0.04,
    color: 0xffffff,
    roughness: 0.86,
    metalness: 0.12,
    side: THREE.DoubleSide
  })
  const backshellMat = new THREE.MeshStandardMaterial({
    map: makeBackshellTexture(),
    color: 0xffffff,
    roughness: 0.42,
    metalness: 0.48,
    side: THREE.DoubleSide
  })
  const chuteTex = makeChuteTexture()
  const chuteMat = new THREE.MeshStandardMaterial({
    map: chuteTex,
    emissive: 0xffffff,
    emissiveMap: chuteTex,
    emissiveIntensity: 0.34,
    color: 0xffffff,
    roughness: 0.72,
    metalness: 0.04,
    side: THREE.DoubleSide
  })

  // 着陆平台（与已确认版本一致，四条着陆腿展开）
  const platform = buildTianwenLander(1)
  platform.visible = false
  root.add(platform)
  const ramps: THREE.Group[] = []
  platform.traverse((obj) => {
    if (obj instanceof THREE.Group && Math.abs(Math.abs(obj.position.x) - 0.65) < 0.02 && Math.abs(obj.position.y - 1.5) < 0.02) {
      ramps.push(obj)
    }
  })

  // 进入舱：背罩 + 防热大底 + 舱内折叠状态的着陆器
  const RIM_Y = 1.05
  const capsuleR = 1.76

  const backshell = new THREE.Group()
  backshell.position.set(0, RIM_Y, 0)
  root.add(backshell)
  const backProfile: Array<[number, number]> = [
    [capsuleR, 0],
    [1.74, 0.18],
    [1.62, 0.56],
    [1.38, 0.98],
    [1.02, 1.32],
    [0.58, 1.54],
    [0.02, 1.62]
  ]
  backshell.add(lathe(backProfile, 64, backshellMat))
  const backRim = new THREE.Mesh(new THREE.TorusGeometry(capsuleR, 0.07, 10, 64), goldDark)
  backRim.rotation.x = Math.PI / 2
  backshell.add(backRim)
  const backBandMat = darkMetal.clone()
  backBandMat.side = THREE.DoubleSide
  const backBand = mesh(new THREE.CylinderGeometry(capsuleR + 0.012, capsuleR + 0.012, 0.12, 64, 1, true), backBandMat, [0, 0.08, 0])
  backshell.add(backBand)
  const canister = mesh(new THREE.CylinderGeometry(0.38, 0.42, 0.22, 28), darkMetal, [0, 1.66, 0])
  backshell.add(canister)
  const canisterLid = mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.04, 28), metal, [0, 1.78, 0])
  backshell.add(canisterLid)
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * TAU + Math.PI / 4
    const pod = mesh(new THREE.BoxGeometry(0.2, 0.14, 0.18), darkMetal, [Math.sin(a) * 1.36, 0.72, Math.cos(a) * 1.36])
    pod.rotation.y = a
    backshell.add(pod)
    const nozzle = mesh(new THREE.CylinderGeometry(0.025, 0.055, 0.12, 10), metal, [Math.sin(a) * 1.44, 0.76, Math.cos(a) * 1.44])
    nozzle.rotation.z = Math.cos(a) * 0.6
    nozzle.rotation.x = -Math.sin(a) * 0.6
    backshell.add(nozzle)
  }
  const topAntenna = mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.3, 10), metal, [0.42, 1.54, -0.36])
  backshell.add(topAntenna)
  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.05, 8, 48), darkMetal)
  innerRing.rotation.x = Math.PI / 2
  innerRing.position.y = 0.05
  backshell.add(innerRing)
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * TAU + Math.PI / 4
    addStrut(backshell, new THREE.Vector3(Math.sin(a) * 1.45, 0.05, Math.cos(a) * 1.45), new THREE.Vector3(0, 0.05, 0), 0.04, darkMetal)
  }

  // 防热大底（原点在背罩下缘平面）
  const heatshield = new THREE.Group()
  heatshield.position.set(0, RIM_Y, 0)
  root.add(heatshield)
  const heatProfile: Array<[number, number]> = [
    [0.02, -0.92],
    [0.36, -0.88],
    [0.78, -0.76],
    [1.18, -0.54],
    [1.52, -0.26],
    [capsuleR, 0]
  ]
  heatshield.add(lathe(heatProfile, 64, ablativeMat))
  const heatRim = new THREE.Mesh(new THREE.TorusGeometry(capsuleR, 0.065, 10, 64), metal)
  heatRim.rotation.x = Math.PI / 2
  heatshield.add(heatRim)
  const heatRing = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.04, 8, 48), goldDark)
  heatRing.rotation.x = Math.PI / 2
  heatRing.position.y = -0.53
  heatshield.add(heatRing)
  const innerShield = lathe(
    [
      [0.02, -0.84],
      [0.36, -0.8],
      [0.78, -0.68],
      [1.18, -0.46],
      [1.5, -0.19],
      [capsuleR - 0.06, 0.04]
    ],
    48,
    goldDark
  )
  heatshield.add(innerShield)

  // 舱内折叠状态的着陆器（抛大底后、背罩分离前可见）
  const stowed = new THREE.Group()
  root.add(stowed)
  stowed.visible = false
  const stowedBody = mesh(new THREE.CylinderGeometry(1.12, 1.22, 0.86, 6), gold, [0, 0.98, 0])
  stowedBody.rotation.y = Math.PI / 6
  stowed.add(stowedBody)
  const stowedSkirtMat = goldDark.clone()
  stowedSkirtMat.side = THREE.DoubleSide
  const stowedSkirt = mesh(new THREE.CylinderGeometry(1.22, 0.98, 0.22, 6, 1, true), stowedSkirtMat, [0, 0.46, 0])
  stowedSkirt.rotation.y = Math.PI / 6
  stowed.add(stowedSkirt)
  const stowedEngine = buildBell(0.32, 0.62, darkMetal, 24)
  stowedEngine.position.set(0, 0.56, 0)
  stowed.add(stowedEngine)
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * TAU + Math.PI / 4
    const dir = new THREE.Vector3(Math.sin(a), 0, Math.cos(a))
    const top = dir.clone().multiplyScalar(1.22)
    top.y = 1.34
    const low = dir.clone().multiplyScalar(1.34)
    low.y = 0.5
    addStrut(stowed, top, low, 0.06, metal)
    addStrut(stowed, top.clone().add(new THREE.Vector3(0, -0.08, 0)), dir.clone().multiplyScalar(1.46).setY(1.0), 0.05, darkMetal)
    const pad = mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.06, 20), darkMetal, [low.x, low.y - 0.06, low.z])
    pad.rotation.z = -Math.cos(a) * 0.35
    stowed.add(pad)
  }
  for (const [x, z] of [[-0.7, -0.5], [0.68, -0.56], [-0.66, 0.56], [0.72, 0.52]]) {
    stowed.add(mesh(new THREE.BoxGeometry(0.3, 0.2, 0.26), white, [x, 0.48, z]))
  }

  // 盘缝带主降落伞（锯齿形带，红白相间，48 根伞绳）
  const chuteGroup = new THREE.Group()
  chuteGroup.position.set(0, 1.8, 0)
  backshell.add(chuteGroup)
  const CANOPY_BASE_Y = 9.0
  const diskPoints: Array<[number, number]> = []
  for (let i = 0; i <= 18; i += 1) {
    const r = (i / 18) * 4.8
    diskPoints.push([r, 12.2 - 1.3 * (r / 4.8) ** 2])
  }
  chuteGroup.add(lathe(diskPoints, 64, chuteMat))
  const band = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 6.6, 1.35, 64, 1, true), chuteMat)
  band.position.y = CANOPY_BASE_Y + 0.675
  chuteGroup.add(band)
  const teeth = 48
  const positions: number[] = []
  const colors: number[] = []
  const red = new THREE.Color('#d23a2e')
  const cream = new THREE.Color('#f1ece0')
  for (let i = 0; i < teeth; i += 1) {
    const a0 = (i / teeth) * TAU
    const a1 = ((i + 1) / teeth) * TAU
    const am = (a0 + a1) / 2
    const top0 = [Math.sin(a0) * 6.6, CANOPY_BASE_Y, Math.cos(a0) * 6.6]
    const top1 = [Math.sin(a1) * 6.6, CANOPY_BASE_Y, Math.cos(a1) * 6.6]
    const tip = [Math.sin(am) * 6.95, CANOPY_BASE_Y - 0.5, Math.cos(am) * 6.95]
    positions.push(...top0, ...top1, ...tip)
    const color = i % 2 === 0 ? red : cream
    for (let k = 0; k < 3; k += 1) colors.push(color.r, color.g, color.b)
  }
  const toothGeo = new THREE.BufferGeometry()
  toothGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  toothGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  toothGeo.computeVertexNormals()
  const toothMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.04, side: THREE.DoubleSide })
  chuteGroup.add(new THREE.Mesh(toothGeo, toothMat))
  const linePositions: number[] = []
  for (let i = 0; i < 48; i += 1) {
    const a = (i / 48) * TAU
    const r = 6.45
    linePositions.push(Math.sin(a) * r, CANOPY_BASE_Y + 0.06, Math.cos(a) * r, 0, 0.04, 0)
  }
  const lineGeo = new THREE.BufferGeometry()
  lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3))
  const lines = new THREE.LineSegments(lineGeo, new THREE.LineBasicMaterial({ color: 0xe9e4d8, transparent: true, opacity: 0.88 }))
  chuteGroup.add(lines)
  const apexCap = mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.08, 20), goldDark, [0, 12.22, 0])
  chuteGroup.add(apexCap)
  for (const r of [2.4, 4.75]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.035, 6, 48), darkMetal)
    ring.rotation.x = Math.PI / 2
    ring.position.y = 12.2 - 1.3 * (r / 4.8) ** 2
    chuteGroup.add(ring)
  }
  chuteGroup.add(mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.28, 8), darkMetal, [0, 0.12, 0]))
  chuteGroup.visible = false

  // 主发动机喷流
  const plumeTex = makePlumeTexture()
  const plumeMats: THREE.MeshBasicMaterial[] = []
  const makePlumeMat = (extra: THREE.MeshBasicMaterialParameters = {}): THREE.MeshBasicMaterial => {
    const mat = new THREE.MeshBasicMaterial({
      map: plumeTex,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      ...extra
    })
    mat.userData.baseOpacity = mat.opacity
    plumeMats.push(mat)
    return mat
  }
  const plume = new THREE.Group()
  const plumeOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.95, 3.8, 24, 1, true), makePlumeMat())
  plumeOuter.position.y = 0.2 - 1.9
  plume.add(plumeOuter)
  const plumeCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.38, 1.8, 18, 1, true),
    makePlumeMat({ color: 0xdcecff, opacity: 0.75 })
  )
  plumeCore.position.y = 0.2 - 0.9
  plume.add(plumeCore)
  const plumeGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: makeGlowTexture(),
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  )
  plumeGlow.position.set(0, 0.22, 0)
  plumeGlow.scale.set(1.5, 1.5, 1)
  plume.add(plumeGlow)
  plume.visible = false
  root.add(plume)

  // 气动加热光晕（进入段）
  const entryGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: makeGlowTexture(),
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  )
  entryGlow.position.set(0, 0.28, 0)
  entryGlow.scale.set(4.2, 3.6, 1)
  root.add(entryGlow)

  // 触地扬尘
  const dustTex = makeDustTexture()
  const dusts: THREE.Sprite[] = []
  for (let i = 0; i < 10; i += 1) {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: dustTex, transparent: true, opacity: 0, depthWrite: false })
    )
    sprite.userData.angle = (i / 10) * TAU
    sprite.userData.radius = 2.2 + (i % 3) * 0.5
    sprite.visible = false
    root.add(sprite)
    dusts.push(sprite)
  }

  root.scale.setScalar(meterScale)
  return { root, platform, ramps, backshell, heatshield, stowed, chuteGroup, plume, plumeMats, entryGlow, dusts, rimY: RIM_Y }
}
