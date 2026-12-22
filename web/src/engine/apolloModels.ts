import * as THREE from 'three'

/**
 * 阿波罗十一号的程序化模型：土星五号、指令/服务舱（CSM）、登月舱（LM）。
 * 全部按真实米制尺寸建模，再乘以比例换算成场景单位，保证各部件的相对比例一致。
 * 只做科普示意，不追求外形细节与蒙皮质感。
 */
export const METER = 0.0016

function whitePaint(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color: 0xe8e9e3, roughness: 0.6, metalness: 0.18 })
}

function darkPaint(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color: 0x1a1e22, roughness: 0.66, metalness: 0.3 })
}

function bareMetal(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color: 0x9aa2a8, roughness: 0.42, metalness: 0.72 })
}

function goldFoil(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color: 0xc7a24a, roughness: 0.68, metalness: 0.45, flatShading: true })
}

function bellMetal(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color: 0x525b62, roughness: 0.4, metalness: 0.86, side: THREE.DoubleSide })
}

/** 喷管：原点在喉部，向 -Y 方向展开 */
function engineBell(radius: number, length: number, scale: number, material: THREE.Material, segments = 20): THREE.Group {
  const group = new THREE.Group()
  const bell = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.42 * scale, radius * scale, length * scale, segments, 1, true),
    material
  )
  bell.position.y = (-length * scale) / 2
  group.add(bell)
  const rim = new THREE.Mesh(new THREE.TorusGeometry(radius * scale, radius * 0.06 * scale, 6, segments), material)
  rim.rotation.x = Math.PI / 2
  rim.position.y = -length * scale
  group.add(rim)
  return group
}

function strut(start: THREE.Vector3, end: THREE.Vector3, radius: number, material: THREE.Material, segments = 6): THREE.Mesh {
  const direction = new THREE.Vector3().subVectors(end, start)
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, direction.length(), segments), material)
  mesh.position.copy(start).add(end).multiplyScalar(0.5)
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize())
  return mesh
}

export interface SaturnVParts {
  /** 一级 S-IC，原点在箭体底部 */
  stage1: THREE.Group
  /** 二级 S-II，原点在该级底部 */
  stage2: THREE.Group
  /** 三级 S-IVB，原点在该级底部 */
  s4b: THREE.Group
  /** 登月舱适配段（SLA） */
  sla: THREE.Group
  /** 逃逸塔 */
  tower: THREE.Group
  /** 各部件的安装高度（场景单位） */
  offsets: { stage2: number; s4b: number; sla: number; csm: number; tower: number }
  height: number
}

