import * as THREE from 'three'
import { Water } from 'three/addons/objects/Water.js'
import waterNormalsUrl from '@/assets/ww2/waternormals.jpg'

export interface StagePalette {
  zenith: number
  horizon: number
  sunColor: number
  sunDir: [number, number, number]
  deep: number
  shallow: number
  hemiSky: number
  hemiGround: number
  dirColor: number
  dirIntensity: number
  cloudColor: number
  cloudOpacity: number
}

/** 序幕与五幕对应的天空 / 海面 / 光照配色：拂晓前 → 暮色设伏 → 拂晓 → 上午 → 正午 → 午后 */
export const PALETTES: Record<string, StagePalette> = {
  prologue: {
    zenith: 0x28568f, horizon: 0xe8bd98, sunColor: 0xffe0bd, sunDir: [0.45, 0.22, 0.86],
    deep: 0x041f45, shallow: 0x0a3a70, hemiSky: 0xb4c9ea, hemiGround: 0x53657a,
    dirColor: 0xfff0dc, dirIntensity: 2.5, cloudColor: 0xf6d9bd, cloudOpacity: 0.4
  },
  prelude: {
    zenith: 0x0a1630, horizon: 0x4a4a6a, sunColor: 0xffb07a, sunDir: [0.58, 0.07, 0.81],
    deep: 0x051c3c, shallow: 0x0a315f, hemiSky: 0x3b4c70, hemiGround: 0x141c2c,
    dirColor: 0xffb184, dirIntensity: 1.15, cloudColor: 0x5d607f, cloudOpacity: 0.32
  },
  contact: {
    zenith: 0x1d3a6b, horizon: 0xff9a66, sunColor: 0xffd0a0, sunDir: [0.62, 0.1, 0.78],
    deep: 0x07244a, shallow: 0x0d3b6e, hemiSky: 0x7388b0, hemiGround: 0x2a3145,
    dirColor: 0xffc190, dirIntensity: 1.75, cloudColor: 0xffc7a6, cloudOpacity: 0.4
  },
  firstWave: {
    zenith: 0x235a9e, horizon: 0xa9cdea, sunColor: 0xfff3dd, sunDir: [0.36, 0.42, 0.83],
    deep: 0x062850, shallow: 0x0c437c, hemiSky: 0xa3c6ff, hemiGround: 0x3a4858,
    dirColor: 0xfff5e4, dirIntensity: 2.0, cloudColor: 0xf4f7fb, cloudOpacity: 0.42
  },
  torpedo: {
    zenith: 0x235ca8, horizon: 0xa9cfe8, sunColor: 0xfff6e6, sunDir: [0.32, 0.6, 0.73],
    deep: 0x072b57, shallow: 0x0d4680, hemiSky: 0xa9cbff, hemiGround: 0x3c4b5c,
    dirColor: 0xfff8ec, dirIntensity: 2.15, cloudColor: 0xf6f9fc, cloudOpacity: 0.38
  },
  dive: {
    zenith: 0x21589f, horizon: 0xb4d8ee, sunColor: 0xfff8ea, sunDir: [0.26, 0.78, 0.57],
    deep: 0x072d5a, shallow: 0x0d4a84, hemiSky: 0xb2d2ff, hemiGround: 0x3e4e60,
    dirColor: 0xfffaf0, dirIntensity: 2.3, cloudColor: 0xf8fbfe, cloudOpacity: 0.4
  },
  endgame: {
    zenith: 0x274a86, horizon: 0xffb07a, sunColor: 0xffcf9a, sunDir: [0.56, 0.34, 0.75],
    deep: 0x08284f, shallow: 0x0d3e72, hemiSky: 0x8ea2c6, hemiGround: 0x2f3746,
    dirColor: 0xffc796, dirIntensity: 1.85, cloudColor: 0xffd2b0, cloudOpacity: 0.42
  }
}

