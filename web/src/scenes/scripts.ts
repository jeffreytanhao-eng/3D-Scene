import type { SceneDef } from '../director/schema.js'
import { APOLLO_ACT_MS } from './apollo.js'
import { MARS_ACT_MS } from './mars.js'

export const SCENE_DEFS: SceneDef[] = [
  {
    id: 'apollo11', engine: 'space', titleKey: 'theater.apollo11.title', tagKey: 'theater.apollo11.tag', accent: '#e6edf7',
    // 四幕：发射 → 奔月分离与着陆 → 月面停留 → 上升会合返航；画面由 ApolloScene 按同一时间线驱动
    steps: [
      {
        id: 'launch', durationMs: APOLLO_ACT_MS.launch,
        narration: {
          zh: '一九六九年七月十六日，美国佛罗里达州肯尼迪航天中心，土星五号火箭托举阿波罗十一号飞船升空，执行人类首次载人登月任务。',
          en: 'On 16 July 1969, a Saturn V lifted Apollo 11 from Launch Complex 39A at Kennedy Space Center in Florida, beginning the first crewed lunar landing mission.'
        },
        actions: [{ type: 'fade', to: 0 }],
        segments: [
          { atMs: 0, caption: { zh: '1969 年 7 月 16 日 · 美国佛罗里达州 · 肯尼迪航天中心 39A 发射台', en: '16 July 1969 · Kennedy Space Center, Florida, USA · Pad 39A' } },
          { atMs: 4500, caption: { zh: '土星五号点火升空，执行人类首次载人登月任务', en: 'Saturn V lifts off on the first crewed lunar landing mission' } },
          { atMs: 9000, caption: { zh: '一二级助推器依次分离，末级带着飞船转向月球方向', en: 'The first two stages fall away as the upper stage heads for the Moon' } }
        ]
      },
      {
        id: 'descend', durationMs: APOLLO_ACT_MS.descend,
        narration: {
          zh: '经过约三天的奔月飞行，飞船进入月球轨道；鹰号登月舱与指令舱分离，下降级发动机点火，向静海降落。',
          en: 'After about three days the spacecraft entered lunar orbit. The lunar module Eagle separated from the command module and fired its descent engine toward the Sea of Tranquility.'
        },
        actions: [],
        segments: [
          { atMs: 0, caption: { zh: '飞行约三天后，飞船抵达月球轨道', en: 'About three days later, the spacecraft reaches lunar orbit' } },
          { atMs: 5000, caption: { zh: '鹰号登月舱与指令舱分离，下降发动机点火', en: 'Eagle separates from the command module and fires its descent engine' } },
          { atMs: 11000, caption: { zh: '登月舱底部对准月面，向静海降落', en: 'With its base facing the surface, Eagle descends toward the Sea of Tranquility' } }
        ]
      },
      {
        id: 'surface', durationMs: APOLLO_ACT_MS.surface,
        narration: {
          zh: '一九六九年七月二十日，鹰号在静海着陆。阿姆斯特朗踏上月面，说出那句被记住的话：这是一个人的一小步，却是人类的一大步。',
          en: 'On 20 July 1969, Eagle landed in the Sea of Tranquility. As Armstrong stepped onto the surface he said: that is one small step for man, one giant leap for mankind.'
        },
        actions: [],
        segments: [
          { atMs: 0, caption: { zh: '1969 年 7 月 20 日，鹰号登月舱在静海着陆', en: '20 July 1969 · Eagle lands in the Sea of Tranquility' } },
          { atMs: 4000, caption: { zh: '“这是一个人的一小步，却是人类的一大步。”', en: '"That is one small step for man, one giant leap for mankind."' } },
          { atMs: 8000, caption: { zh: '两名航天员在月面停留约两个半小时，采集样本、架设实验设备', en: 'The two astronauts spent about two and a half hours on the surface, sampling rocks and setting up experiments' } }
        ]
      },
      {
        id: 'return', durationMs: APOLLO_ACT_MS.return,
        narration: {
          zh: '上升级点火离开月面，与指令舱会合后启程返回地球。阿波罗十一号成为人类第一次登上地球以外星体的任务。',
          en: 'The ascent stage lifted off, joined the command module, and the crew headed home. Apollo 11 became the first mission to land humans on another world.'
        },
        actions: [],
        segments: [
          { atMs: 0, caption: { zh: '上升级点火离开月面，与指令舱会合', en: 'The ascent stage lifts off and rendezvous with the command module' } },
          { atMs: 7000, caption: { zh: '三名航天员启程返回地球', en: 'The three astronauts begin the journey home' } },
          { atMs: 11500, caption: { zh: '这是人类第一次登上地球以外的星体', en: 'The first time humans reached a world beyond Earth' } }
        ]
      }
    ]
  },
  {
    id: 'tianwen1', engine: 'space', titleKey: 'theater.tianwen1.title', tagKey: 'theater.tianwen1.tag', accent: '#ff5d5d',
    // “向火星出发”：参考阿波罗方案的三幕分镜，右侧卡片随幕次切换
    steps: [
      {
        id: 'launch', durationMs: MARS_ACT_MS.launch,
        narration: {
          zh: '二零二零年七月二十三日，中国在海南文昌航天发射场用长征五号遥四运载火箭发射天问一号，迈出中国行星探测的第一步。',
          en: 'On 23 July 2020, China launched Tianwen-1 on a Long March 5 rocket from Wenchang, Hainan, taking its first step in planetary exploration.'
        },
        actions: [{ type: 'fade', to: 0 }],
        segments: [
          { atMs: 0, caption: { zh: '2020 年 7 月 23 日 · 中国海南 · 文昌航天发射场', en: '23 July 2020 · Wenchang Spacecraft Launch Site, Hainan, China' } },
          { atMs: 4500, caption: { zh: '长征五号遥四点火升空，执行中国首次火星探测任务', en: 'Long March 5 lifts off on China’s first Mars exploration mission' } },
          { atMs: 9500, caption: { zh: '助推器与芯一级依次分离，上面级把天问一号送入地火转移轨道', en: 'Boosters and core stage fall away as the upper stage heads for Mars' } }
        ]
      },
      {
        id: 'orbit', durationMs: MARS_ACT_MS.orbit,
        narration: {
          zh: '天问一号沿地火转移轨道飞行约七个月、四点七五亿公里抵达火星，环绕器实施火星捕获，开始对火星的全球遥感探测。',
          en: 'Tianwen-1 cruised for about seven months and 475 million kilometres to Mars, where the orbiter performed Mars orbit insertion and began a global survey.'
        },
        actions: [],
        segments: [
          { atMs: 0, caption: { zh: '飞行约 7 个月、4.75 亿公里，天问一号抵达火星', en: 'After a seven-month, 475-million-kilometre cruise, Tianwen-1 reaches Mars' } },
          { atMs: 5000, caption: { zh: '2021 年 2 月 10 日实施火星捕获，环绕器进入环火轨道', en: 'Mars orbit insertion on 10 February 2021 puts the orbiter around the planet' } },
          { atMs: 10500, caption: { zh: '环绕器对火星开展全球遥感探测，为着陆巡视做准备', en: 'The orbiter surveys the planet and scouts the landing region' } }
        ]
      },
      {
        id: 'rover', durationMs: MARS_ACT_MS.rover,
        narration: {
          zh: '着陆巡视器与环绕器分离，穿越火星大气后在乌托邦平原南部软着陆，祝融号火星车驶上火星表面开始巡视探测。',
          en: 'The lander separated from the orbiter, entered the Martian atmosphere, and touched down in southern Utopia Planitia. The Zhurong rover then drove onto the surface.'
        },
        actions: [],
        segments: [
          { atMs: 0, caption: { zh: '2021 年 5 月 15 日，着陆巡视器与环绕器分离', en: '15 May 2021 · the lander separates from the orbiter' } },
          { atMs: 3000, caption: { zh: '穿越火星大气，减速、悬停避障后软着陆乌托邦平原', en: 'It enters the atmosphere and touches down in Utopia Planitia' } },
          { atMs: 10500, caption: { zh: '祝融号驶下着陆平台，开始火星表面巡视探测', en: 'Zhurong drives off the platform and begins roving' } }
        ]
      }
    ]
  }
]

export function getSceneDefinition(id: string): SceneDef | undefined {
  return SCENE_DEFS.find((scene) => scene.id === id)
}
