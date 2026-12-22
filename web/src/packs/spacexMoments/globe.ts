import * as THREE from 'three'
import dayMapUrl from '@/assets/moments/earth/earth-day-8k.webp'
import nightMapUrl from '@/assets/moments/earth/earth-night-4k.webp'
import cloudsMapUrl from '@/assets/moments/earth/earth-clouds-4k.webp'
import normalMapUrl from '@/assets/moments/earth/earth-normal-4k.webp'
import specularMapUrl from '@/assets/moments/earth/earth-specular-2k.webp'
import marsMapUrl from '@/assets/textures/mars8k.webp'

/** 与 ThreeAdapter 主平行光方向 (5, 3, 5) 保持一致 */
export const MOMENTS_SUN_DIR = new THREE.Vector3(5, 3, 5).normalize()

interface EarthTextureSet {
  day: THREE.Texture
  night: THREE.Texture
  clouds: THREE.Texture
  normal: THREE.Texture
  specular: THREE.Texture
}

let cachedTextures: EarthTextureSet | null = null
let texturesReady: Promise<void> | null = null

function makeTextureSlot(): THREE.Texture {
  const texture = new THREE.Texture()
  // 自定义着色器直接在 sRGB 空间做混合，避免二次解码造成偏暗
  texture.colorSpace = THREE.NoColorSpace
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.ClampToEdgeWrapping
  texture.anisotropy = 8
  return texture
}

function loadTextureInto(slot: THREE.Texture, url: string, onDone?: () => void): void {
  const image = new Image()
  image.decoding = 'async'
  image.onload = () => {
    slot.image = image
    slot.needsUpdate = true
    onDone?.()
  }
  image.onerror = () => onDone?.()
  image.src = url
}

/** 优先加载日面贴图，完成后再并行加载其余贴图，避免云层等大图抢占带宽导致地球长时间不出现 */
function loadEarthTextures(): EarthTextureSet {
  if (cachedTextures) return cachedTextures
  const set: EarthTextureSet = {
    day: makeTextureSlot(),
    night: makeTextureSlot(),
    clouds: makeTextureSlot(),
    normal: makeTextureSlot(),
    specular: makeTextureSlot()
  }
  cachedTextures = set
  texturesReady = new Promise<void>((resolve) => {
    let pending = 4
    const done = (): void => {
      pending -= 1
      if (pending === 0) resolve()
    }
    loadTextureInto(set.day, dayMapUrl, () => {
      loadTextureInto(set.night, nightMapUrl, done)
      loadTextureInto(set.normal, normalMapUrl, done)
      loadTextureInto(set.specular, specularMapUrl, done)
      loadTextureInto(set.clouds, cloudsMapUrl, done)
    })
  })
  return set
}

const EARTH_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vPosW;
  void main() {
    vUv = uv;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vPosW = worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`

const EARTH_FRAGMENT = /* glsl */ `
  uniform sampler2D dayMap;
  uniform sampler2D nightMap;
  uniform sampler2D cloudsMap;
  uniform sampler2D normalMap;
  uniform sampler2D specularMap;
  uniform vec3 sunDir;
  uniform float time;
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vPosW;

  void main() {
    vec3 N = normalize(vNormalW);
    vec3 S = normalize(sunDir);
    vec3 V = normalize(cameraPosition - vPosW);
    float nds = dot(N, S);
    float dayFactor = smoothstep(-0.2, 0.3, nds);
    float lit = clamp(nds, 0.0, 1.0);

    vec2 cloudUv = vec2(fract(vUv.x + time * 0.0011), vUv.y);
    vec3 day = texture2D(dayMap, vUv).rgb;
    vec3 night = texture2D(nightMap, vUv).rgb;
    float cloud = texture2D(cloudsMap, cloudUv).r;
    float ocean = texture2D(specularMap, vUv).r;
    vec3 nm = texture2D(normalMap, vUv).rgb * 2.0 - 1.0;
    float relief = 1.0 + nm.x * 0.22 + nm.y * 0.12;

    vec3 dayCol = day * (0.3 + 0.95 * lit) * mix(1.0, relief, 0.55);
    vec3 nightCol = night * vec3(1.3, 1.14, 0.84) * (1.3 - 0.8 * dayFactor);
    vec3 col = mix(nightCol, dayCol, dayFactor);

    vec3 cloudCol = vec3(1.0, 0.99, 0.97) * (0.1 + 0.95 * lit);
    col = mix(col, cloudCol, clamp(cloud * 0.88, 0.0, 1.0));

    vec3 H = normalize(S + V);
    float spec = pow(max(dot(N, H), 0.0), 72.0) * ocean * (1.0 - cloud * 0.85) * 1.15 * dayFactor;
    col += vec3(0.72, 0.86, 1.0) * spec;

    float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0);
    col += vec3(0.18, 0.44, 1.0) * rim * (0.28 + 0.72 * clamp(nds + 0.28, 0.0, 1.0));

    gl_FragColor = vec4(col, 1.0);
  }
