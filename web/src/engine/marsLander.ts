import * as THREE from 'three'

/**
 * 天问一号着陆平台（细化版，按 CNSA 实拍影像修正）：
 * 六边形平台顶面按祝融号尺寸放大，四条 A 字着陆腿 + 蜂窝缓冲足垫，
 * 两条平行桁架坡道从平台前缘铰接落地，甲板设备沿周边布置，中央留出整备平面。
 * 全部按真实米制建模，最后乘以 scale 换算成场景单位。
 */
export const LANDER_DECK_TOP_Y = 1.63
export const LANDER_DECK_R = 1.78
export const LANDER_HINGE_Y = 1.5
export const LANDER_HINGE_Z = LANDER_DECK_R * Math.cos(Math.PI / 6) + 0.02
export const LANDER_RAMP_LENGTH = 4.1
export const LANDER_RAMP_END_Y = 0.075
export const LANDER_RAMP_ANGLE = Math.asin((LANDER_HINGE_Y - LANDER_RAMP_END_Y) / LANDER_RAMP_LENGTH)

const TAU = Math.PI * 2

function canvasTexture(width: number, height: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, repeat?: [number, number]): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  draw(ctx, width, height)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping
    tex.wrapT = THREE.RepeatWrapping
    tex.repeat.set(repeat[0], repeat[1])
  }
  tex.anisotropy = 8
  return tex
}

function makeFoilBump(): THREE.CanvasTexture {
  return canvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#888'
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 900; i += 1) {
      const x = Math.random() * w
      const y = Math.random() * h
      const r = 4 + Math.random() * 22
      const v = 80 + Math.floor(Math.random() * 150)
      ctx.fillStyle = `rgba(${v},${v},${v},0.55)`
      ctx.beginPath()
      ctx.ellipse(x, y, r, r * (0.3 + Math.random() * 0.8), Math.random() * TAU, 0, TAU)
      ctx.fill()
    }
    ctx.strokeStyle = 'rgba(240,240,240,0.45)'
    ctx.lineWidth = 1.2
    for (let i = 0; i < 160; i += 1) {
      let x = Math.random() * w
      let y = Math.random() * h
      ctx.beginPath()
      ctx.moveTo(x, y)
      for (let s = 0; s < 3; s += 1) {
        x += (Math.random() - 0.5) * 42
        y += (Math.random() - 0.5) * 42
        ctx.lineTo(x, y)
      }
      ctx.stroke()
    }
  }, [3, 3])
}

