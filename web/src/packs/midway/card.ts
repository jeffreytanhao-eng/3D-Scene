import type { DualCardSpec } from '../types'

import nimitz from '@/assets/ww2/nimitz.webp'
import yamamoto from '@/assets/ww2/yamamoto.webp'
import fletcher from '@/assets/ww2/fletcher.webp'
import spruance from '@/assets/ww2/spruance.webp'
import nagumo from '@/assets/ww2/nagumo.webp'
import yamaguchi from '@/assets/ww2/yamaguchi.webp'
import enterprise from '@/assets/ww2/enterprise.webp'
import hornet from '@/assets/ww2/hornet.webp'
import yorktown from '@/assets/ww2/yorktown.webp'
import akagi from '@/assets/ww2/akagi.webp'
import kaga from '@/assets/ww2/kaga.webp'
import soryu from '@/assets/ww2/soryu.webp'
import hiryu from '@/assets/ww2/hiryu.webp'
import pby from '@/assets/ww2/pby.webp'
import zero from '@/assets/ww2/zero.webp'
import wildcat from '@/assets/ww2/wildcat.webp'
import kate from '@/assets/ww2/kate.webp'
import tbd from '@/assets/ww2/tbd.webp'
import sbd from '@/assets/ww2/sbd.webp'
import b26Midway from '@/assets/ww2/b26-midway.webp'
import yamato from '@/assets/ww2/yamato.webp'

const SIDE_US = { zh: 'U.S. NAVY', en: 'U.S. NAVY' }
const SIDE_IJN = { zh: 'IJN', en: 'IJN' }

const PROLOGUE_US_CARRIERS = {
  sideTag: SIDE_US,
  tone: 'us' as const,
  eyebrow: { zh: '序幕 · 美军航母', en: 'PROLOGUE · U.S. CARRIERS' },
  title: { zh: '美军三艘航母', en: 'U.S. Carriers' },
  meta: { zh: '第16特混舰队（企业、大黄蜂）· 第17特混舰队（约克城）', en: 'TF 16 (Enterprise, Hornet) · TF 17 (Yorktown)' },
  photo: {
    src: hornet,
    caption: { zh: '1941年10月，大黄蜂号（CV-8）驶离汉普顿锚地', en: 'USS Hornet (CV-8) underway in Hampton Roads, October 1941' },
    credit: 'U.S. Navy'
  },
  params: [
    { label: { zh: '航空母舰', en: 'Carriers' }, value: { zh: '3 艘（企业、大黄蜂、约克城）', en: '3 · Enterprise, Hornet, Yorktown' } },
    { label: { zh: '巡洋舰 / 驱逐舰', en: 'Cruisers / destroyers' }, value: { zh: '8 艘 / 15 艘', en: '8 / 15' } },
    { label: { zh: '舰载机', en: 'Carrier aircraft' }, value: { zh: '约 230 架', en: '≈ 230' } },
    { label: { zh: '岸基飞机', en: 'Midway-based' }, value: { zh: '约 119 架', en: '≈ 119' } }
  ],
  quote: {
    zh: '约克城号在珊瑚海受创后仅用72小时抢修出航；尼米兹手中只有这三艘航母可以迎战。',
    en: 'Yorktown was patched up in just 72 hours after Coral Sea; these three carriers were all Nimitz had to meet the Japanese fleet.'
  }
}

const PROLOGUE_MAIN_BODY = {
  sideTag: SIDE_IJN,
  tone: 'ijn' as const,
  eyebrow: { zh: '序幕 · 山本主力舰队', en: 'PROLOGUE · YAMAMOTO’S MAIN BODY' },
  title: { zh: '山本主力舰队', en: 'Main Body' },
  meta: { zh: '联合舰队主力 · 第一战队大和、长门、陆奥 / 凤翔 / 川内与警戒驱逐舰', en: 'Combined Fleet Main Body · BatDiv 1 Yamato, Nagato, Mutsu / Hosho / Sendai and escorts' },
  photo: {
    src: yamato,
    caption: { zh: '大和号战列舰（Yamato）', en: 'Japanese battleship Yamato' },
    credit: 'IJN / public domain'
  },
  params: [
    { label: { zh: '战列舰', en: 'Battleships' }, value: { zh: '大和、长门、陆奥', en: 'Yamato, Nagato, Mutsu' } },
    { label: { zh: '旗舰', en: 'Flagship' }, value: { zh: '大和号 · 山本五十六', en: 'Yamato · Yamamoto' } },
    { label: { zh: '轻母 / 轻巡', en: 'Carrier / cruiser' }, value: { zh: '凤翔 / 川内', en: 'Hosho / Sendai' } },
    { label: { zh: '警戒驱逐舰', en: 'Screen destroyers' }, value: { zh: '9 艘（第三驱逐舰战队）', en: '9 · DesRon 3' } }
  ],
  quote: {
    zh: '大和号满载排水量逾 7.2 万吨、装备 9 门 460 毫米主炮，是联合舰队旗舰；山本主力远在机动部队后方跟进，中途岛海战中没有与美军水面舰艇交火。',
    en: 'With nine 460 mm guns and more than 72,000 tons full load, Yamato was the Combined Fleet flagship; Yamamoto’s Main Body trailed Nagumo’s carriers and never engaged the U.S. fleet at Midway.'
  }
}