`

const HALO_VERTEX = /* glsl */ `
  varying vec3 vNormalW;
  varying vec3 vPosW;
  void main() {
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vPosW = worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`

const HALO_FRAGMENT = /* glsl */ `
  uniform vec3 glowColor;
  varying vec3 vNormalW;
  varying vec3 vPosW;
  void main() {
    vec3 N = normalize(vNormalW);
    vec3 V = normalize(cameraPosition - vPosW);
    float rim = pow(1.0 - abs(dot(N, V)), 2.6);
    gl_FragColor = vec4(glowColor, rim * 0.62);
  }
`

export interface GlobeHandle {
  root: THREE.Group
  mesh: THREE.Mesh
  halo: THREE.Mesh
  material: THREE.ShaderMaterial
  update: (dt: number, spinRate?: number) => void
  ready: Promise<void>
}

/** 高清地球：8K 地表 + 4K 夜景/云层/法线 + 2K 海面高光，自带大气辉光 */
export function createGlobeEarth(radius: number, sunDir = MOMENTS_SUN_DIR): GlobeHandle {
  const textures = loadEarthTextures()
  const root = new THREE.Group()
  const material = new THREE.ShaderMaterial({
    uniforms: {
      dayMap: { value: textures.day },
      nightMap: { value: textures.night },
      cloudsMap: { value: textures.clouds },
      normalMap: { value: textures.normal },
      specularMap: { value: textures.specular },
      sunDir: { value: sunDir.clone() },
      time: { value: 0 }
    },
    vertexShader: EARTH_VERTEX,
    fragmentShader: EARTH_FRAGMENT
  })
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 96, 64), material)
  root.add(mesh)

  const haloMaterial = new THREE.ShaderMaterial({
    uniforms: { glowColor: { value: new THREE.Color(0.24, 0.56, 1.0) } },
    vertexShader: HALO_VERTEX,
    fragmentShader: HALO_FRAGMENT,
    transparent: true,
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
    depthWrite: false
  })
  const halo = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.045, 64, 48), haloMaterial)
  root.add(halo)

  return {
    root,
    mesh,
    halo,
    material,
    update(dt, spinRate = 0.018) {
      material.uniforms.time.value += dt
      mesh.rotation.y += dt * spinRate
    },
    ready: texturesReady ?? Promise.resolve()
  }
}

export interface MarsHandle {
  root: THREE.Group
  mesh: THREE.Mesh
  update: (dt: number, spinRate?: number) => void
}

/** 火星：8K 表面贴图，不带大气光晕 */
export function createMarsGlobe(radius: number): MarsHandle {
  const root = new THREE.Group()
  const map = new THREE.TextureLoader().load(marsMapUrl)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 8
  const material = new THREE.MeshStandardMaterial({
    map,
    roughness: 0.95,
    metalness: 0,
    emissive: new THREE.Color(0x1a0804),
    emissiveIntensity: 0.12
  })
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 96, 64), material)
  root.add(mesh)

  return {
    root,
    mesh,
    update(dt, spinRate = 0.01) {
      mesh.rotation.y += dt * spinRate
    }
  }
}