/** 土星五号：按 110.6 m 真实高度分部建模，各子级可独立摆位以表现分离。 */
export function buildSaturnV(scale = METER): SaturnVParts {
  const white = whitePaint()
  const dark = darkPaint()
  const metal = bareMetal()
  const bell = bellMetal()
  const h = (meters: number) => meters * scale

  const stage1 = new THREE.Group()
  {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(h(5.05), h(5.05), h(42), 32), white)
    body.position.y = h(21)
    stage1.add(body)
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(h(5.08), h(5.08), h(2.6), 32), dark)
    skirt.position.y = h(1.3)
    stage1.add(skirt)
    for (let index = 0; index < 4; index += 1) {
      const angle = (index * Math.PI) / 2
      const mark = new THREE.Mesh(new THREE.BoxGeometry(h(1.5), h(7), h(0.06)), dark)
      mark.position.set(Math.cos(angle) * h(5.06), h(30), Math.sin(angle) * h(5.06))
      mark.rotation.y = -angle
      stage1.add(mark)
    }
    const layout: Array<[number, number]> = [[0, 0], [1.85, 0], [-1.85, 0], [0, 1.85], [0, -1.85]]
    for (const [x, z] of layout) {
      const item = engineBell(0.95, 3.6, scale, bell)
      item.position.set(h(x), 0, h(z))
      stage1.add(item)
    }
  }

  const stage2 = new THREE.Group()
  {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(h(5.05), h(5.05), h(24.8), 32), white)
    body.position.y = h(12.4)
    stage2.add(body)
    const band = new THREE.Mesh(new THREE.CylinderGeometry(h(5.08), h(5.08), h(1.6), 32), dark)
    band.position.y = h(23.4)
    stage2.add(band)
    const layout: Array<[number, number]> = [[0, 0], [1.4, 0], [-1.4, 0], [0, 1.4], [0, -1.4]]
    for (const [x, z] of layout) {
      const item = engineBell(0.55, 2.7, scale, bell)
      item.position.set(h(x), 0, h(z))
      stage2.add(item)
    }
  }

  const s4b = new THREE.Group()
  {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(h(3.3), h(3.3), h(17.8), 28), white)
    body.position.y = h(8.9)
    s4b.add(body)
    for (const y of [1.5, 16.6]) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(h(3.33), h(3.33), h(0.5), 28), dark)
      band.position.y = h(y)
      s4b.add(band)
    }
    const unit = new THREE.Mesh(new THREE.CylinderGeometry(h(3.34), h(3.34), h(0.9), 28), metal)
    unit.position.y = h(17.35)
    s4b.add(unit)
    const item = engineBell(0.8, 3.2, scale, bell)
    item.position.y = 0
    s4b.add(item)
  }

  const sla = new THREE.Group()
  {
    const adapter = new THREE.Mesh(new THREE.CylinderGeometry(h(1.98), h(3.3), h(8.5), 28), white)
    adapter.position.y = h(4.25)
    sla.add(adapter)
    for (let index = 0; index < 4; index += 1) {
      const angle = (index * Math.PI) / 2 + Math.PI / 4
      const seam = new THREE.Mesh(new THREE.BoxGeometry(h(0.07), h(8.4), h(0.07)), dark)
      seam.position.set(Math.cos(angle) * h(2.6), h(4.25), Math.sin(angle) * h(2.6))
      sla.add(seam)
    }
  }

  const tower = new THREE.Group()
  {
    const corners: THREE.Vector3[] = []
    for (let index = 0; index < 4; index += 1) {
      const angle = (index * Math.PI) / 2 + Math.PI / 4
      corners.push(new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle)))
    }
    for (const corner of corners) {
      const start = corner.clone().multiplyScalar(h(0.85))
      const end = corner.clone().multiplyScalar(h(0.42))
      end.y = h(5)
      tower.add(strut(start, end, h(0.05), metal))
    }
    for (let level = 1; level <= 3; level += 1) {
      const y = h(level * 1.25)
      const radius = h(0.85 - 0.11 * level)
      for (let index = 0; index < 4; index += 1) {
        const a = (index * Math.PI) / 2 + Math.PI / 4
        const b = a + Math.PI / 2
        tower.add(strut(
          new THREE.Vector3(Math.cos(a) * radius, y, Math.sin(a) * radius),
          new THREE.Vector3(Math.cos(b) * radius, y, Math.sin(b) * radius),
          h(0.028),
          metal
        ))
      }
    }
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(h(0.16), h(0.22), h(1), 16), white)
    neck.position.y = h(5.5)
    tower.add(neck)
    const cap = new THREE.Mesh(new THREE.ConeGeometry(h(0.16), h(0.5), 16), white)
    cap.position.y = h(6.2)
    tower.add(cap)
    const nozzle = engineBell(0.18, 0.35, scale, bell, 12)
    nozzle.position.y = h(4.9)
    tower.add(nozzle)
  }

  const offsets = {
    stage2: h(42),
    s4b: h(66.8),
    sla: h(84.6),
    csm: h(93.1),
    tower: h(104.4)
  }

  return { stage1, stage2, s4b, sla, tower, offsets, height: h(110.6) }
}