const PROLOGUE_KIDO = {
  sideTag: SIDE_IJN,
  tone: 'ijn' as const,
  eyebrow: { zh: '序幕 · 日军机动部队', en: 'PROLOGUE · THE KIDO BUTAI' },
  title: { zh: '南云机动部队', en: 'Nagumo’s Kido Butai' },
  meta: { zh: '第一航空舰队 · 四艘舰队航母全部编入机动部队', en: 'First Air Fleet · all four fleet carriers in the Kido Butai' },
  photo: {
    src: kaga,
    caption: { zh: '加贺号航空母舰（Kaga）', en: 'Japanese aircraft carrier Kaga' },
    credit: 'IJN / public domain'
  },
  params: [
    { label: { zh: '舰队航母', en: 'Fleet carriers' }, value: { zh: '4 艘（赤城、加贺、苍龙、飞龙）', en: '4 · Akagi, Kaga, Soryu, Hiryu' } },
    { label: { zh: '战列舰', en: 'Battleships' }, value: { zh: '榛名、雾岛', en: 'Haruna, Kirishima' } },
    { label: { zh: '重巡 / 轻巡', en: 'Cruisers' }, value: { zh: '利根、筑摩 / 长良', en: 'Tone, Chikuma / Nagara' } },
    { label: { zh: '驱逐舰 / 舰载机', en: 'Destroyers / aircraft' }, value: { zh: '11 艘 / 约 248 架', en: '11 / ≈ 248' } }
  ],
  quote: {
    zh: '四艘舰队航母全部编入南云机动部队；山本的主力部队（大和、长门、陆奥、凤翔）在后方另行跟进。',
    en: 'All four fleet carriers belonged to Nagumo’s Kido Butai; Yamamoto’s Main Body (Yamato, Nagato, Mutsu, Hosho) trailed separately.'
  }
}

