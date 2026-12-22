import * as THREE from 'three'

/**
 * 天问一号任务的程序化占位模型：仅作为模型加载失败时的兜底，不再用于正常展示。
 * 全部按真实米制尺寸建模，再乘以比例换算成场景单位，只做科普示意。
 */
export const MARS_METER = 0.0016

function whitePaint(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color: 0xe9ebee, roughness: 0.58, metalness: 0.16 })
}

function darkPaint(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color: 0x1b2026, roughness: 0.66, metalness: 0.3 })
}

function bareMetal(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color: 0x9aa3ab, roughness: 0.42, metalness: 0.74 })
}

function goldFoil(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color: 0xc9a04c, roughness: 0.62, metalness: 0.52, flatShading: true })
}

function solarMaterial(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: 0x1d3f6b, roughness: 0.34, metalness: 0.55, emissive: 0x081a2c, emissiveIntensity: 0.35
  })
}

/** 喷管：原点在喉部，向 -Y 展开 */
function engineBell(radius: number, length: number, material: THREE.Material): THREE.Group {
  const group = new THREE.Group()
  const bell = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.45, radius, length, 16, 1, true), material)
  bell.position.y = -length / 2
  group.add(bell)
  return group
}

export interface LongMarch5Parts {
  /** 四枚助推器 */
  boosters: THREE.Group
  /** 芯一级 */
  core: THREE.Group
  /** 芯二级 */
  upper: THREE.Group
  /** 整流罩 */
  fairing: THREE.Group
  /** 各部件在箭体总成中的纵向偏移（场景单位） */
  offsets: { boosters: number; core: number; upper: number; fairing: number }
  /** 箭体总高（场景单位） */
  height: number
}

/**
 * 长征五号：芯级直径 5 米、四枚 3.35 米助推器，全长约 57 米。
 * 各部件的局部原点都在自己的底部，便于在场景里表现助推器与芯级分离。
 */
export function buildLongMarch5(scale = MARS_METER): LongMarch5Parts {
  const coreHeight = 33
  const upperHeight = 11
  const fairingHeight = 13

  const core = new THREE.Group()
  const coreBody = new THREE.Mesh(
    new THREE.CylinderGeometry(2.5 * scale, 2.5 * scale, coreHeight * scale, 32),
    whitePaint()
  )
  coreBody.position.y = (coreHeight * scale) / 2
  core.add(coreBody)
  for (const y of [7, 20, 30]) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(2.52 * scale, 2.52 * scale, 0.9 * scale, 32), darkPaint())
    band.position.y = y * scale
    core.add(band)
  }
  for (let index = 0; index < 4; index += 1) {
    const angle = (index * Math.PI) / 2
    const bell = engineBell(0.55 * scale, 2.4 * scale, bareMetal())
    bell.position.set(Math.cos(angle) * 1.4 * scale, 0, Math.sin(angle) * 1.4 * scale)
    core.add(bell)
  }

  const boosters = new THREE.Group()
  for (let index = 0; index < 4; index += 1) {
    const angle = (index * Math.PI) / 2 + Math.PI / 4
    const boosterHeight = 27.6
    const shell = new THREE.Mesh(
      new THREE.CylinderGeometry(1.675 * scale, 1.675 * scale, boosterHeight * scale, 24),
      whitePaint()
    )
    shell.position.y = (boosterHeight * scale) / 2
    const nose = new THREE.Mesh(new THREE.ConeGeometry(1.675 * scale, 3.4 * scale, 24), whitePaint())
    nose.position.y = (boosterHeight + 1.7) * scale
    const bell = engineBell(0.68 * scale, 2.2 * scale, bareMetal())
    const housing = new THREE.Group()
    housing.add(shell, nose, bell)
    housing.position.set(Math.cos(angle) * 4.15 * scale, 0, Math.sin(angle) * 4.15 * scale)
    boosters.add(housing)
  }

  const upper = new THREE.Group()
  const upperBody = new THREE.Mesh(
    new THREE.CylinderGeometry(2.5 * scale, 2.5 * scale, upperHeight * scale, 32),
    whitePaint()
  )
  upperBody.position.y = (upperHeight * scale) / 2
  const upperBell = engineBell(0.42 * scale, 1.6 * scale, bareMetal())
  upper.add(upperBody, upperBell)

  const fairing = new THREE.Group()
  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(2.6 * scale, 2.6 * scale, 9 * scale, 32, 1, true),
    whitePaint()
  )
  barrel.position.y = 4.5 * scale
  const tip = new THREE.Mesh(new THREE.ConeGeometry(2.6 * scale, 4 * scale, 32), whitePaint())
  tip.position.y = 11 * scale
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(2.62 * scale, 2.62 * scale, 0.5 * scale, 32), darkPaint())
  stripe.position.y = 0.9 * scale
  fairing.add(barrel, tip, stripe)

  return {
    boosters,
    core,
    upper,
    fairing,
    offsets: {
      boosters: 0,
      core: 0,
      upper: coreHeight * scale,
      fairing: (coreHeight + upperHeight) * scale
    },
    height: (coreHeight + upperHeight + fairingHeight) * scale
  }
}