/** 指令/服务舱：原点在服务舱主发动机喷口处，+Y 为对接方向。 */
export function buildCommandServiceModule(scale = METER): THREE.Group {
  const group = new THREE.Group()
  const white = whitePaint()
  const dark = darkPaint()
  const metal = bareMetal()
  const bell = bellMetal()
  const glass = new THREE.MeshStandardMaterial({ color: 0x0d2434, roughness: 0.2, metalness: 0.5 })
  const h = (meters: number) => meters * scale

  const service = new THREE.Mesh(new THREE.CylinderGeometry(h(1.95), h(1.95), h(7.5), 32), metal)
  service.position.y = h(3.75)
  group.add(service)
  for (let index = 0; index < 4; index += 1) {
    const angle = (index * Math.PI) / 2 + Math.PI / 4
    const panel = new THREE.Mesh(new THREE.BoxGeometry(h(1.05), h(4.6), h(0.06)), white)
    panel.position.set(Math.cos(angle) * h(1.98), h(3.9), Math.sin(angle) * h(1.98))
    panel.rotation.y = -angle
    group.add(panel)
  }
  group.add(engineBell(1.05, 3, scale, bell))

  const heatShield = new THREE.Mesh(new THREE.CylinderGeometry(h(1.97), h(1.97), h(0.24), 32), dark)
  heatShield.position.y = h(7.6)
  group.add(heatShield)
  const command = new THREE.Mesh(new THREE.CylinderGeometry(h(0.55), h(1.95), h(3.2), 32), white)
  command.position.y = h(9.1)
  group.add(command)

  for (const x of [-0.62, 0.62]) {
    const window = new THREE.Mesh(new THREE.CircleGeometry(h(0.34), 16), glass)
    window.position.set(h(x), h(9.85), h(1.05))
    window.rotation.x = -0.5
    group.add(window)
  }

  const tunnel = new THREE.Mesh(new THREE.CylinderGeometry(h(0.5), h(0.5), h(0.45), 20), metal)
  tunnel.position.y = h(10.95)
  group.add(tunnel)
  const ring = new THREE.Mesh(new THREE.TorusGeometry(h(0.52), h(0.07), 8, 24), dark)
  ring.rotation.x = Math.PI / 2
  ring.position.y = h(11.18)
  group.add(ring)

  for (let index = 0; index < 4; index += 1) {
    const angle = (index * Math.PI) / 2
    const block = new THREE.Mesh(new THREE.BoxGeometry(h(0.5), h(0.4), h(0.35)), white)
    block.position.set(Math.cos(angle) * h(1.75), h(6.6), Math.sin(angle) * h(1.75))
    block.rotation.y = -angle
    group.add(block)
    const nozzle = engineBell(0.14, 0.28, scale, bell, 10)
    nozzle.position.set(Math.cos(angle) * h(1.75), h(6.4), Math.sin(angle) * h(1.75))
    group.add(nozzle)
  }
  return group
}

export interface LunarModuleParts {
  /** 下降级，原点在着陆脚底面 */
  descent: THREE.Group
  /** 上升级，原点在该级底面 */
  ascent: THREE.Group
  /** 上升级底面的安装高度（场景单位） */
  ascentBaseY: number
}

