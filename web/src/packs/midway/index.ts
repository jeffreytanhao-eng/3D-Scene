import type { ScenePack } from '../types'
import { MIDWAY_STEPS } from './timeline'
import { MIDWAY_CARD } from './card'
import { MIDWAY_TARGETS } from './targets'
import { createMidwayCardModel, type MidwayModelKey } from './models'

const cardModel = (key: MidwayModelKey) => () => createMidwayCardModel(key)

/**
 * 中途岛海战（Battle of Midway）序幕 + 五幕场景包。
 * 序幕分段交代日军机动部队、中途岛岸基航空兵、美军两支特混舰队与双方指挥官；每幕以左右双卡展示指挥官肖像与历史照片，3D 舞台按历史时间线推进。
 * 模型来源与许可记录在仓库根目录 THIRD_PARTY_NOTICES.md。
 */
const pack: ScenePack = {
  id: 'midway',
  version: '1.1.0',
  engine: 'space',
  accent: '#d9a45b',
  order: 10,
  title: { zh: '中途岛海战', en: 'Battle of Midway' },
  tag: { zh: '1942 · 太平洋战争的转折点', en: '1942 · Turning point of the Pacific War' },
  enabled: true,
  audio: { track: 'ambient', stepTracks: { prologue: 'prologue' } },
  end: { keepAnimating: true, freeLook: true },
  camera: { freeLook: { minDistance: 3, maxDistance: 420 } },
  steps: MIDWAY_STEPS,
  runtime: (scene) =>
    import('./scene').then(({ MidwayScene }) => new MidwayScene(scene)),
  card: MIDWAY_CARD,
  models: {
    enterprise: cardModel('enterprise'),
    akagi: cardModel('akagi'),
    kaga: cardModel('kaga'),
    yamato: cardModel('yamato'),
    hornet: cardModel('hornet'),
    pby: cardModel('pby'),
    zero: cardModel('zero'),
    wildcat: cardModel('wildcat'),
    kate: cardModel('kate'),
    tbd: cardModel('tbd'),
    sbd: cardModel('sbd'),
    soryu: cardModel('soryu'),
    yorktown: cardModel('yorktown'),
    hiryu: cardModel('hiryu'),
    val: cardModel('val'),
    buffalo: cardModel('buffalo'),
    avenger: cardModel('avenger'),
    b17e: cardModel('b17e'),
    b26: cardModel('b26'),
    nagato: cardModel('nagato'),
    haruna: cardModel('haruna'),
    hosho: cardModel('hosho'),
    tone: cardModel('tone'),
    isuzu: cardModel('isuzu'),
    kagero: cardModel('kagero'),
    ryujo: cardModel('ryujo'),
    portland: cardModel('portland'),
    pensacola: cardModel('pensacola'),
    neworleans: cardModel('neworleans'),
    atlanta: cardModel('atlanta'),
    porter: cardModel('porter')
  },
  targets: MIDWAY_TARGETS
}

export default pack