/**
 * 祝融号火星车：六轮、四片太阳翼、桅杆相机与高增益天线。
 * 局部原点在着地平面，车头朝 +Z，便于沿火星表面行驶。
 */
export function buildZhurong(scale = MARS_METER): THREE.Group {
  const group = new THREE.Group()

  // 车体与底盘
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.0 * scale, 0.4 * scale, 1.45 * scale), goldFoil())
  body.position.y = 0.72 * scale
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.22 * scale, 0.1 * scale, 1.7 * scale), darkPaint())
  chassis.position.y = 0.5 * scale
  group.add(body, chassis)

  // 蝴蝶形太阳翼：每侧内外各一片，外片略抬起
  for (const side of [-1, 1]) {
    const inner = new THREE.Mesh(new THREE.BoxGeometry(0.52 * scale, 0.03 * scale, 1.05 * scale), solarMaterial())
    inner.position.set(side * 0.82 * scale, 0.94 * scale, 0)
    inner.rotation.z = side * 0.08
    const outer = new THREE.Mesh(new THREE.BoxGeometry(0.5 * scale, 0.03 * scale, 1.05 * scale), solarMaterial())
    outer.position.set(side * 1.38 * scale, 1.0 * scale, 0)
    outer.rotation.z = side * 0.16
    group.add(inner, outer)
  }

  // 六轮：轮胎 + 轮毂 + 悬架
  for (const side of [-1, 1]) {
    for (const z of [-0.55, 0, 0.55]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.19 * scale, 0.19 * scale, 0.15 * scale, 16), darkPaint())
      wheel.rotation.z = Math.PI / 2
      wheel.position.set(side * 0.68 * scale, 0.19 * scale, z * scale)
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.085 * scale, 0.085 * scale, 0.17 * scale, 12), bareMetal())
      hub.rotation.z = Math.PI / 2
      hub.position.copy(wheel.position)
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.18 * scale, 0.05 * scale, 0.06 * scale), bareMetal())
      arm.position.set(side * 0.56 * scale, 0.34 * scale, z * scale)
      arm.rotation.z = side * 0.5
      group.add(wheel, hub, arm)
    }
  }

  // 桅杆、导航相机与激光探测头
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.045 * scale, 0.045 * scale, 0.62 * scale, 10), bareMetal())
  mast.position.set(0.22 * scale, 1.2 * scale, 0.55 * scale)
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.32 * scale, 0.16 * scale, 0.2 * scale), whitePaint())
  head.position.set(0.22 * scale, 1.52 * scale, 0.6 * scale)
  group.add(mast, head)
  for (const x of [0.15, 0.29]) {
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.04 * scale, 0.04 * scale, 0.06 * scale, 10), darkPaint())
    lens.rotation.x = Math.PI / 2
    lens.position.set(x * scale, 1.52 * scale, 0.71 * scale)
    group.add(lens)
  }
  const laser = new THREE.Mesh(new THREE.BoxGeometry(0.22 * scale, 0.16 * scale, 0.2 * scale), goldFoil())
  laser.position.set(-0.2 * scale, 1.02 * scale, 0.7 * scale)
  group.add(laser)

  // 高增益天线与尾部设备
  const dish = new THREE.Mesh(new THREE.ConeGeometry(0.22 * scale, 0.14 * scale, 14, 1, true), bareMetal())
  dish.rotation.x = -Math.PI / 2
  dish.position.set(-0.28 * scale, 1.12 * scale, -0.62 * scale)
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025 * scale, 0.025 * scale, 0.34 * scale, 8), bareMetal())
  pole.position.set(-0.28 * scale, 0.95 * scale, -0.62 * scale)
  group.add(dish, pole)

  return group
}