/** 登月舱：下降级在下、上升级在上，整体 +Y 朝上，底面永远背向月面。 */
export function buildLunarModule(scale = METER): LunarModuleParts {
  const gold = goldFoil()
  const white = whitePaint()
  const dark = darkPaint()
  const metal = bareMetal()
  const bell = bellMetal()
  const glass = new THREE.MeshStandardMaterial({ color: 0x10303f, roughness: 0.16, metalness: 0.5, side: THREE.DoubleSide })
  const h = (meters: number) => meters * scale

  const descent = new THREE.Group()
  {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(h(2.05), h(2.05), h(2.4), 8), gold)
    body.position.y = h(2.2)
    body.rotation.y = Math.PI / 8
    descent.add(body)
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(h(2.12), h(2.12), h(0.18), 8), white)
    deck.position.y = h(3.5)
    deck.rotation.y = Math.PI / 8
    descent.add(deck)
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(h(1.92), h(1.92), h(0.2), 8), dark)
    floor.position.y = h(1.05)
    floor.rotation.y = Math.PI / 8
    descent.add(floor)

    for (let index = 0; index < 8; index += 1) {
      const angle = (index * Math.PI) / 4
      const foil = new THREE.Mesh(new THREE.BoxGeometry(h(1.5), h(2.1), h(0.07)), index % 2 === 0 ? gold : white)
      foil.position.set(Math.sin(angle) * h(2.02), h(2.2), Math.cos(angle) * h(2.02))
      foil.rotation.y = angle
      descent.add(foil)
    }

    const engine = engineBell(0.72, 0.95, scale, bell)
    engine.position.y = h(1.05)
    descent.add(engine)

    for (let index = 0; index < 4; index += 1) {
      const angle = (index * Math.PI) / 2 + Math.PI / 4
      const dir = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle))
      const hip = dir.clone().multiplyScalar(h(1.75))
      hip.y = h(3.1)
      const foot = dir.clone().multiplyScalar(h(4.3))
      foot.y = h(0.16)
      descent.add(strut(hip, foot, h(0.1), metal, 8))
      const brace = dir.clone().multiplyScalar(h(1.5))
      brace.y = h(1.35)
      const mid = dir.clone().multiplyScalar(h(3.1))
      mid.y = h(1.55)
      descent.add(strut(brace, mid, h(0.055), metal, 6))
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(h(0.52), h(0.62), h(0.12), 20), metal)
      pad.position.copy(foot)
      descent.add(pad)
    }

    for (let index = 0; index < 2; index += 1) {
      const porch = new THREE.Mesh(new THREE.BoxGeometry(h(1.3), h(0.1), h(0.7)), metal)
      porch.position.set(h(0), h(3.72), h(2.1 + index * 0.28))
      descent.add(porch)
    }
    descent.add(strut(new THREE.Vector3(0, h(3.6), h(2.3)), new THREE.Vector3(0, h(0.4), h(2.95)), h(0.03), metal))
    descent.add(strut(new THREE.Vector3(h(0.35), h(3.6), h(2.3)), new THREE.Vector3(h(0.35), h(0.4), h(2.95)), h(0.03), metal))
  }

  const ascent = new THREE.Group()
  {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(h(1.35), h(1.85), h(2.3), 8), metal)
    body.position.y = h(1.15)
    body.rotation.y = Math.PI / 8
    ascent.add(body)
    const shoulder = new THREE.Mesh(new THREE.CylinderGeometry(h(1.15), h(1.35), h(0.5), 8), white)
    shoulder.position.y = h(2.55)
    shoulder.rotation.y = Math.PI / 8
    ascent.add(shoulder)
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(h(0.95), h(1.15), h(0.25), 8), white)
    roof.position.y = h(2.92)
    roof.rotation.y = Math.PI / 8
    ascent.add(roof)

    for (const x of [-0.62, 0.62]) {
      const window = new THREE.Mesh(new THREE.PlaneGeometry(h(0.62), h(0.52)), glass)
      window.position.set(h(x), h(1.75), h(1.62))
      window.rotation.x = -0.18
      window.rotation.y = x < 0 ? -0.3 : 0.3
      ascent.add(window)
    }
    const hatch = new THREE.Mesh(new THREE.BoxGeometry(h(0.85), h(0.8), h(0.08)), dark)
    hatch.position.set(0, h(1.15), h(1.72))
    ascent.add(hatch)

    const drogue = new THREE.Mesh(new THREE.CylinderGeometry(h(0.42), h(0.62), h(0.38), 16), dark)
    drogue.position.y = h(3.22)
    ascent.add(drogue)
    const ring = new THREE.Mesh(new THREE.TorusGeometry(h(0.44), h(0.06), 8, 24), metal)
    ring.rotation.x = Math.PI / 2
    ring.position.y = h(3.42)
    ascent.add(ring)

    for (let index = 0; index < 4; index += 1) {
      const angle = (index * Math.PI) / 2 + Math.PI / 4
      const block = new THREE.Mesh(new THREE.BoxGeometry(h(0.4), h(0.32), h(0.3)), white)
      block.position.set(Math.cos(angle) * h(1.5), h(2.1), Math.sin(angle) * h(1.5))
      block.rotation.y = -angle
      ascent.add(block)
      const nozzle = engineBell(0.11, 0.22, scale, bell, 8)
      nozzle.position.set(Math.cos(angle) * h(1.62), h(2.1), Math.sin(angle) * h(1.62))
      ascent.add(nozzle)
    }

    const antenna = engineBell(0.3, 0.16, scale, metal, 14)
    antenna.rotation.x = Math.PI
    antenna.position.set(h(0.75), h(2.95), h(-0.4))
    ascent.add(antenna)
  }

  return { descent, ascent, ascentBaseY: h(3.62) }
}