function makeCloudTexture(): THREE.CanvasTexture {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  ctx.clearRect(0, 0, size, size)
  const blobs = [
    [0.5, 0.55, 0.34], [0.33, 0.6, 0.24], [0.68, 0.62, 0.26],
    [0.44, 0.42, 0.24], [0.6, 0.45, 0.2], [0.24, 0.66, 0.16], [0.78, 0.68, 0.16]
  ]
  for (const [cx, cy, r] of blobs) {
    const g = ctx.createRadialGradient(cx * size, cy * size, 0, cx * size, cy * size, r * size)
    g.addColorStop(0, 'rgba(255,255,255,0.55)')
    g.addColorStop(0.55, 'rgba(255,255,255,0.28)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, size, size)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

const SKY_VERT = /* glsl */ `
varying vec3 vDir;
void main() {
  // 天球跟随相机，保证大尺度序幕镜头（相机离原点上千米）也不会被远裁面切出黑角
  vec4 world = modelMatrix * vec4(position, 1.0);
  vec3 dir = world.xyz;
  world.xyz += cameraPosition;
  vDir = normalize(dir);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`

const SKY_FRAG = /* glsl */ `
uniform vec3 uZenith;
uniform vec3 uHorizon;
uniform vec3 uSunColor;
uniform vec3 uSunDir;
varying vec3 vDir;
void main() {
  vec3 d = normalize(vDir);
  float h = clamp(d.y, 0.0, 1.0);
  vec3 col = mix(uHorizon, uZenith, pow(h, 0.52));
  float sd = max(dot(d, uSunDir), 0.0);
  col += uSunColor * pow(sd, 1400.0) * 4.0;
  col += uSunColor * pow(sd, 16.0) * 0.3;
  col += uSunColor * pow(sd, 3.0) * 0.09;
  if (d.y < 0.0) col = mix(col, uHorizon, clamp(-d.y * 8.0, 0.0, 1.0));
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`

/** 海天舞台：渐变天空、three.js Water 反射海面（程序化法线贴图）、日光与云层 */
export class MidwayStage {
  readonly sunDir = new THREE.Vector3(0.3, 0.5, 0.8).normalize()
  private skyMat: THREE.ShaderMaterial
  private water: Water
  private waterMat: THREE.ShaderMaterial
  private waterNormalTex: THREE.Texture
  private fog: THREE.Fog
  private hemi: THREE.HemisphereLight
  private sun: THREE.DirectionalLight
  private fill: THREE.DirectionalLight
  private clouds: THREE.Sprite[] = []
  private cloudTex: THREE.CanvasTexture
  private cloudMaterial: THREE.SpriteMaterial
  private time = 0

  constructor(private scene: THREE.Scene) {
    const skyGeo = new THREE.SphereGeometry(1400, 32, 18)
    this.skyMat = new THREE.ShaderMaterial({
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uZenith: { value: new THREE.Color(0x2a5fa8) },
        uHorizon: { value: new THREE.Color(0xb9d5ea) },
        uSunColor: { value: new THREE.Color(0xfff3dd) },
        uSunDir: { value: this.sunDir.clone() }
      }
    })
    const sky = new THREE.Mesh(skyGeo, this.skyMat)
    sky.frustumCulled = false
    sky.renderOrder = -10
    scene.add(sky)

    // three.js Water（MIT）：平面镜反射 + 多尺度法线扰动波光；法线贴图为本项目程序化生成的平铺贴图
    this.waterNormalTex = new THREE.TextureLoader().load(waterNormalsUrl)
    this.waterNormalTex.wrapS = THREE.RepeatWrapping
    this.waterNormalTex.wrapT = THREE.RepeatWrapping
    const waterGeo = new THREE.PlaneGeometry(3600, 3600)
    this.water = new Water(waterGeo, {
      textureWidth: 512,
      textureHeight: 512,
      waterNormals: this.waterNormalTex,
      sunDirection: this.sunDir.clone(),
      sunColor: 0xfff3dd,
      waterColor: 0x082a55,
      distortionScale: 0.85,
      fog: true
    })
    this.water.rotation.x = -Math.PI / 2
    this.water.position.y = 0
    this.water.frustumCulled = false
    this.waterMat = this.water.material as THREE.ShaderMaterial
    this.waterMat.uniforms.size.value = 5.5
    // 把环境反射染成深蓝海色并略降反射占比，避免晨昏暖色天空把整片海面染成橙紫
    this.waterMat.fragmentShader = this.waterMat.fragmentShader.replace(
      'vec3 albedo = mix( ( sunColor * diffuseLight * 0.3 + scatter ) * getShadowMask(), reflectionSample + specularLight, reflectance );',
      'vec3 tintedReflection = reflectionSample * vec3( 0.2, 0.42, 0.95 );\n\tvec3 albedo = mix( ( sunColor * diffuseLight * 0.3 + scatter ) * getShadowMask(), tintedReflection + specularLight * vec3( 0.82, 0.9, 1.0 ), reflectance * 0.42 );'
    )
    // 统一压成深蓝海色（线性空间），避免晨昏与正午水色偏灰紫/偏青
    this.waterMat.fragmentShader = this.waterMat.fragmentShader.replace(
      'gl_FragColor = vec4( outgoingLight, alpha );',
      'vec3 deepSea = vec3( 0.003, 0.03, 0.09 );\n\tgl_FragColor = vec4( mix( outgoingLight, deepSea, 0.66 ), alpha );'
    )
    scene.add(this.water)

    // 远处海面融入天际线雾色，避免海天交界生硬
    this.fog = new THREE.Fog(0x7fa6c4, 170, 860)
    scene.fog = this.fog

    this.hemi = new THREE.HemisphereLight(0xa3c6ff, 0x3a4858, 0.95)
    scene.add(this.hemi)
    this.sun = new THREE.DirectionalLight(0xfff5e4, 2.0)
    this.sun.position.copy(this.sunDir).multiplyScalar(120)
    scene.add(this.sun)
    // 反向冷色补光：勾勒舰体背光面与上层建筑轮廓，避免近景显得扁平
    this.fill = new THREE.DirectionalLight(0x9db9e6, 0.55)
    this.fill.position.set(-this.sunDir.x * 90, 55, -this.sunDir.z * 90)
    scene.add(this.fill)

    this.cloudTex = makeCloudTexture()
    this.cloudMaterial = new THREE.SpriteMaterial({
      map: this.cloudTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.4,
      color: 0xffffff
    })
    const seeds = [
      [-220, 78, -160, 190], [150, 62, -240, 230], [280, 92, 40, 260], [-160, 70, 150, 200],
      [60, 110, 300, 280], [-330, 88, 40, 240], [340, 66, -120, 210], [-80, 96, -340, 300],
      [210, 54, 190, 180], [-260, 58, -70, 160], [30, 72, -120, 150], [110, 120, -380, 320]
    ]
    for (const [x, y, z, scale] of seeds) {
      const sprite = new THREE.Sprite(this.cloudMaterial)
      sprite.position.set(x, y, z)
      sprite.scale.set(scale, scale * 0.42, 1)
      this.clouds.push(sprite)
      scene.add(sprite)
    }
    this.applyPalette('prologue')
  }

  applyPalette(id: string): void {
    const p = PALETTES[id] ?? PALETTES.firstWave
    this.sunDir.set(p.sunDir[0], p.sunDir[1], p.sunDir[2]).normalize()
    const zenith = new THREE.Color(p.zenith)
    const horizon = new THREE.Color(p.horizon)
    const sunColor = new THREE.Color(p.sunColor)
    const deep = new THREE.Color(p.deep)
    const shallow = new THREE.Color(p.shallow)
    this.skyMat.uniforms.uZenith.value.copy(zenith)
    this.skyMat.uniforms.uHorizon.value.copy(horizon)
    this.skyMat.uniforms.uSunColor.value.copy(sunColor)
    this.skyMat.uniforms.uSunDir.value.copy(this.sunDir)
    this.waterMat.uniforms.sunDirection.value.copy(this.sunDir)
    this.waterMat.uniforms.sunColor.value.copy(sunColor)
    this.waterMat.uniforms.waterColor.value.copy(deep).lerp(shallow, 0.32)
    // 远处雾色：地平线暖色向深海蓝压暗，避免整片海面被染成橙色
    this.fog.color.copy(horizon).lerp(deep, id === 'prologue' ? 0.78 : 0.62)
    // 序幕舰队按真实尺度拉开（跨度可达十余公里），放宽雾距；五幕仍用近景雾效
    if (id === 'prologue') {
      this.fog.near = 520
      this.fog.far = 3000
    } else {
      this.fog.near = 170
      this.fog.far = 860
    }
    this.hemi.color.set(p.hemiSky)
    this.hemi.groundColor.set(p.hemiGround)
    this.hemi.intensity = 0.95
    this.sun.color.set(p.dirColor)
    this.sun.intensity = p.dirIntensity
    this.sun.position.copy(this.sunDir).multiplyScalar(120)
    this.fill.intensity = id === 'prologue' ? 0.65 : 0.45
    this.fill.position.set(-this.sunDir.x * 90, 55, -this.sunDir.z * 90)
    this.cloudMaterial.color.set(p.cloudColor)
    this.cloudMaterial.opacity = p.cloudOpacity
    // 日光越接近地平线，波光扰动越小；白天开阔海面放大波纹倒影
    this.waterMat.uniforms.distortionScale.value = id === 'dive' || id === 'torpedo' || id === 'firstWave' ? 1.9 : 0.85
  }

  update(dt: number): void {
    this.time += dt
    this.waterMat.uniforms.time.value = this.time * 0.55
    for (let i = 0; i < this.clouds.length; i += 1) {
      const cloud = this.clouds[i]
      cloud.position.x += dt * (0.35 + (i % 3) * 0.12)
      if (cloud.position.x > 420) cloud.position.x = -420
    }
  }

  dispose(): void {
    this.cloudTex.dispose()
    this.cloudMaterial.dispose()
    this.scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh
      if (mesh.isMesh && mesh.material === this.skyMat) {
        mesh.geometry.dispose()
      }
    })
    this.water.removeFromParent()
    this.water.geometry.dispose()
    this.waterMat.dispose()
    this.waterNormalTex.dispose()
    if (this.scene.fog === this.fog) this.scene.fog = null
    this.skyMat.dispose()
  }
}