/** 中途岛序幕 + 五幕双主角卡：左侧美军、右侧日军，同一幕并排对照；卡片展示指挥官肖像与历史照片 */
export const MIDWAY_CARD: DualCardSpec = {
  layout: 'dual',
  side: 'right',
  acts: {
    prologue: {
      left: {
        sideTag: SIDE_US,
        tone: 'us',
        eyebrow: { zh: '序幕 · 密电破译', en: 'PROLOGUE · THE CIPHER' },
        title: { zh: '切斯特·尼米兹', en: 'Chester W. Nimitz' },
        meta: { zh: '美国太平洋舰队总司令 · 珍珠港', en: 'Commander in Chief, U.S. Pacific Fleet · Pearl Harbor' },
        crew: [{ name: { zh: '切斯特·尼米兹', en: 'Chester W. Nimitz' }, role: { zh: '太平洋舰队总司令', en: 'C-in-C, U.S. Pacific Fleet' }, photo: nimitz }],
        params: [
          { label: { zh: '身份', en: 'Role' }, value: { zh: '太平洋舰队总司令', en: 'C-in-C, Pacific Fleet' } },
          { label: { zh: '可用航母', en: 'Carriers' }, value: { zh: '3 艘', en: '3' } },
          { label: { zh: '情报来源', en: 'Intelligence' }, value: { zh: '海波站破译 JN-25', en: 'Station HYPO · JN-25' } },
          { label: { zh: '确认目标', en: 'Target' }, value: { zh: 'AF = 中途岛', en: 'AF = Midway' } }
        ],
        quote: {
          zh: '中途岛发出「淡水设备故障」的假电报，日军回电「AF 缺水」——海波站据此确认：AF 就是中途岛。',
          en: 'Midway sent a fake report that its fresh-water plant had failed; when Japanese traffic replied “AF is short of water,” Station HYPO knew AF meant Midway.'
        }
      },
      right: {
        sideTag: SIDE_IJN,
        tone: 'ijn',
        eyebrow: { zh: '序幕 · 密电破译', en: 'PROLOGUE · THE CIPHER' },
        title: { zh: '山本五十六', en: 'Isoroku Yamamoto' },
        meta: { zh: '日本联合舰队司令长官 · 旗舰大和', en: 'Commander-in-Chief, Combined Fleet · flagship Yamato' },
        crew: [{ name: { zh: '山本五十六', en: 'Isoroku Yamamoto' }, role: { zh: '联合舰队司令长官', en: 'C-in-C, Combined Fleet' }, photo: yamamoto }],
        params: [
          { label: { zh: '身份', en: 'Role' }, value: { zh: '联合舰队司令长官', en: 'C-in-C, Combined Fleet' } },
          { label: { zh: '旗舰', en: 'Flagship' }, value: { zh: '大和号', en: 'Yamato' } },
          { label: { zh: '主作战', en: 'Main op' }, value: { zh: 'MI · 中途岛', en: 'MI · Midway' } },
          { label: { zh: '牵制作战', en: 'Diversion' }, value: { zh: 'AL · 阿留申', en: 'AL · Aleutians' } }
        ],
        quote: {
          zh: '「MI 作战」：攻占中途岛，把美国太平洋舰队主力引出来歼灭；同时以「AL 作战」进攻阿留申群岛，牵制美军注意力。',
          en: 'Operation MI: seize Midway and draw out the U.S. carrier force for destruction; Operation AL would strike the Aleutians to divert American attention.'
        }
      },
      stages: [
        {
          at: 24 / 228,
          left: PROLOGUE_US_CARRIERS,
          right: PROLOGUE_MAIN_BODY
        },
        {
          at: 48 / 228,
          left: PROLOGUE_US_CARRIERS,
          right: PROLOGUE_KIDO
        },
        {
          at: 96 / 228,
          left: {
            sideTag: SIDE_US,
            tone: 'us',
            eyebrow: { zh: '序幕 · 中途岛岸基航空兵', en: 'PROLOGUE · MIDWAY-BASED AIR POWER' },
            title: { zh: '中途岛岸基航空兵', en: 'Midway-Based Aircraft' },
            meta: { zh: '东岛机场与桑德岛水上基地 · 陆战队、陆航与海军混编', en: 'Eastern Island airfield & Sand Island seaplane base · USMC, USAAF and USN' },
            photo: {
              src: b26Midway,
              caption: { zh: '1942年6月，中途岛：B-26 机组与座机（默里中尉）', en: 'Midway, June 1942: Lt. James Muri’s B-26 crew and aircraft' },
              credit: 'USAAF'
            },
            params: [
              { label: { zh: '陆战队战斗机', en: 'USMC fighters' }, value: { zh: 'F4F-3 野猫 · F2A-3 水牛（VMF-221）', en: 'F4F-3 · F2A-3 (VMF-221)' } },
              { label: { zh: '陆战队俯冲轰炸机', en: 'USMC scouts' }, value: { zh: 'SBD-2 无畏 · SB2U-3 守护者（VMSB-241）', en: 'SBD-2 · SB2U-3 (VMSB-241)' } },
              { label: { zh: '陆航轰炸机', en: 'USAAF bombers' }, value: { zh: 'B-17E 空中堡垒 · B-26 掠夺者', en: 'B-17E · B-26' } },
              { label: { zh: '海军岸基飞机', en: 'USN shore-based' }, value: { zh: 'PBY-5 卡特琳娜 · TBF-1 复仇者', en: 'PBY-5 · TBF-1' } }
            ],
            quote: {
              zh: '陆航的 B-17E 与 B-26 停驻东岛机场；陆战队 VMF-221、VMSB-241 与海军 TBF-1、PBY 分队也在机场待命。',
              en: 'USAAF B-17Es and B-26s stood parked on Eastern Island, while VMF-221, VMSB-241, the TBF-1 detachment and PBYs waited at the airfield.'
            }
          },
          right: {
            sideTag: SIDE_IJN,
            tone: 'ijn',
            eyebrow: { zh: '序幕 · 日军第一攻击波', en: 'PROLOGUE · THE FIRST WAVE' },
            title: { zh: '日军第一攻击波', en: 'First Wave' },
            meta: { zh: '友永丈市大尉指挥 · 108 架飞机空袭中途岛', en: 'Lt. Cmdr. Joichi Tomonaga · 108 aircraft against Midway' },
            photo: {
              src: kate,
              caption: { zh: '1941年12月，九七舰攻（B5N2）飞越希卡姆机场', en: 'B5N2 “Kate” over Hickam Field, December 1941' },
              credit: 'Japanese Navy / CC0'
            },
            params: [
              { label: { zh: '水平轰炸机', en: 'Level bombers' }, value: { zh: 'B5N2 九七舰攻 · 36 架', en: '36 × B5N2' } },
              { label: { zh: '俯冲轰炸机', en: 'Dive bombers' }, value: { zh: 'D3A1 九九舰爆 · 36 架', en: '36 × D3A1' } },
              { label: { zh: '制空战斗机', en: 'Fighters' }, value: { zh: 'A6M2 零式 · 36 架', en: '36 × A6M2' } },
              { label: { zh: '挂载', en: 'Ordnance' }, value: { zh: '800 kg 陆用炸弹 / 250 kg 炸弹', en: '800 kg land bombs / 250 kg' } }
            ],
            quote: {
              zh: '第一攻击波原以为中途岛防御薄弱，却被岸基飞机与高射炮拦住；友永发回“需要第二次攻击”的电报。',
              en: 'The first wave expected weak defenses, yet shore-based aircraft and flak hit back; Tomonaga radioed that a second strike was needed.'
            }
          }
        },
        {
          at: 144 / 228,
          left: {
            sideTag: SIDE_US,
            tone: 'us',
            eyebrow: { zh: '序幕 · 美军特混舰队', en: 'PROLOGUE · THE U.S. TASK FORCES' },
            title: { zh: '第16 · 第17特混舰队', en: 'Task Forces 16 & 17' },
            meta: { zh: '两支航母特混舰队分别占位 · 中途岛东北海域', en: 'Two separate carrier task forces · waters northeast of Midway' },
            photo: {
              src: enterprise,
              caption: { zh: '1939年4月，企业号（CV-6）', en: 'USS Enterprise (CV-6), April 1939' },
              credit: 'U.S. Navy'
            },
            params: [
              { label: { zh: '第16特混舰队', en: 'Task Force 16' }, value: { zh: '企业号、大黄蜂号 · 斯普鲁恩斯', en: 'Enterprise, Hornet · Spruance' } },
              { label: { zh: '第17特混舰队', en: 'Task Force 17' }, value: { zh: '约克城号 · 弗莱彻', en: 'Yorktown · Fletcher' } },
              { label: { zh: '护航兵力', en: 'Screen' }, value: { zh: '巡洋舰 8 艘 · 驱逐舰 15 艘', en: '8 cruisers · 15 destroyers' } },
              { label: { zh: '伏击阵位', en: 'Ambush' }, value: { zh: '中途岛东北约 325 海里', en: '≈ 325 nm NE of Midway' } }
            ],
            quote: {
              zh: '两支特混舰队并非挤在一起，而是各自保持护航环形队形、相距数百海里协同机动，等待日军机动部队进入攻击半径（画面间距为示意压缩）。',
              en: 'The two task forces did not sail as one mass: each kept its own ring screen, operating hundreds of nautical miles apart while waiting for the Japanese carriers (display spacing compressed).'
            }
          },
          right: {
            sideTag: SIDE_IJN,
            tone: 'ijn',
            eyebrow: { zh: '序幕 · 日军机动部队', en: 'PROLOGUE · THE KIDO BUTAI' },
            title: { zh: '南云机动部队', en: 'Nagumo’s Kido Butai' },
            meta: { zh: '四艘航母成箱形队形 · 护卫舰艇在外围展开', en: 'Four carriers in a box formation · escorts ringing the perimeter' },
            photo: {
              src: akagi,
              caption: { zh: '1942年4月，赤城号飞行甲板', en: 'Flight deck of Akagi, April 1942' },
              credit: 'IJN / public domain'
            },
            params: [
              { label: { zh: '航母队形', en: 'Carrier box' }, value: { zh: '赤城、加贺、苍龙、飞龙', en: 'Akagi, Kaga, Soryu, Hiryu' } },
              { label: { zh: '战列舰', en: 'Battleships' }, value: { zh: '榛名、雾岛', en: 'Haruna, Kirishima' } },
              { label: { zh: '巡逻警戒', en: 'Scouts' }, value: { zh: '利根、筑摩水上侦察机', en: 'Tone & Chikuma floatplanes' } },
              { label: { zh: '驱逐舰警戒圈', en: 'Destroyer screen' }, value: { zh: '11 艘 · 长良号领队', en: '11 · led by Nagara' } }
            ],
            quote: {
              zh: '四艘航母成箱形队列、彼此拉开间距，战列舰、巡洋舰与驱逐舰在更外圈展开警戒（画面间距为示意压缩）；山本的主力部队远在后方。',
              en: 'The four carriers held a box formation with clear water between them, screened by battleships, cruisers and destroyers farther out (display spacing compressed); Yamamoto’s Main Body was far astern.'
            }
          }
        },
        {
          at: 192 / 228,
          left: {
            sideTag: SIDE_US,
            tone: 'us',
            eyebrow: { zh: '序幕 · 双方指挥官', en: 'PROLOGUE · THE COMMANDERS' },
            title: { zh: '弗莱彻 与 斯普鲁恩斯', en: 'Fletcher & Spruance' },
            meta: { zh: '第17特混舰队（约克城）/ 第16特混舰队（企业、大黄蜂）', en: 'Task Force 17 (Yorktown) / Task Force 16 (Enterprise, Hornet)' },
            crew: [
              { name: { zh: '弗兰克·弗莱彻', en: 'Frank J. Fletcher' }, role: { zh: '第17特混舰队司令 · 少将', en: 'Rear Adm. · Task Force 17' }, photo: fletcher },
              { name: { zh: '雷蒙德·斯普鲁恩斯', en: 'Raymond A. Spruance' }, role: { zh: '第16特混舰队司令 · 少将', en: 'Rear Adm. · Task Force 16' }, photo: spruance }
            ],
            params: [
              { label: { zh: '战术指挥', en: 'Tactical command' }, value: { zh: '弗莱彻 · 第17特混舰队', en: 'Fletcher · TF 17' } },
              { label: { zh: '第16特混舰队', en: 'Task Force 16' }, value: { zh: '斯普鲁恩斯', en: 'Raymond Spruance' } },
              { label: { zh: '太平洋舰队总司令', en: 'Pacific Fleet' }, value: { zh: '尼米兹', en: 'Chester Nimitz' } },
              { label: { zh: '临阵接替', en: 'Replaced' }, value: { zh: '哈尔西（住院）', en: 'Halsey (hospitalized)' } }
            ],
            quote: {
              zh: '弗莱彻资历较深，统一指挥两支特混舰队；斯普鲁恩斯接替因病住院的哈尔西，首次指挥航母特混舰队。',
              en: 'Fletcher, the senior officer, coordinated both task forces; Spruance stepped in for the hospitalized Halsey and took command of a carrier force for the first time.'
            }
          },
          right: {
            sideTag: SIDE_IJN,
            tone: 'ijn',
            eyebrow: { zh: '序幕 · 双方指挥官', en: 'PROLOGUE · THE COMMANDERS' },
            title: { zh: '南云忠一 与 山口多闻', en: 'Nagumo & Yamaguchi' },
            meta: { zh: '机动部队指挥官（赤城）/ 第二航空战队司令官（飞龙）', en: 'Kido Butai commander (Akagi) / Carrier Division 2 (Hiryu)' },
            crew: [
              { name: { zh: '南云忠一', en: 'Chūichi Nagumo' }, role: { zh: '第一航空舰队司令 · 中将', en: 'Vice Adm. · First Air Fleet' }, photo: nagumo },
              { name: { zh: '山口多闻', en: 'Tamon Yamaguchi' }, role: { zh: '第二航空战队司令官 · 少将', en: 'Rear Adm. · Carrier Div. 2' }, photo: yamaguchi }
            ],
            params: [
              { label: { zh: '联合舰队司令长官', en: 'Combined Fleet' }, value: { zh: '山本五十六（大和）', en: 'Yamamoto (Yamato)' } },
              { label: { zh: '机动部队', en: 'Kido Butai' }, value: { zh: '南云忠一（赤城）', en: 'Nagumo (Akagi)' } },
              { label: { zh: '第二航空战队', en: 'Carrier Div. 2' }, value: { zh: '山口多闻（飞龙）', en: 'Yamaguchi (Hiryu)' } },
              { label: { zh: '攻略部队', en: 'Invasion Force' }, value: { zh: '近藤信竹（爱宕）', en: 'Kondo (Atago)' } }
            ],
            quote: {
              zh: '南云坐镇赤城号，山口多闻率第二航空战队；山本的主力部队远在后方，无法及时支援。',
              en: 'Nagumo directed from Akagi with Yamaguchi’s Carrier Division 2 in company; Yamamoto’s Main Body lay far behind and could not intervene in time.'
            }
          }
        }
      ]
    },
    prelude: {
      left: {
        sideTag: SIDE_US,
        tone: 'us',
        eyebrow: { zh: '第一幕 · 战前设伏', en: 'ACT I · THE AMBUSH' },
        title: { zh: '企业号 Enterprise', en: 'USS Enterprise (CV-6)' },
        meta: { zh: '约克城级航空母舰 · 第16特混舰队', en: 'Yorktown-class carrier · Task Force 16' },
        photo: {
          src: enterprise,
          caption: { zh: '1939年4月，企业号（CV-6）', en: 'USS Enterprise (CV-6), April 1939' },
          credit: 'U.S. Navy'
        },
        params: [
          { label: { zh: '舰长', en: 'Length' }, value: { zh: '246.6 m', en: '246.6 m' } },
          { label: { zh: '满载排水量', en: 'Displacement' }, value: { zh: '25,500 t', en: '25,500 t' } },
          { label: { zh: '载机', en: 'Aircraft' }, value: { zh: '约 80 架', en: '≈ 80' } },
          { label: { zh: '绰号', en: 'Nickname' }, value: { zh: '大 E', en: 'Big E' } }
        ],
        quote: {
          zh: '企业号与大黄蜂号组成第16特混舰队，5月28日离港，驶向中途岛东北的预定伏击海域。',
          en: 'Enterprise and Hornet formed Task Force 16 and sailed on May 28 for the ambush waters northeast of Midway.'
        }
      },
      right: {
        sideTag: SIDE_IJN,
        tone: 'ijn',
        eyebrow: { zh: '第一幕 · 战前设伏', en: 'ACT I · THE AMBUSH' },
        title: { zh: '赤城 Akagi', en: 'IJN Akagi' },
        meta: { zh: '赤城级航空母舰 · 南云机动部队旗舰', en: 'Akagi-class carrier · flagship of Nagumo’s Kido Butai' },
        photo: {
          src: akagi,
          caption: { zh: '1942年4月，赤城号飞行甲板', en: 'Flight deck of Akagi, April 1942' },
          credit: 'IJN / public domain'
        },
        params: [
          { label: { zh: '舰长', en: 'Length' }, value: { zh: '260.7 m', en: '260.7 m' } },
          { label: { zh: '满载排水量', en: 'Displacement' }, value: { zh: '42,750 t', en: '42,750 t' } },
          { label: { zh: '载机', en: 'Aircraft' }, value: { zh: '约 66 架', en: '≈ 66' } },
          { label: { zh: '司令', en: 'Commander' }, value: { zh: '南云忠一', en: 'Chūichi Nagumo' } }
        ],
        quote: {
          zh: '南云忠一中将坐镇赤城号，指挥赤城、加贺、苍龙、飞龙四艘航母组成的机动部队。',
          en: 'Vice Admiral Chūichi Nagumo directed the four carriers Akagi, Kaga, Soryu and Hiryu from Akagi’s bridge.'
        }
      },
      stages: [
        {
          at: 0.4,
          left: {
        sideTag: SIDE_US,
        tone: 'us',
        eyebrow: { zh: '第一幕 · 拂晓发现', en: 'ACT I · CONTACT' },
        title: { zh: 'PBY-5 卡特琳娜', en: 'PBY-5 Catalina' },
        meta: { zh: '联合飞机公司 PBY-5 · 远程侦察水上飞机', en: 'Consolidated PBY-5 · long-range patrol flying boat' },
        photo: {
          src: pby,
          caption: { zh: '1943年3月，阿留申群岛的 PBY-5A 卡特琳娜（VP-61）', en: 'PBY-5A Catalina of VP-61 over the Aleutians, March 1943' },
          credit: 'U.S. Navy'
        },
        params: [
          { label: { zh: '翼展', en: 'Wingspan' }, value: { zh: '31.7 m', en: '31.7 m' } },
          { label: { zh: '巡航速度', en: 'Cruise speed' }, value: { zh: '188 km/h', en: '188 km/h' } },
          { label: { zh: '航程', en: 'Range' }, value: { zh: '4,030 km', en: '4,030 km' } },
          { label: { zh: '任务', en: 'Role' }, value: { zh: '远程搜索 / 侦察', en: 'Search / reconnaissance' } }
        ],
        quote: {
          zh: '6月4日拂晓从东面展开搜索，5时34分报告“发现许多敌舰”，美军由此确认日军机动部队的位置。',
          en: 'Sweeping east at dawn on June 4, a PBY sighted “many ships” at 05:34, giving the U.S. fleet the first confirmed location of the Japanese carriers.'
        }
      },
      right: {
        sideTag: SIDE_IJN,
        tone: 'ijn',
        eyebrow: { zh: '第一幕 · 拂晓发现', en: 'ACT I · CONTACT' },
        title: { zh: '零式舰战 A6M2', en: 'Mitsubishi A6M2 Zero' },
        meta: { zh: '三菱 A6M2 零式舰上战斗机 · 舰队直卫', en: 'Mitsubishi A6M2 · fleet combat air patrol' },
        photo: {
          src: zero,
          caption: { zh: '1941年12月，零式舰战飞越赤城号', en: 'A6M2 Zero over Akagi, December 1941' },
          credit: 'IJN / public domain'
        },
        params: [
          { label: { zh: '最大速度', en: 'Max speed' }, value: { zh: '533 km/h', en: '533 km/h' } },
          { label: { zh: '航程', en: 'Range' }, value: { zh: '1,870 km', en: '1,870 km' } },
          { label: { zh: '武装', en: 'Armament' }, value: { zh: '2×20mm + 2×7.7mm', en: '2×20mm + 2×7.7mm' } },
          { label: { zh: '盟军代号', en: 'Allied code' }, value: 'Zeke' }
        ],
        quote: {
          zh: '零式在舰队上空担任直卫；机动与航程占优，却缺乏装甲与自封油箱。',
          en: 'The Zero kept watch over the fleet: superb range and agility, but no armor and no self-sealing tanks.'
        }
      }
        }
      ]
    },
    firstWave: {
      left: {
        sideTag: SIDE_US,
        tone: 'us',
        eyebrow: { zh: '第二幕 · 空袭中途岛', en: 'ACT II · MIDWAY UNDER ATTACK' },
        title: { zh: 'F4F 野猫 Wildcat', en: 'Grumman F4F Wildcat' },
        meta: { zh: '格鲁曼 F4F-3 · VMF-221 陆战队战斗机中队', en: 'Grumman F4F-3 · VMF-221 Marine fighter squadron' },
        photo: {
          src: wildcat,
          caption: { zh: '1941年，VF-5 中队的 F4F-3 野猫编队飞行', en: 'F4F-3 Wildcats of VF-5 in flight, c. 1941' },
          credit: 'U.S. Navy'
        },
        params: [
          { label: { zh: '最大速度', en: 'Max speed' }, value: { zh: '512 km/h', en: '512 km/h' } },
          { label: { zh: '翼展', en: 'Wingspan' }, value: { zh: '11.6 m', en: '11.6 m' } },
          { label: { zh: '武装', en: 'Armament' }, value: { zh: '4×12.7mm 机枪', en: '4×12.7mm machine guns' } },
          { label: { zh: '分队', en: 'Unit' }, value: 'VMF-221' }
        ],
        quote: {
          zh: 'VMF-221 的野猫紧急升空迎击，以惨重代价击落多架日机；面对零式与轰炸机群，多数飞行员经验不足。',
          en: 'VMF-221’s Wildcats scrambled to intercept and downed several raiders at heavy cost; facing Zeros and bombers, many pilots were inexperienced.'
        }
      },
      right: {
        sideTag: SIDE_IJN,
        tone: 'ijn',
        eyebrow: { zh: '第二幕 · 空袭中途岛', en: 'ACT II · MIDWAY UNDER ATTACK' },
        title: { zh: '九七舰攻 B5N2', en: 'Nakajima B5N2 “Kate”' },
        meta: { zh: '中岛 B5N2 · 第一攻击波水平/鱼雷轰炸机', en: 'Nakajima B5N2 · level/torpedo bomber of the first wave' },
        photo: {
          src: kate,
          caption: { zh: '1941年12月，九七舰攻（B5N2）飞越希卡姆机场', en: 'B5N2 “Kate” over Hickam Field, December 1941' },
          credit: 'Japanese Navy / CC0'
        },
        params: [
          { label: { zh: '最大速度', en: 'Max speed' }, value: { zh: '378 km/h', en: '378 km/h' } },
          { label: { zh: '乘员', en: 'Crew' }, value: { zh: '3 人', en: '3' } },
          { label: { zh: '挂载', en: 'Payload' }, value: { zh: '800kg 陆用炸弹', en: '800 kg land bomb' } },
          { label: { zh: '盟军代号', en: 'Allied code' }, value: 'Kate' }
        ],
        quote: {
          zh: '九七舰攻是机动部队的主力攻击机；空袭中途岛时挂载 800 公斤陆用炸弹，专为轰炸机场而设。',
          en: 'The B5N2 was the Kido Butai’s principal strike aircraft: for Midway it carried 800 kg land bombs meant for airfields.'
        }
      },
      stages: [
        {
          at: 0.75,
          left: {
            sideTag: SIDE_US,
            tone: 'us',
            eyebrow: { zh: '第二幕 · 陆航反击', en: 'ACT II · USAAF COUNTERSTRIKE' },
            title: { zh: 'B-17E 与 B-26 岸基轰炸机', en: 'USAAF B-17E & B-26' },
            meta: { zh: '美国陆军航空兵 · 中途岛岸基轰炸机分队', en: 'U.S. Army Air Forces · Midway-based bomber detachments' },
            photo: {
              src: b26Midway,
              caption: { zh: '1942年6月，中途岛：B-26 机组与座机（默里中尉）', en: 'Midway, June 1942: Lt. James Muri’s B-26 crew and aircraft' },
              credit: 'USAAF'
            },
            params: [
              { label: { zh: 'B-17E', en: 'B-17E' }, value: { zh: '17 架 · 高空水平轰炸', en: '17 · high-level bombing' } },
              { label: { zh: 'B-26', en: 'B-26' }, value: { zh: '4 架 · 低空鱼雷/轰炸突击', en: '4 · low-level torpedo/bomb runs' } },
              { label: { zh: '出击时间', en: 'Timing' }, value: { zh: '6月4日上午', en: 'Morning, June 4' } },
              { label: { zh: '战果', en: 'Result' }, value: { zh: '未直接命中航母', en: 'No direct carrier hits' } }
            ],
            quote: {
              zh: '陆航 B-17E 与 B-26 从东岛起飞反击南云舰队；未能直接命中航母，却证明中途岛航空兵仍在，迫使日军无法从容换装。',
              en: 'B-17Es and B-26s rose from Eastern Island to strike Nagumo’s fleet; they scored no direct carrier hits, but showed Midway’s air power was intact and kept the Japanese from rearming in peace.'
            }
          },
          right: {
            sideTag: SIDE_IJN,
            tone: 'ijn',
            eyebrow: { zh: '第二幕 · 换装两难', en: 'ACT II · THE REARMING DILEMMA' },
            title: { zh: '赤城 Akagi · 南云忠一', en: 'Akagi · Nagumo’s Dilemma' },
            meta: { zh: '机动部队旗舰 · 换装陆用炸弹与迟来的侦察报告', en: 'Flagship of the Kido Butai · land-bomb rearming and a late scout report' },
            photo: {
              src: akagi,
              caption: { zh: '1942年4月，赤城号飞行甲板', en: 'Flight deck of Akagi, April 1942' },
              credit: 'IJN / public domain'
            },
            params: [
              { label: { zh: '07:00', en: '07:00' }, value: { zh: '友永请求再次攻击中途岛', en: 'Tomonaga requests a second strike' } },
              { label: { zh: '换装命令', en: 'Rearm' }, value: { zh: '鱼雷换装陆用炸弹', en: 'Torpedoes swapped for land bombs' } },
              { label: { zh: '07:28', en: '07:28' }, value: { zh: '利根 4 号机报告发现美舰', en: 'Tone No. 4 reports U.S. ships' } },
              { label: { zh: '侦察失误', en: 'Scout gap' }, value: { zh: '搜索扇区缺口 · 4 号机延误', en: 'Search gap · No. 4 delayed' } }
            ],
            quote: {
              zh: '南云此前不知道美军航母就在附近；直到下令换装陆用炸弹后，利根 4 号机迟来的报告才让日军发现美舰，他随即陷入继续轰炸中途岛还是迎击美舰的两难。',
              en: 'Nagumo had no idea U.S. carriers were nearby. Only after ordering the rearm with land bombs did Tone No. 4’s delayed report reveal American ships, leaving him torn between striking Midway again and meeting the U.S. fleet.'
            }
          }
        }
      ]
    },
    torpedo: {
      left: {
        sideTag: SIDE_US,
        tone: 'us',
        eyebrow: { zh: '第三幕 · 鱼雷机悲歌', en: 'ACT III · THE TORPEDO SQUADRONS' },
        title: { zh: 'TBD-1 毁灭者', en: 'Douglas TBD-1 Devastator' },
        meta: { zh: '道格拉斯 TBD-1 · 舰载鱼雷轰炸机', en: 'Douglas TBD-1 · carrier torpedo bomber' },
        photo: {
          src: tbd,
          caption: { zh: '1942年6月4日，VT-3 中队的 TBD-1 毁灭者出击', en: 'TBD-1 Devastator of VT-3 in flight, June 4, 1942' },
          credit: 'U.S. Navy'
        },
        params: [
          { label: { zh: '最大速度', en: 'Max speed' }, value: { zh: '331 km/h', en: '331 km/h' } },
          { label: { zh: '乘员', en: 'Crew' }, value: { zh: '3 人', en: '3' } },
          { label: { zh: '挂载', en: 'Payload' }, value: { zh: '1× Mk 13 鱼雷', en: '1× Mk 13 torpedo' } },
          { label: { zh: '出击', en: 'Launched' }, value: { zh: '41 架 · 返航 6 架', en: '41 · 6 returned' } }
        ],
        quote: {
          zh: '7时至10时20分，三支鱼雷机中队先后低空强攻。没有一枚鱼雷命中，仅6架返航，却把零式直卫引到了低空。',
          en: 'From 07:00 to 10:20 three squadrons pressed home low-level attacks. No torpedo hit and only six aircraft returned, but the Zero CAP was pulled down to the waves.'
        }
      },
      right: {
        sideTag: SIDE_IJN,
        tone: 'ijn',
        eyebrow: { zh: '第三幕 · 鱼雷机悲歌', en: 'ACT III · THE TORPEDO SQUADRONS' },
        title: { zh: '零式舰战 A6M2', en: 'Mitsubishi A6M2 Zero' },
        meta: { zh: '三菱 A6M2 · 舰队直卫 CAP', en: 'Mitsubishi A6M2 · fleet CAP' },
        photo: {
          src: zero,
          caption: { zh: '1941年12月，零式舰战飞越赤城号', en: 'A6M2 Zero over Akagi, December 1941' },
          credit: 'IJN / public domain'
        },
        params: [
          { label: { zh: '最大速度', en: 'Max speed' }, value: { zh: '533 km/h', en: '533 km/h' } },
          { label: { zh: '作战半径', en: 'Combat radius' }, value: { zh: '约 560 km', en: '≈ 560 km' } },
          { label: { zh: '火力', en: 'Armament' }, value: { zh: '2×20mm + 2×7.7mm', en: '2×20mm + 2×7.7mm' } },
          { label: { zh: '弱点', en: 'Weakness' }, value: { zh: '无装甲 / 无自封油箱', en: 'No armor or self-sealing tanks' } }
        ],
        quote: {
          zh: '零式从高空俯冲扑向慢速的鱼雷机，在低空反复扫射，也不断被诱离舰队上空。',
          en: 'Zeros dove from on high onto the slow torpedo bombers, circling low to strafe — and were drawn ever farther from the fleet above.'
        }
      }
    },
    dive: {
      left: {
        sideTag: SIDE_US,
        tone: 'us',
        eyebrow: { zh: '第四幕 · 俯冲五分钟', en: 'ACT IV · FIVE MINUTES OF DIVE BOMBING' },
        title: { zh: 'SBD 无畏 Dauntless', en: 'Douglas SBD Dauntless' },
        meta: { zh: '道格拉斯 SBD · 舰载侦察轰炸机', en: 'Douglas SBD · carrier scout bomber' },
        photo: {
          src: sbd,
          caption: { zh: '1942年，SBD 无畏俯冲轰炸机投弹', en: 'SBD Dauntless dropping a bomb, c. 1942' },
          credit: 'U.S. Navy'
        },
        params: [
          { label: { zh: '最大速度', en: 'Max speed' }, value: { zh: '410 km/h', en: '410 km/h' } },
          { label: { zh: '挂载', en: 'Payload' }, value: { zh: '1×454 kg 炸弹', en: '1×454 kg bomb' } },
          { label: { zh: '俯冲角', en: 'Dive angle' }, value: { zh: '约 70°', en: '≈ 70°' } },
          { label: { zh: '战果', en: 'Result' }, value: { zh: '重创三艘航母', en: 'Three carriers crippled' } }
        ],
        quote: {
          zh: '10时22分至26分，企业号与约克城号的 SBD 从高空近乎垂直俯冲，五分钟内重创赤城、加贺、苍龙。',
          en: 'Between 10:22 and 10:26, Enterprise and Yorktown SBDs plunged nearly vertically to wreck Akagi, Kaga and Soryu in five minutes.'
        }
      },
      right: {
        sideTag: SIDE_IJN,
        tone: 'ijn',
        eyebrow: { zh: '第四幕 · 俯冲五分钟', en: 'ACT IV · FIVE MINUTES OF DIVE BOMBING' },
        title: { zh: '苍龙 Soryu', en: 'IJN Soryu' },
        meta: { zh: '苍龙级航空母舰 · 第二航空战队', en: 'Soryu-class carrier · Carrier Division 2' },
        photo: {
          src: soryu,
          caption: { zh: '1938年的苍龙号航空母舰', en: 'Japanese aircraft carrier Soryu, 1938' },
          credit: 'IJN / public domain'
        },
        params: [
          { label: { zh: '舰长', en: 'Length' }, value: { zh: '227.5 m', en: '227.5 m' } },
          { label: { zh: '排水量', en: 'Displacement' }, value: { zh: '15,900 t', en: '15,900 t' } },
          { label: { zh: '载机', en: 'Aircraft' }, value: { zh: '约 63 架', en: '≈ 63' } },
          { label: { zh: '结局', en: 'Fate' }, value: { zh: '6月4日 19:13 自沉', en: 'Scuttled 19:13, June 4' } }
        ],
        quote: {
          zh: '10时25分左右，数枚炸弹命中苍龙号飞行甲板；舰长随即下令弃舰，当晚由己方驱逐舰自沉。',
          en: 'Around 10:25 several bombs struck Soryu’s flight deck; her captain ordered abandon ship, and she was scuttled that evening.'
        }
      }
    },
    endgame: {
      left: {
        sideTag: SIDE_US,
        tone: 'us',
        eyebrow: { zh: '第五幕 · 飞龙反击与终局', en: 'ACT V · HIRYU’S STRIKE AND THE END' },
        title: { zh: '约克城 Yorktown', en: 'USS Yorktown (CV-5)' },
        meta: { zh: '约克城级航空母舰 · 第17特混舰队旗舰', en: 'Yorktown-class carrier · flagship of Task Force 17' },
        photo: {
          src: yorktown,
          caption: { zh: '1942年6月，约克城号（CV-5）在中途岛海域', en: 'USS Yorktown (CV-5) underway at Midway, 1942' },
          credit: 'U.S. Navy'
        },
        params: [
          { label: { zh: '舰长', en: 'Length' }, value: { zh: '251.4 m', en: '251.4 m' } },
          { label: { zh: '满载排水量', en: 'Displacement' }, value: { zh: '25,500 t', en: '25,500 t' } },
          { label: { zh: '载机', en: 'Aircraft' }, value: { zh: '约 90 架', en: '≈ 90' } },
          { label: { zh: '结局', en: 'Fate' }, value: { zh: '6月7日被伊-168击沉', en: 'Sunk by I-168, June 7' } }
        ],
        quote: {
          zh: '约克城号被飞龙号舰爆重创，抢修后拖航途中于6月7日被日本潜艇伊-168号击沉。',
          en: 'Crippled by Hiryu’s dive bombers, Yorktown was taken under tow and sunk by the Japanese submarine I-168 on June 7.'
        }
      },
      right: {
        sideTag: SIDE_IJN,
        tone: 'ijn',
        eyebrow: { zh: '第五幕 · 飞龙反击与终局', en: 'ACT V · HIRYU’S STRIKE AND THE END' },
        title: { zh: '飞龙 Hiryu', en: 'IJN Hiryu' },
        meta: { zh: '飞龙级航空母舰 · 第二航空战队', en: 'Hiryu-class carrier · Carrier Division 2' },
        photo: {
          src: hiryu,
          caption: { zh: '1939年的飞龙号航空母舰', en: 'Japanese aircraft carrier Hiryu, 1939' },
          credit: 'IJN / public domain'
        },
        params: [
          { label: { zh: '舰长', en: 'Length' }, value: { zh: '227.4 m', en: '227.4 m' } },
          { label: { zh: '排水量', en: 'Displacement' }, value: { zh: '17,300 t', en: '17,300 t' } },
          { label: { zh: '载机', en: 'Aircraft' }, value: { zh: '约 64 架', en: '≈ 64' } },
          { label: { zh: '结局', en: 'Fate' }, value: { zh: '6月5日自沉', en: 'Scuttled June 5' } }
        ],
        quote: {
          zh: '飞龙号舰爆重创约克城号；6月4日傍晚被企业号 SBD 重创，次日由己方驱逐舰自沉。',
          en: 'Hiryu’s Vals crippled Yorktown; that evening Enterprise SBDs wrecked Hiryu, and she was scuttled by her own destroyers the next day.'
        }
      }
    }
  }
}

// 第二幕 12s 起（友永请求再次攻击、南云下令换装）右侧卡片切换为赤城号与换装两难，左侧仍保持野猫
const fwAct = MIDWAY_CARD.acts.firstWave
const akagiDilemma = fwAct.stages?.[0]?.right
if (akagiDilemma) fwAct.stages?.unshift({ at: 0.375, left: fwAct.left, right: akagiDilemma })
