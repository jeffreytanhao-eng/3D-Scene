import type { SceneStep } from '@/director/schema'

export type MomentsActId = 'recovery' | 'falconHeavy' | 'starman' | 'starlink' | 'starmind' | 'marsBase'

/** 六幕时长（毫秒），合计 2 分 3.2 秒（整体节奏较初版加速 20%）；画面动作与字幕共用同一份配置 */
export const MOMENTS_ACT_MS: Record<MomentsActId, number> = {
  recovery: 19200,
  falconHeavy: 22400,
  starman: 19200,
  starlink: 20800,
  starmind: 20800,
  marsBase: 20800
}

export const MOMENTS_STEPS: SceneStep[] = [
  {
    id: 'recovery',
    durationMs: MOMENTS_ACT_MS.recovery,
    narration: {
      zh: '2015 年 12 月 21 日，猎鹰 9 号一级助推器在完成入轨任务后垂直返回，稳稳降落在卡纳维拉尔角的 1 号着陆区，这是轨道级火箭首次实现回收。',
      en: 'On December 21, 2015, the Falcon 9 first stage returned from orbit and landed upright at Landing Zone 1 — the first orbital-class rocket booster ever recovered.'
    },
    caption: { zh: '2015年12月21日 · 1号着陆区 LZ-1', en: 'December 21, 2015 · Landing Zone 1' },
    segments: [
      { atMs: 0, caption: { zh: '2015年12月21日 · 1号着陆区 LZ-1', en: 'December 21, 2015 · Landing Zone 1' } },
      { atMs: 4800, caption: { zh: '一级助推器垂直返回，栅格翼调整姿态', en: 'First stage descends tail-first, grid fins steering' } },
      { atMs: 8800, caption: { zh: '着陆腿展开，发动机点火减速', en: 'Landing legs deploy · engine burn to touchdown' } },
      { atMs: 12400, caption: { zh: '稳稳落在 1 号着陆区', en: 'Touchdown at Landing Zone 1' } },
      { atMs: 15600, caption: { zh: '轨道级火箭首次实现回收', en: 'First orbital-class booster recovered' } }
    ],
    actions: []
  },
  {
    id: 'falconHeavy',
    durationMs: MOMENTS_ACT_MS.falconHeavy,
    narration: {
      zh: '2018 年 2 月 6 日，重型猎鹰从肯尼迪航天中心 39A 发射台升空，三枚芯级同时点火；飞得更高之后，两枚侧助推器分离并折返，放下着陆腿，几乎同时降落在相邻着陆区。',
      en: 'On February 6, 2018, Falcon Heavy lifted off from Launch Complex 39A with all three cores burning. Higher in the sky, the two side boosters separated, turned back, deployed their landing legs and touched down almost together.'
    },
    caption: { zh: '2018年2月6日 · 39A 发射台', en: 'February 6, 2018 · Launch Complex 39A' },
    segments: [
      { atMs: 0, caption: { zh: '2018年2月6日 · 39A 发射台', en: 'February 6, 2018 · Launch Complex 39A' } },
      { atMs: 4000, caption: { zh: '三枚芯级同时点火升空', en: 'Three cores ignite · Falcon Heavy climbs' } },
      { atMs: 7600, caption: { zh: '重型猎鹰继续爬升，飞向更高空域', en: 'Falcon Heavy climbs higher into the sky' } },
      { atMs: 10000, caption: { zh: '两枚侧助推器在高空分离并折返', en: 'Side boosters separate high up and turn back' } },
      { atMs: 14800, caption: { zh: '侧助推器展开着陆腿，返向着陆场', en: 'Landing legs deploy for the return to the pads' } },
      { atMs: 18800, caption: { zh: '两枚侧助推器几乎同时着陆', en: 'Both side boosters touch down together' } }
    ],
    actions: []
  },
  {
    id: 'starman',
    durationMs: MOMENTS_ACT_MS.starman,
    narration: {
      zh: '同一天，红色特斯拉 Roadster 作为重型猎鹰的首飞载荷进入太空，Starman 坐在驾驶位上，身后是远去的地球；它进入绕太阳运行的轨道，越过火星轨道继续向外飞行。',
      en: 'The same day, a red Tesla Roadster rode Falcon Heavy into space with Starman at the wheel and Earth behind him. It entered a heliocentric orbit, crossing the orbit of Mars — not landing on it.'
    },
    caption: { zh: '2018年2月6日 · Starman 与红色 Roadster', en: 'February 6, 2018 · Starman and the red Roadster' },
    segments: [
      { atMs: 0, caption: { zh: '2018年2月6日 · Starman 与红色 Roadster', en: 'February 6, 2018 · Starman and the red Roadster' } },
      { atMs: 5600, caption: { zh: '地球在身后渐渐远去', en: 'Earth recedes behind the Roadster' } },
      { atMs: 11200, caption: { zh: '越过火星轨道 · 继续绕太阳飞行', en: 'Crossing the orbit of Mars · onward around the Sun' } },
      { atMs: 14400, caption: { zh: '红色 Roadster 载着 Starman 驶向深空', en: 'The red Roadster carries Starman into deep space' } }
    ],
    actions: []
  },
  {
    id: 'starlink',
    durationMs: MOMENTS_ACT_MS.starlink,
    narration: {
      zh: '2019 年 5 月，首批 60 颗星链卫星搭乘猎鹰 9 号升空，作为平板卫星从整流罩内依次释放，随后在地球周围铺开，组成低轨通信阵列；随着后续发射，在轨卫星数量不断增加，如今已超过 11000 颗。',
      en: 'In May 2019, the first 60 Starlink satellites launched on Falcon 9, deployed one by one from a flat-packed stack and spread out into a constellation around Earth. As more launches followed, the fleet grew — today more than 11,000 satellites are in orbit.'
    },
    caption: { zh: '2019年5月 · 首批 60 颗星链卫星', en: 'May 2019 · The first 60 Starlink satellites' },
    segments: [
      { atMs: 0, caption: { zh: '2019年5月 · 首批 60 颗星链卫星', en: 'May 2019 · The first 60 Starlink satellites' } },
      { atMs: 4800, caption: { zh: '平板卫星从整流罩内依次释放', en: 'Flat-packed satellites deploy in sequence' } },
      { atMs: 9600, caption: { zh: '在地球周围铺开，组成轨道阵列', en: 'Spreading into a constellation around Earth' } },
      { atMs: 14000, caption: { zh: '目前超过 11000 颗卫星在轨运行', en: 'More than 11,000 satellites in orbit today' } }
    ],
    actions: []
  },
  {
    id: 'starmind',
    durationMs: MOMENTS_ACT_MS.starmind,
    narration: {
      zh: 'Starmind 是 SpaceX 计划中的太空 AI 数据中心卫星，Starmind 将组成密集的大规模太空算力阵列。2026 年 11 月 25 日，美国联邦通信委员会已批准 100 万颗 Starmind 卫星计划。',
      en: 'Starmind is SpaceX’s proposed space-based AI data center satellite. Starmind satellites will form a dense, large-scale orbital compute array. On November 25, 2026, the FCC approved a plan for one million Starmind satellites.'
    },
    caption: { zh: 'FUTURE · Starmind 太空数据中心', en: 'FUTURE · Starmind space data center' },
    segments: [
      { atMs: 0, caption: { zh: 'FUTURE · Starmind 太空数据中心', en: 'FUTURE · Starmind space data center' } },
      { atMs: 5600, caption: { zh: '约十颗一组 · 紧密编队飞行', en: 'About ten satellites in close formation' } },
      { atMs: 10400, caption: { zh: '数量持续增加的太空算力节点', en: 'A growing fleet of orbital compute nodes' } },
      { atMs: 15600, caption: { zh: '最终将达到 100 万颗的规模', en: 'Eventually scaling to one million satellites' } }
    ],
    actions: []
  },
  {
    id: 'marsBase',
    durationMs: MOMENTS_ACT_MS.marsBase,
    narration: {
      zh: '未来将在火星表面建设基地，成为人类的第二星球家园。',
      en: 'In the future, a base will be built on the surface of Mars, becoming humanity’s second planetary home.'
    },
    caption: { zh: 'FUTURE CONCEPT · 火星基地', en: 'FUTURE CONCEPT · Mars base' },
    segments: [
      { atMs: 0, caption: { zh: 'FUTURE CONCEPT · 火星表面基地', en: 'FUTURE CONCEPT · Outpost on Mars' } },
      { atMs: 7600, caption: { zh: '未来在火星的人类基地', en: 'A future human base on Mars' } },
      { atMs: 13600, caption: { zh: '人类将在地球以外建设第二家园', en: 'Humanity will build a second home beyond Earth' } }
    ],
    actions: []
  }
]