function makeFlagTexture(): THREE.CanvasTexture {
  return canvasTexture(300, 200, (ctx, w, h) => {
    ctx.fillStyle = '#c8102e'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#ffde00'
    const star = (cx: number, cy: number, r: number, rot = -Math.PI / 2) => {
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

function standard(color: number, roughness = 0.55, metalness = 0.15, extra: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial {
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
  const bellMaterial = material.clone()
  bellMaterial.side = THREE.DoubleSide
  const bell = lathe(profile, segments, bellMaterial)
  group.add(bell)
  const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, radius * 0.045, 8, segments), material)
  rim.rotation.x = Math.PI / 2
  rim.position.y = -length
  group.add(rim)
  return group
}

export function buildTianwenLander(scale: number): THREE.Group {
  const root = new THREE.Group()
  root.name = 'tianwen-lander'
  const platform = new THREE.Group()
  root.add(platform)

  const foilBump = makeFoilBump()
  const gold = standard(0xc49a3f, 0.52, 0.58, { bumpMap: foilBump, bumpScale: 0.025 })
  const goldDark = standard(0x9a7a32, 0.6, 0.5, { bumpMap: foilBump, bumpScale: 0.02 })
  const white = standard(0xe4e7ea, 0.5, 0.18)
  const dark = standard(0x20252a, 0.62, 0.3)
  const metal = standard(0x9ba4ac, 0.36, 0.8)
  const darkMetal = standard(0x4b545c, 0.42, 0.82)
  const flagTex = makeFlagTexture()

  const UP = new THREE.Vector3(0, 1, 0)
  const addStrut = (a: THREE.Vector3, b: THREE.Vector3, radius: number, material: THREE.Material, segments = 12): THREE.Mesh => {
    const strut = mesh(new THREE.CylinderGeometry(radius, radius, a.distanceTo(b), segments), material)
    strut.position.copy(a).add(b).multiplyScalar(0.5)
    strut.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize())
    platform.add(strut)
    return strut
  }
  const addJoint = (p: THREE.Vector3, radius: number, material: THREE.Material): THREE.Mesh => {
    const joint = mesh(new THREE.SphereGeometry(radius, 16, 12), material, [p.x, p.y, p.z])
    platform.add(joint)
    return joint
  }

  // 平台主体：六边形扁平台，侧面金箔、顶部白色隔热板
  const hullBotY = 0.94
  const hullTopY = 1.56
  const hullH = hullTopY - hullBotY
  const hullCenterY = (hullBotY + hullTopY) / 2
  const hullTopR = 1.85
  const hullBotR = 1.7
  const hull = mesh(new THREE.CylinderGeometry(hullTopR, hullBotR, hullH, 6, 1, false), gold, [0, hullCenterY, 0])
  hull.rotation.y = Math.PI / 6
  platform.add(hull)
  // 底部防热裙与中央发动机
  const skirt = lathe([
    [hullBotR, hullBotY],
    [1.62, 0.86],
    [1.46, 0.76],
    [1.24, 0.68],
    [0.92, 0.62]
  ], 6, goldDark)
  platform.add(skirt)
  platform.add(mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.05, 24), dark, [0, 0.62, 0]))
  const mainEngine = buildBell(0.34, 0.72, darkMetal, 24)
  mainEngine.position.set(0, 0.92, 0)
  platform.add(mainEngine)

  const deckTopY = LANDER_DECK_TOP_Y
  const deckR = LANDER_DECK_R
  const hullMidR = (hullTopR + hullBotR) / 2
  const deck = mesh(new THREE.CylinderGeometry(deckR, deckR, 0.08, 6, 1, false), white, [0, deckTopY - 0.04, 0])
  deck.rotation.y = Math.PI / 6
  platform.add(deck)
  // 六边形边框与侧面加强带
  const faceDist = deckR * Math.cos(Math.PI / 6)
  const hullFaceDist = hullMidR * Math.cos(Math.PI / 6)
  for (let i = 0; i < 6; i += 1) {
    const a = (i * TAU) / 6
    const edge = mesh(new THREE.BoxGeometry(deckR, 0.085, 0.085), metal)
    edge.position.set(Math.sin(a) * faceDist, deckTopY - 0.025, Math.cos(a) * faceDist)
    edge.rotation.y = a
    platform.add(edge)
    for (const y of [hullBotY + 0.08, hullTopY - 0.07]) {
      const band = mesh(new THREE.BoxGeometry(hullMidR, 0.055, 0.045), metal)
      band.position.set(Math.sin(a) * (hullFaceDist + 0.015), y, Math.cos(a) * (hullFaceDist + 0.015))
      band.rotation.y = a
      platform.add(band)
    }
  }

  // 四条着陆腿：A 字形主/副支柱、球铰、蜂窝缓冲器和圆形足垫
  const legAngles = [Math.PI / 4, (Math.PI * 3) / 4, (Math.PI * 5) / 4, (Math.PI * 7) / 4]
  for (const angle of legAngles) {
    const dir = new THREE.Vector3(Math.sin(angle), 0, Math.cos(angle))
    const sideDir = new THREE.Vector3(Math.sin(angle + 0.26), 0, Math.cos(angle + 0.26))
    const hip = dir.clone().multiplyScalar(1.78)
    hip.y = 1.42
    const knee = dir.clone().multiplyScalar(2.18)
    knee.y = 0.72
    const footJoint = dir.clone().multiplyScalar(2.42)
    footJoint.y = 0.36
    const lowerHull = dir.clone().multiplyScalar(1.76)
    lowerHull.y = 1.04
    const sideHull = sideDir.clone().multiplyScalar(1.74)
    sideHull.y = 1.36

    const bracket = mesh(new THREE.BoxGeometry(0.16, 0.2, 0.12), darkMetal)
    bracket.position.set(dir.x * 1.78, 1.36, dir.z * 1.78)
    bracket.rotation.y = angle
    platform.add(bracket)

    addStrut(hip, knee, 0.064, metal)
    addStrut(knee, footJoint, 0.056, darkMetal)
    addStrut(lowerHull, knee, 0.046, metal)
    addStrut(sideHull, knee, 0.04, metal)
    addJoint(hip, 0.09, darkMetal)
    addJoint(knee, 0.078, darkMetal)
    addJoint(footJoint, 0.08, metal)

    const pad = mesh(new THREE.CylinderGeometry(0.37, 0.39, 0.075, 28), metal, [footJoint.x, 0.055, footJoint.z])
    platform.add(pad)
    const padRim = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.028, 8, 28), darkMetal)
    padRim.rotation.x = Math.PI / 2
    padRim.position.set(footJoint.x, 0.095, footJoint.z)
    platform.add(padRim)
    const crush = mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.22, 20), goldDark, [footJoint.x, 0.22, footJoint.z])
    platform.add(crush)
    for (const y of [0.15, 0.22, 0.29]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.014, 6, 20), darkMetal)
      ring.rotation.x = Math.PI / 2
      ring.position.set(footJoint.x, y, footJoint.z)
      platform.add(ring)
    }
  }

  // 两条平行的桁架式驶离坡道：从平台前缘铰接，末端落地；间距匹配祝融号轮距
  const rampLength = LANDER_RAMP_LENGTH
  const hingeY = LANDER_HINGE_Y
  const hingeZ = LANDER_HINGE_Z
  const rampAngle = LANDER_RAMP_ANGLE
  for (const rampX of [-0.65, 0.65]) {
    const ramp = new THREE.Group()
    ramp.position.set(rampX, hingeY, hingeZ)
    ramp.rotation.x = rampAngle
    const width = 0.52
    for (const sx of [-width / 2 + 0.03, width / 2 - 0.03]) {
      const rail = mesh(new THREE.BoxGeometry(0.06, 0.09, rampLength), metal, [sx, 0, rampLength / 2])
      ramp.add(rail)
      const flange = mesh(new THREE.BoxGeometry(0.085, 0.025, rampLength), darkMetal, [sx, 0.052, rampLength / 2])
      ramp.add(flange)
    }
    const rungCount = 14
    for (let k = 0; k < rungCount; k += 1) {
      const z = 0.16 + (k / (rungCount - 1)) * (rampLength - 0.28)
      const rung = mesh(new THREE.BoxGeometry(width - 0.08, 0.032, 0.055), darkMetal, [0, 0.012, z])
      ramp.add(rung)
    }
    const hinge = mesh(new THREE.CylinderGeometry(0.06, 0.06, width + 0.1, 14), darkMetal, [0, 0, 0])
    hinge.rotation.z = Math.PI / 2
    ramp.add(hinge)
    const endBar = mesh(new THREE.BoxGeometry(width, 0.055, 0.08), metal, [0, -0.005, rampLength - 0.04])
    ramp.add(endBar)
    platform.add(ramp)
    const hingeSeat = mesh(new THREE.BoxGeometry(0.16, 0.13, 0.2), metal, [rampX, hingeY - 0.03, hingeZ - 0.06])
    platform.add(hingeSeat)
  }

  // 平台甲板设备：沿周边布置，中央留出完整平面供祝融号停放
  const deckItems: Array<[number, number, number, number, number, THREE.Material]> = [
    [-0.52, -1.43, 0.52, 0.2, 0.22, goldDark],
    [0.08, -1.45, 0.44, 0.22, 0.2, white],
    [-1.42, 0.18, 0.24, 0.18, 0.58, white],
    [1.42, 0.22, 0.24, 0.2, 0.54, gold],
    [1.38, -0.58, 0.26, 0.22, 0.38, metal],
    [-1.38, -0.62, 0.26, 0.2, 0.38, dark],
    [-1.26, 0.96, 0.28, 0.16, 0.3, gold],
    [1.26, 0.96, 0.28, 0.16, 0.3, white]
  ]
  for (const [x, z, w, h, d, mat] of deckItems) {
    platform.add(mesh(new THREE.BoxGeometry(w, h, d), mat, [x, deckTopY + h / 2, z]))
    platform.add(mesh(new THREE.BoxGeometry(w * 0.7, 0.025, d * 0.7), darkMetal, [x, deckTopY + h + 0.012, z]))
  }
  for (const [x, z, r, h] of [[-1.36, 0.68, 0.1, 0.32], [1.34, 0.72, 0.1, 0.3]]) {
    platform.add(mesh(new THREE.CylinderGeometry(r, r, h, 20), metal, [x, deckTopY + h / 2, z]))
    platform.add(mesh(new THREE.SphereGeometry(r, 18, 10, 0, TAU, 0, Math.PI / 2), white, [x, deckTopY + h, z]))
  }
  // 小口径定向天线（短杆安装在左后角，避开祝融号车体与太阳翼）
  platform.add(mesh(new THREE.CylinderGeometry(0.03, 0.038, 0.34, 10), metal, [-1.04, deckTopY + 0.17, -1.16]))
  const dish = new THREE.Mesh(new THREE.SphereGeometry(0.26, 26, 14, 0, TAU, 0, Math.PI * 0.34), white)
  dish.material = white.clone()
  dish.material.side = THREE.DoubleSide
  dish.position.set(-1.04, deckTopY + 0.4, -1.16)
  dish.rotation.x = -0.75
  platform.add(dish)
  const feed = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.21, 8), metal, [-1.04, deckTopY + 0.51, -1.08])
  feed.rotation.x = 0.75
  platform.add(feed)
  // 低矮传感器桅杆（右后角）
  platform.add(mesh(new THREE.CylinderGeometry(0.032, 0.042, 0.44, 10), metal, [1.02, deckTopY + 0.22, -1.18]))
  platform.add(mesh(new THREE.BoxGeometry(0.22, 0.13, 0.17), white, [1.02, deckTopY + 0.48, -1.18]))
  for (const x of [0.97, 1.07]) {
    const lens = mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.045, 12), dark)
    lens.rotation.x = Math.PI / 2
    lens.position.set(x, deckTopY + 0.48, -1.085)
    platform.add(lens)
  }
  for (const [x, z, h] of [[-1.46, -0.98, 0.62], [1.46, -0.98, 0.56]]) {
    platform.add(mesh(new THREE.CylinderGeometry(0.012, 0.016, h, 8), metal, [x, deckTopY + h / 2, z]))
  }
  for (const [x, z, len, rot] of [[-1.18, -0.92, 0.72, 0.08], [1.18, 0.42, 0.7, -0.06]]) {
    const cable = mesh(new THREE.CylinderGeometry(0.016, 0.016, len, 8), dark, [x, deckTopY + 0.028, z])
    cable.rotation.z = Math.PI / 2
    cable.rotation.y = rot
    platform.add(cable)
  }

  // 国旗：贴在侧前方六边形平板上，避开坡道
  const flagAngle = Math.PI / 3
  const flagFaceR = (hullTopR + hullBotR) * 0.5 * Math.cos(Math.PI / 6) + 0.015
  const flag = new THREE.Mesh(
    new THREE.PlaneGeometry(0.54, 0.36),
    new THREE.MeshBasicMaterial({ map: flagTex, side: THREE.DoubleSide })
  )
  flag.position.set(Math.sin(flagAngle) * flagFaceR, 1.25, Math.cos(flagAngle) * flagFaceR)
  flag.rotation.y = flagAngle
  platform.add(flag)

  platform.scale.setScalar(scale)
  return root
}
