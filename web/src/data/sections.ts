import apolloPoster from '@/assets/apollo/moon-visor.jpg'
import marsPoster from '@/assets/mars/rover.jpg'
import spacexPoster from '@/assets/moments/starman-roadster.jpg'
import midwayPoster from '@/assets/ww2/midway.jpg'

export interface BiText {
  zh: string
  en: string
}

export interface HomeScene {
  id: string
  title: BiText
  subtitle: BiText
  meta: BiText
  blurb: BiText
  accent: string
  poster: string
  acts: number
}

export interface HomeSection {
  id: string
  index: string
  title: BiText
  tagline: BiText
  accent: string
  scenes: HomeScene[]
  comingSoon?: boolean
}

export const HOME_SECTIONS: HomeSection[] = [
  {
    id: 'space',
    index: '01',
    title: { zh: '航天名场面', en: 'Space Moments' },
    tagline: {
      zh: '从地球出发，回望人类迈向太空的每一个决定性瞬间',
      en: 'Leaving Earth behind — the decisive moments of humanity’s journey into space'
    },
    accent: '#6db6ff',
    scenes: [
      {
        id: 'apollo11',
        title: { zh: '阿波罗登月', en: 'Apollo 11 Moon Landing' },
        subtitle: { zh: '人类首次载人登月', en: 'The first crewed lunar landing' },
        meta: { zh: '1969 年 7 月 · 4 幕 · 62 秒', en: 'July 1969 · 4 acts · 62s' },
        blurb: {
          zh: '土星五号从 39A 发射台升空，鹰号登月舱划过静海，阿姆斯特朗在月面留下第一个脚印，随后上升级点火会合并启程返航。',
          en: 'Saturn V lifts off from Pad 39A, Eagle descends to the Sea of Tranquility, Armstrong takes the first step, and the ascent stage lifts off to rejoin the command module.'
        },
        accent: '#e6edf7',
        poster: apolloPoster,
        acts: 4
      },
      {
        id: 'tianwen1',
        title: { zh: '向火星出发', en: 'To Mars: Tianwen-1' },
        subtitle: { zh: '中国首次火星探测任务', en: 'China’s first Mars exploration mission' },
        meta: { zh: '2020–2021 · 3 幕 · 58 秒', en: '2020–2021 · 3 acts · 58s' },
        blurb: {
          zh: '长征五号托举天问一号升空，历经七个月奔火飞行进入环火轨道，着陆巡视器穿越火星大气，祝融号驶上乌托邦平原。',
          en: 'Long March 5 carries Tianwen-1 aloft; after a seven-month cruise it enters Mars orbit, the lander descends through the atmosphere, and Zhurong drives onto Utopia Planitia.'
        },
        accent: '#ff7a66',
        poster: marsPoster,
        acts: 3
      },
      {
        id: 'spacexMoments',
        title: { zh: 'SpaceX 时刻', en: 'SpaceX Moments' },
        subtitle: { zh: '六个改写航天史的时刻', en: 'Six moments that reshaped spaceflight' },
        meta: { zh: '2015–未来 · 6 幕 · 123 秒', en: '2015–future · 6 acts · 123s' },
        blurb: {
          zh: '猎鹰 9 号一级垂直回收、重型猎鹰三芯级升空、Starman 驶向深空、星链铺开、Starmind 算力阵列与火星基地设想。',
          en: 'Falcon 9’s vertical landing, Falcon Heavy’s triple-core liftoff, Starman heading into deep space, Starlink unfolding, Starmind and a future Mars base.'
        },
        accent: '#e24739',
        poster: spacexPoster,
        acts: 6
      }
    ]
  },
  {
    id: 'ww2',
    index: '02',
    title: { zh: '二战经典', en: 'WWII Classics' },
    tagline: {
      zh: '1942 年 6 月，太平洋战争的转折点：序幕交代密电、舰队与将帅，五幕对照美日双方的旗舰与舰载机',
      en: 'June 1942, the turning point of the Pacific War — a prologue on the cipher, the fleets and their commanders, followed by five acts pairing flagships and aircraft of both sides'
    },
    accent: '#d9a05b',
    scenes: [
      {
        id: 'midway',
        title: { zh: '中途岛海战', en: 'Battle of Midway' },
        subtitle: { zh: '1942 · 太平洋战争的转折点', en: '1942 · Turning point of the Pacific War' },
        meta: { zh: '1942 年 6 月 · 序幕 + 五幕 · 400.5 秒', en: 'June 1942 · Prologue + 5 acts · 400.5s' },
        blurb: {
          zh: '序幕五段按情节不等长（54/46/32/36/30 秒）：山本主力舰队出动，镜头从舰首沿大和号左舷缓慢掠过主炮、副炮与舰桥；南云机动部队四艘航母与赤城近景，随后拉高绕出展示四航母与护航圈（密电破译与兵力对比以字幕交代，双方舰队相隔数百海里、不同框）；中途岛东岛泥土跑道与停机坪近景，一排排停放的岸基机群特写（F4F/F2A、SBD/TBF、PBY、B-17E/B-26 均停在机场，跑道为夯土而非混凝土，机坪旁是多叶团热带树林）；美军第16/第17特混舰队各自成队设伏；双方指挥官收束（先拉高俯瞰美军两支特混舰队，再硬切南云四艘航母，双方不同框）。仅第 1、5 段显示卡片（第 2–4 段纯画面）；正片五幕：战前设伏与拂晓发现、空袭中途岛与换装两难（含陆航反击）、鱼雷机悲歌、俯冲五分钟、飞龙反击与终局。',
          en: 'A five-part prologue with varied lengths (54/46/32/36/30s): Yamamoto’s Main Body sails and the camera sweeps close along Yamato’s port side from bow to bridge, past her main and secondary batteries; Nagumo’s four carriers with a close pass on Akagi, then a wide pull-out over the carrier box and screen (the codebreaking and four-vs-three comparison are carried by captions; the fleets were hundreds of miles apart and are never shown in one frame); Eastern Island packed-earth runways and aprons in close-up, with rows of parked shore-based aircraft (F4F/F2A, SBD/TBF, PBY, B-17E/B-26; dirt runways, not concrete, bordered by multi-lobe tropical forest); the separate U.S. Task Forces 16 and 17 taking up ambush positions; and the commanders: the camera rises over the two U.S. task forces, then hard-cuts to Nagumo’s four carriers, never showing both fleets in one frame. Only segments 1 and 5 carry cards (segments 2–4 are pure visuals). Then five acts: the ambush and first contact, the strike on Midway and the rearming dilemma (with USAAF counterstrike), the torpedo squadrons’ sacrifice, five minutes of dive bombing, and Hiryu’s last strike.'
        },
        accent: '#d9a45b',
        poster: midwayPoster,
        acts: 6
      }
    ],
    comingSoon: false
  },
  {
    id: 'ancient',
    index: '03',
    title: { zh: '古代战场', en: 'Ancient Battles' },
    tagline: { zh: '冷兵器时代的阵型、攻城与传奇战役', en: 'Formations, sieges and legendary battles of the ancient world' },
    accent: '#b99a6b',
    scenes: [],
    comingSoon: true
  },
  {
    id: 'engineering',
    index: '04',
    title: { zh: '工程奇迹', en: 'Engineering Marvels' },
    tagline: { zh: '跨越山河与时代的超级工程是如何建成的', en: 'How the great engineering feats that span rivers and eras were built' },
    accent: '#63c7b0',
    scenes: [],
    comingSoon: true
  },
  {
    id: 'future',
    index: '05',
    title: { zh: '未来世界', en: 'Future Worlds' },
    tagline: { zh: '关于城市、能源与深空的下一站想象', en: 'Imagining the next stops for cities, energy and deep space' },
    accent: '#9d8cff',
    scenes: [],
    comingSoon: true
  }
]

export const TOTAL_SCENES = HOME_SECTIONS.reduce((sum, section) => sum + section.scenes.length, 0)
