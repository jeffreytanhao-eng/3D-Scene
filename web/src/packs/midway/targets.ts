import type { TargetInfo } from '../types'

/**
 * 中途岛暂停点选目标详情：舰船、飞机与中途岛环礁。
 * key 与 scene.ts 中 userData.targetId 一一对应；历史数据沿用 OOB 与卡片口径。
 */
const bi = (zh: string, en: string) => ({ zh, en })
const spec = (zh: string, en: string, value: string | { zh: string; en: string }) => ({
  label: bi(zh, en),
  value
})

const US = bi('U.S. NAVY', 'U.S. NAVY')
const IJN = bi('IJN', 'IJN')
const BASE = bi('U.S. BASE', 'U.S. BASE')

const destroyerSpecs = [
  spec('舰长', 'Length', '118.5 m'),
  spec('满载排水量', 'Displacement', bi('约 2,500 t', '≈ 2,500 t')),
  spec('主炮', 'Main guns', bi('3×2 127 mm', '3×2 127 mm')),
  spec('鱼雷', 'Torpedoes', bi('2×4 610 mm', '2×4 610 mm'))
]

const newOrleansSpecs = [
  spec('舰长', 'Length', '179.2 m'),
  spec('满载排水量', 'Displacement', '12,463 t'),
  spec('主炮', 'Main guns', bi('3×3 203 mm', '3×3 203 mm')),
  spec('航速', 'Speed', bi('32.7 节', '32.7 kn'))
]

const porterSpecs = [
  spec('舰长', 'Length', '116.1 m'),
  spec('满载排水量', 'Displacement', bi('约 2,100 t', '≈ 2,100 t')),
  spec('主炮', 'Main guns', bi('4×2 127 mm', '4×2 127 mm')),
  spec('航速', 'Speed', bi('37 节', '37 kn'))
]

function kageroDestroyer(nameZh: string, nameEn: string, summaryZh: string, summaryEn: string, fateZh: string, fateEn: string): TargetInfo {
  return {
    name: bi(`${nameZh} ${nameEn}`, `IJN ${nameEn}`),
    type: bi('驱逐舰 · 阳炎级', 'Destroyer · Kagero-class'),
    meta: bi('第四 / 第十驱逐舰战队 · 机动部队护卫', 'DesDiv 4 / 10 · Kido Butai escort'),
    faction: 'ijn',
    sideTag: IJN,
    modelKey: 'kagero',
    summary: bi(summaryZh, summaryEn),
    specs: [...destroyerSpecs, spec('结局', 'Fate', bi(fateZh, fateEn))]
  }
}

export const MIDWAY_TARGETS: Record<string, TargetInfo> = {
  // ---------------------------------------------------------------- 航空母舰
  enterprise: {
    name: bi('企业号 Enterprise', 'USS Enterprise (CV-6)'),
    type: bi('约克城级航空母舰', 'Yorktown-class aircraft carrier'),
    meta: bi('第16特混舰队旗舰 · 斯普鲁恩斯', 'Flagship, Task Force 16 · Spruance'),
    faction: 'us',
    sideTag: US,
    modelKey: 'enterprise',
    summary: bi(
      '1938 年服役，绰号「大 E」。中途岛海战中，企业号的 SBD 俯冲轰炸机重创加贺、赤城，并在傍晚参与击沉飞龙号。',
      'Commissioned in 1938 and nicknamed the “Big E.” At Midway her SBD dive bombers wrecked Kaga and Akagi, then helped sink Hiryu that evening.'
    ),
    specs: [
      spec('舰长', 'Length', '246.6 m'),
      spec('满载排水量', 'Displacement', '25,500 t'),
      spec('载机', 'Aircraft', bi('约 80 架', '≈ 80')),
      spec('结局', 'Fate', bi('1947 年退役', 'Decommissioned 1947'))
    ]
  },
  hornet: {
    name: bi('大黄蜂号 Hornet', 'USS Hornet (CV-8)'),
    type: bi('约克城级航空母舰', 'Yorktown-class aircraft carrier'),
    meta: bi('第16特混舰队 · 米切尔上校', 'Task Force 16 · Capt. Mitscher'),
    faction: 'us',
    sideTag: US,
    modelKey: 'hornet',
    summary: bi(
      '1941 年服役，曾搭载杜立特空袭东京的 B-25。中途岛海战中随第16特混舰队出击，其第八鱼雷机中队的 TBD 几乎全军覆没。',
      'Commissioned in 1941, she carried Doolittle’s B-25s for the Tokyo raid. At Midway she sailed with TF 16, and Torpedo Squadron 8 was almost wiped out.'
    ),
    specs: [
      spec('舰长', 'Length', '251.4 m'),
      spec('满载排水量', 'Displacement', '25,500 t'),
      spec('载机', 'Aircraft', bi('约 80 架', '≈ 80')),
      spec('结局', 'Fate', bi('1942年10月圣克鲁斯海战沉没', 'Sunk at Santa Cruz, Oct 1942'))
    ]
  },
  yorktown: {
    name: bi('约克城号 Yorktown', 'USS Yorktown (CV-5)'),
    type: bi('约克城级航空母舰', 'Yorktown-class aircraft carrier'),
    meta: bi('第17特混舰队旗舰 · 弗莱彻', 'Flagship, Task Force 17 · Fletcher'),
    faction: 'us',
    sideTag: US,
    modelKey: 'yorktown',
    summary: bi(
      '珊瑚海受创后仅用 72 小时抢修出航。6月4日被飞龙号的九九舰爆与九七舰攻重创，弃舰后仍漂浮，6月7日被日本潜艇伊-168击沉。',
      'Patched up in just 72 hours after Coral Sea, she was crippled by Hiryu’s Vals and Kates on June 4 and sunk by the Japanese submarine I-168 on June 7.'
    ),
    specs: [
      spec('舰长', 'Length', '251.4 m'),
      spec('满载排水量', 'Displacement', '25,500 t'),
      spec('载机', 'Aircraft', bi('约 90 架', '≈ 90')),
      spec('结局', 'Fate', bi('1942年6月7日被伊-168击沉', 'Sunk by I-168, June 7, 1942'))
    ]
  },
  akagi: {
    name: bi('赤城 Akagi', 'IJN Akagi'),
    type: bi('舰队航空母舰', 'Fleet aircraft carrier'),
    meta: bi('赤城级 · 南云机动部队旗舰', 'Akagi-class · Flagship of Nagumo’s Kido Butai'),
    faction: 'ijn',
    sideTag: IJN,
    modelKey: 'akagi',
    summary: bi(
      '南云忠一中将坐镇赤城号指挥机动部队。6月4日 10:22 被企业号 SBD 的炸弹贯穿飞行甲板，引燃机库内正在加油换弹的飞机，6月5日凌晨由己方驱逐舰自沉。',
      'Vice Admiral Nagumo directed the Kido Butai from Akagi. At 10:22 on June 4 an Enterprise SBD bomb pierced her flight deck and ignited fueled, rearming aircraft; she was scuttled by her own destroyers early on June 5.'
    ),
    specs: [
      spec('舰长', 'Length', '260.7 m'),
      spec('满载排水量', 'Displacement', '42,750 t'),
      spec('载机', 'Aircraft', bi('约 66 架', '≈ 66')),
      spec('结局', 'Fate', bi('1942年6月5日自沉', 'Scuttled June 5, 1942'))
    ]
  },
  kaga: {
    name: bi('加贺 Kaga', 'IJN Kaga'),
    type: bi('舰队航空母舰', 'Fleet aircraft carrier'),
    meta: bi('加贺级 · 第一航空战队', 'Kaga-class · Carrier Division 1'),
    faction: 'ijn',
    sideTag: IJN,
    modelKey: 'kaga',
    summary: bi(
      '由战列舰改装而成，1935 年完成现代化改装。6月4日 10:22 被企业号 SBD 连续命中，舰桥被毁、舰长冈田次作阵亡，当晚由己方驱逐舰自沉。',
      'Rebuilt from a battleship and modernized in 1935, she was hit repeatedly by Enterprise SBDs at 10:22 on June 4; her bridge was wrecked and Capt. Okada killed, and she was scuttled that evening.'
    ),
    specs: [
      spec('舰长', 'Length', '247.7 m'),
      spec('满载排水量', 'Displacement', '42,541 t'),
      spec('载机', 'Aircraft', bi('约 72 架', '≈ 72')),
      spec('结局', 'Fate', bi('1942年6月4日自沉', 'Scuttled June 4, 1942'))
    ]
  },
  soryu: {
    name: bi('苍龙 Soryu', 'IJN Soryu'),
    type: bi('舰队航空母舰', 'Fleet aircraft carrier'),
    meta: bi('苍龙级 · 第二航空战队', 'Soryu-class · Carrier Division 2'),
    faction: 'ijn',
    sideTag: IJN,
    modelKey: 'soryu',
    summary: bi(
      '10时25分左右，数枚炸弹命中苍龙号飞行甲板；舰长柳本柳作随即下令弃舰，当晚由己方驱逐舰自沉。',
      'Around 10:25 several bombs struck Soryu’s flight deck; Capt. Yanagimoto ordered abandon ship, and she was scuttled by her own destroyers that evening.'
    ),
    specs: [
      spec('舰长', 'Length', '227.5 m'),
      spec('排水量', 'Displacement', '15,900 t'),
      spec('载机', 'Aircraft', bi('约 63 架', '≈ 63')),
      spec('结局', 'Fate', bi('1942年6月4日 19:13 自沉', 'Scuttled 19:13, June 4, 1942'))
    ]
  },
  hiryu: {
    name: bi('飞龙 Hiryu', 'IJN Hiryu'),
    type: bi('舰队航空母舰', 'Fleet aircraft carrier'),
    meta: bi('飞龙级 · 第二航空战队 · 山口多闻', 'Hiryu-class · Carrier Division 2 · Yamaguchi'),
    faction: 'ijn',
    sideTag: IJN,
    modelKey: 'hiryu',
    summary: bi(
      '山口多闻少将坐镇飞龙号率先反击：中午九九舰爆重创约克城号，下午九七舰攻再次命中。傍晚被企业号 SBD 重创，6月5日由己方驱逐舰自沉，山口随舰。',
      'Rear Admiral Yamaguchi struck back from Hiryu: her Vals crippled Yorktown at noon and her Kates hit her again that afternoon. Wrecked by Enterprise SBDs that evening, Hiryu was scuttled on June 5 with Yamaguchi aboard.'
    ),
    specs: [
      spec('舰长', 'Length', '227.4 m'),
      spec('排水量', 'Displacement', '17,300 t'),
      spec('载机', 'Aircraft', bi('约 64 架', '≈ 64')),
      spec('结局', 'Fate', bi('1942年6月5日自沉', 'Scuttled June 5, 1942'))
    ]
  },

  // ---------------------------------------------------------------- 日军舰艇
  yamato: {
    name: bi('大和 Yamato', 'IJN Yamato'),
    type: bi('战列舰 · 大和级', 'Battleship · Yamato-class'),
    meta: bi('联合舰队旗舰 · 山本五十六（场景以同级武藏号模型呈现）', 'Flagship, Combined Fleet · Yamamoto (model: sister Musashi)'),
    faction: 'ijn',
    sideTag: IJN,
    modelKey: 'yamato',
    summary: bi(
      '山本五十六坐镇大和号指挥 MI 作战。中途岛海战时随主力部队在机动部队后方跟进，未与美军水面舰艇交火。',
      'Admiral Yamamoto directed Operation MI from Yamato. At Midway the Main Body trailed Nagumo’s carriers and never came within gun range of the U.S. fleet.'
    ),
    specs: [
      spec('舰长', 'Length', '263.0 m'),
      spec('满载排水量', 'Displacement', '72,800 t'),
      spec('主炮', 'Main guns', bi('3×3 460 mm', '3×3 460 mm')),
      spec('结局', 'Fate', bi('1945年4月7日天一号作战沉没', 'Sunk in Operation Ten-Go, Apr 7, 1945'))
    ]
  },
  nagato: {
    name: bi('长门 Nagato', 'IJN Nagato'),
    type: bi('战列舰 · 长门级', 'Battleship · Nagato-class'),
    meta: bi('联合舰队主力部队', 'Main Body, Combined Fleet'),
    faction: 'ijn',
    sideTag: IJN,
    modelKey: 'nagato',
    summary: bi(
      '长门级一号舰，曾长期担任联合舰队旗舰，至 1942 年由大和号接替。中途岛海战时与山本主力部队同行。',
      'Namesake of the Nagato class, she served as Combined Fleet flagship until Yamato succeeded her in 1942 and sailed with Yamamoto’s Main Body at Midway.'
    ),
    specs: [
      spec('舰长', 'Length', '224.9 m'),
      spec('满载排水量', 'Displacement', bi('约 39,100 t', '≈ 39,100 t')),
      spec('主炮', 'Main guns', bi('4×2 410 mm', '4×2 410 mm')),
      spec('结局', 'Fate', bi('1946年比基尼环礁核试验沉没', 'Sunk in 1946 Bikini atomic test'))
    ]
  },
  mutsu: {
    name: bi('陆奥 Mutsu', 'IJN Mutsu'),
    type: bi('战列舰 · 长门级', 'Battleship · Nagato-class'),
    meta: bi('第一战队 · 山本主力部队（场景以同级长门号模型呈现）', 'BatDiv 1 · Yamamoto’s Main Body (model: sister Nagato)'),
    faction: 'ijn',
    sideTag: IJN,
    modelKey: 'nagato',
    summary: bi(
      '长门级二号舰，与长门号、大和号同属第一战队，中途岛海战时随山本主力部队在大和号后方跟进。1943 年 6 月 8 日在吴港外海因弹药库爆炸沉没。',
      'Second ship of the Nagato class, she sailed with Nagato and Yamato in BatDiv 1 during the Midway operation. She was lost to a magazine explosion near Kure on June 8, 1943.'
    ),
    specs: [
      spec('舰长', 'Length', '224.9 m'),
      spec('满载排水量', 'Displacement', bi('约 39,050 t', '≈ 39,050 t')),
      spec('主炮', 'Main guns', bi('4×2 410 mm', '4×2 410 mm')),
      spec('结局', 'Fate', bi('1943年6月8日爆炸沉没', 'Lost to magazine explosion, June 8, 1943'))
    ]
  },
  haruna: {
    name: bi('榛名 Haruna', 'IJN Haruna'),
    type: bi('高速战列舰 · 金刚级', 'Fast battleship · Kongo-class'),
    meta: bi('第三战队 · 南云机动部队护卫', 'Battleship Division 3 · Kido Butai escort'),
    faction: 'ijn',
    sideTag: IJN,
    modelKey: 'haruna',
    summary: bi(
      '金刚级高速战列舰，1930 年代完成改装。中途岛海战中与雾岛号一同编入南云机动部队，为四艘航母提供近距离火力掩护。',
      'A Kongo-class fast battleship rebuilt in the 1930s, she served with Kirishima in Nagumo’s carrier force, providing close fire support at Midway.'
    ),
    specs: [
      spec('舰长', 'Length', '222.0 m'),
      spec('满载排水量', 'Displacement', bi('约 36,600 t', '≈ 36,600 t')),
      spec('主炮', 'Main guns', bi('4×2 356 mm', '4×2 356 mm')),
      spec('结局', 'Fate', bi('1945年7月28日吴港空袭沉没', 'Sunk at Kure, July 28, 1945'))
    ]
  },
  kirishima: {
    name: bi('雾岛 Kirishima', 'IJN Kirishima'),
    type: bi('高速战列舰 · 金刚级', 'Fast battleship · Kongo-class'),
    meta: bi('第三战队 · 南云机动部队护卫（场景以同级榛名号模型呈现）', 'Battleship Division 3 · Kido Butai escort (model: sister Haruna)'),
    faction: 'ijn',
    sideTag: IJN,
    modelKey: 'haruna',
    summary: bi(
      '金刚级高速战列舰，与榛名号同属第三战队第二小队，中途岛海战中随南云机动部队行动；1942 年 11 月瓜达尔卡纳尔海战中被美军战列舰华盛顿号击沉。',
      'A Kongo-class fast battleship serving with Haruna in BatDiv 3’s Second Section, she screened Nagumo’s carriers at Midway and was sunk by USS Washington at Guadalcanal in November 1942.'
    ),
    specs: [
      spec('舰长', 'Length', '222.0 m'),
      spec('满载排水量', 'Displacement', bi('约 36,600 t', '≈ 36,600 t')),
      spec('主炮', 'Main guns', bi('4×2 356 mm', '4×2 356 mm')),
      spec('结局', 'Fate', bi('1942年11月15日沉没', 'Sunk Nov 15, 1942'))
    ]
  },
  hosho: {
    name: bi('凤翔 Hosho', 'IJN Hosho'),
    type: bi('轻型航空母舰', 'Light aircraft carrier'),
    meta: bi('山本主力部队 · 反潜护航', 'Main Body · ASW escort'),
    faction: 'ijn',
    sideTag: IJN,
    modelKey: 'hosho',
    summary: bi(
      '1922 年服役，是世界上第一艘专为舰载机起降设计的航空母舰。中途岛海战时随山本主力部队行动，执行反潜与护航任务。',
      'Commissioned in 1922 as the world’s first carrier designed from the keel up for aircraft, Hosho operated with Yamamoto’s Main Body on ASW and escort duty at Midway.'
    ),
    specs: [
      spec('舰长', 'Length', '168.0 m'),
      spec('满载排水量', 'Displacement', bi('约 10,500 t', '≈ 10,500 t')),
      spec('航速', 'Speed', bi('25 节', '25 kn')),
      spec('结局', 'Fate', bi('战后拆解', 'Scrapped after the war'))
    ]
  },
  nagara: {
    name: bi('长良 Nagara', 'IJN Nagara'),
    type: bi('轻巡洋舰 · 长良级', 'Light cruiser · Nagara-class'),
    meta: bi('第十驱逐舰战队旗舰 · 木村进（场景以同级五十铃号模型呈现）', 'Flagship, DesRon 10 · Kimura (model: sister Isuzu)'),
    faction: 'ijn',
    sideTag: IJN,
    modelKey: 'isuzu',
    summary: bi(
      '木村进少将坐镇长良号，率领第十驱逐舰战队的 11 艘驱逐舰为南云机动部队护航。',
      'Rear Admiral Susumu Kimura flew his flag in Nagara, leading the 11 destroyers of Destroyer Squadron 10 as close escort for Nagumo’s carriers.'
    ),
    specs: [
      spec('舰长', 'Length', '162.1 m'),
      spec('排水量', 'Displacement', '5,170 t'),
      spec('主炮', 'Main guns', bi('7×140 mm', '7×140 mm')),
      spec('航速', 'Speed', bi('36 节', '36 kn'))
    ]
  },
  sendai: {
    name: bi('川内 Sendai', 'IJN Sendai'),
    type: bi('轻巡洋舰 · 川内级', 'Light cruiser · Sendai-class'),
    meta: bi('第三驱逐舰战队旗舰 · 山本主力部队警戒（场景以五十铃号模型呈现）', 'Flagship, DesRon 3 · Main Body screen (model: Isuzu)'),
    faction: 'ijn',
    sideTag: IJN,
    modelKey: 'isuzu',
    summary: bi(
      '川内级一号舰，桥本信太郎少将坐镇，率第三驱逐舰战队随山本主力部队行动，为战列舰编队提供反潜与防空警戒。1943 年 11 月 2 日在布干维尔海战中被美军巡洋舰击沉。',
      'Lead ship of the Sendai class, flying Rear Admiral Shintaro Hashimoto’s flag, she led Destroyer Squadron 3 screening Yamamoto’s battleships and was sunk by U.S. cruisers at the Battle of Empress Augusta Bay on November 2, 1943.'
    ),
    specs: [
      spec('舰长', 'Length', '162.1 m'),
      spec('排水量', 'Displacement', '5,195 t'),
      spec('主炮', 'Main guns', bi('7×140 mm', '7×140 mm')),
      spec('结局', 'Fate', bi('1943年11月2日沉没', 'Sunk Nov 2, 1943'))
    ]
  },
  tone: {
    name: bi('利根 Tone', 'IJN Tone'),
    type: bi('重巡洋舰 · 利根级', 'Heavy cruiser · Tone-class'),
    meta: bi('第八战队 · 机动部队侦察', 'Cruiser Division 8 · Kido Butai scout'),
    faction: 'ijn',
    sideTag: IJN,
    modelKey: 'tone',
    summary: bi(
      '利根级一号舰，与筑摩同属第八战队，负责机动部队侦察。6月4日晨，利根 4 号水上侦察机因弹射器故障推迟起飞，其发现美军舰队的报告引发了南云换装的混乱。',
      'With her sister Chikuma, Tone scouted for the Kido Butai. On the morning of June 4 her No. 4 floatplane was delayed by a catapult fault; its sighting report of U.S. ships triggered Nagumo’s rearming turmoil.'
    ),
    specs: [
      spec('舰长', 'Length', '201.6 m'),
      spec('满载排水量', 'Displacement', bi('约 15,200 t', '≈ 15,200 t')),
      spec('主炮', 'Main guns', bi('4×2 203 mm', '4×2 203 mm')),
      spec('水上机', 'Floatplanes', bi('6 架', '6'))
    ]
  },
  chikuma: {
    name: bi('筑摩 Chikuma', 'IJN Chikuma'),
    type: bi('重巡洋舰 · 利根级', 'Heavy cruiser · Tone-class'),
    meta: bi('第八战队 · 机动部队侦察（场景以同级利根号模型呈现）', 'Cruiser Division 8 · Kido Butai scout (model: sister Tone)'),
    faction: 'ijn',
    sideTag: IJN,
    modelKey: 'tone',
    summary: bi(
      '利根级二号舰，与利根一同为南云机动部队担任侦察警戒，其水上侦察机也参与了对美军舰队的搜索。1944 年 10 月萨马岛海战中沉没。',
      'The second Tone-class cruiser, she and Tone provided the Kido Butai’s scouting screen; her floatplanes also searched for the U.S. fleet. She was lost at Samar in October 1944.'
    ),
    specs: [
      spec('舰长', 'Length', '201.6 m'),
      spec('满载排水量', 'Displacement', bi('约 15,200 t', '≈ 15,200 t')),
      spec('主炮', 'Main guns', bi('4×2 203 mm', '4×2 203 mm')),
      spec('结局', 'Fate', bi('1944年10月25日萨马岛海战沉没', 'Sunk at Samar, Oct 25, 1944'))
    ]
  },
  ryujo: {
    name: bi('龙骧 Ryujo', 'IJN Ryujo'),
    type: bi('轻型航空母舰', 'Light aircraft carrier'),
    meta: bi('北方部队 · 细萱戊子郎 · AL 作战', 'Northern Force · Hosogaya · Operation AL'),
    faction: 'ijn',
    sideTag: IJN,
    modelKey: 'ryujo',
    summary: bi(
      '龙骧号随细萱戊子郎中将的北方部队进攻阿留申群岛，执行 AL 牵制作战，未与南云机动部队会合。1942 年 8 月在东所罗门海战中被击沉。',
      'Ryujo operated with Rear Admiral Hosogaya’s Northern Force against the Aleutians as the AL diversion, never joining Nagumo’s carriers. She was sunk at the Battle of the Eastern Solomons in August 1942.'
    ),
    specs: [
      spec('舰长', 'Length', '180.0 m'),
      spec('满载排水量', 'Displacement', bi('约 12,700 t', '≈ 12,700 t')),
      spec('航速', 'Speed', bi('29 节', '29 kn')),
      spec('结局', 'Fate', bi('1942年8月24日被击沉', 'Sunk Aug 24, 1942'))
    ]
  },
  arashi: kageroDestroyer(
    '岚',
    'Arashi',
    '6月4日上午，岚号对美军潜艇鹦鹉螺号（USS Nautilus）实施深水炸弹攻击后掉队追赶主力；麦克拉斯基少校的 SBD 机群循着它的航迹找到了南云机动部队。',
    'On the morning of June 4 Arashi depth-charged the USS Nautilus and then fell behind catching up; Lt. Cmdr. McClusky’s SBDs followed her wake straight to Nagumo’s carriers.',
    '1943年8月6日维拉拉维拉海战沉没',
    'Sunk at Vella Gulf, Aug 6, 1943'
  ),
  hagikaze: kageroDestroyer(
    '萩风',
    'Hagikaze',
    '阳炎级驱逐舰，隶属第四驱逐舰战队，为南云机动部队护航；6月4日夜参与处置失去战斗力的日军航母。',
    'A Kagero-class destroyer of Destroyer Division 4 escorting Nagumo’s carriers; that night she helped dispose of the crippled Japanese carriers.',
    '1943年8月6日维拉拉维拉海战沉没',
    'Sunk at Vella Gulf, Aug 6, 1943'
  ),
  nowaki: kageroDestroyer(
    '野分',
    'Nowaki',
    '阳炎级驱逐舰，第四驱逐舰战队成员，中途岛海战中为机动部队护航；1944 年莱特湾海战中被美军水面舰艇击沉。',
    'A Kagero-class destroyer of Destroyer Division 4, she screened the Kido Butai at Midway and was sunk by U.S. surface forces during the Battle of Leyte Gulf in 1944.',
    '1944年10月26日萨马岛海域沉没',
    'Sunk off Samar, Oct 26, 1944'
  ),
  akigumo: kageroDestroyer(
    '秋云',
    'Akigumo',
    '阳炎级驱逐舰（按阳炎级设计建造），隶属第十驱逐舰战队，中途岛海战中为南云机动部队护航。',
    'A Kagero-class destroyer of Destroyer Division 10, she helped screen Nagumo’s carriers at Midway.',
    '1944年4月11日被美军潜艇击沉',
    'Torpedoed by USS Redfin, Apr 11, 1944'
  ),
  maikaze: kageroDestroyer(
    '舞风', 'Maikaze',
    '阳炎级驱逐舰，第四驱逐舰战队成员，中途岛海战中为南云机动部队护航；1944 年特鲁克环礁遭美军水面舰艇击沉。',
    'A Kagero-class destroyer of Destroyer Division 4 screening Nagumo’s carriers at Midway; sunk by U.S. surface ships at Truk in 1944.',
    '1944年2月17日特鲁克沉没', 'Sunk at Truk, Feb 17, 1944'
  ),
  kazagumo: kageroDestroyer(
    '风云', 'Kazagumo',
    '夕云级首舰，第十驱逐舰战队旗舰，中途岛海战中在机动部队外圈警戒；1944 年莱特湾海战中被美军潜艇击沉。',
    'Lead ship of the Yugumo class and flagship of Destroyer Division 10, she screened the Kido Butai at Midway and was torpedoed by a U.S. submarine at Leyte Gulf in 1944.',
    '1944年10月8日莱特湾沉没', 'Torpedoed at Leyte Gulf, Oct 8, 1944'
  ),
  makigumo: kageroDestroyer(
    '卷云', 'Makigumo',
    '夕云级驱逐舰，隶属第十驱逐舰战队，为南云机动部队护航；1943 年 2 月触雷后自沉。',
    'A Yugumo-class destroyer of Destroyer Division 10 screening the Kido Butai; scuttled after striking a mine in February 1943.',
    '1943年2月1日触雷自沉', 'Scuttled after mine damage, Feb 1, 1943'
  ),
  yugumo: kageroDestroyer(
    '夕云', 'Yugumo',
    '夕云级一号舰，隶属第十驱逐舰战队，中途岛海战中为机动部队护航；1943 年 10 月维拉拉维拉海战中被击沉。',
    'Lead ship of the Yugumo class in Destroyer Division 10, she screened the Kido Butai at Midway and was sunk at Vella Lavella in October 1943.',
    '1943年10月6日维拉拉维拉沉没', 'Sunk at Vella Lavella, Oct 6, 1943'
  ),
  isokaze: kageroDestroyer(
    '矶风', 'Isokaze',
    '阳炎级驱逐舰，第十七驱逐舰战队成员，为南云机动部队护航；1945 年 4 月坊之岬海战中沉没。',
    'A Kagero-class destroyer of Destroyer Division 17 screening Nagumo’s carriers; sunk off Cape Bonomisaki in April 1945.',
    '1945年4月7日坊之岬沉没', 'Sunk off Cape Bonomisaki, Apr 7, 1945'
  ),
  urakaze: kageroDestroyer(
    '浦风', 'Urakaze',
    '阳炎级驱逐舰，第十七驱逐舰战队成员，中途岛海战中随机动部队行动；1944 年 11 月被美军潜艇击沉。',
    'A Kagero-class destroyer of Destroyer Division 17 with the Kido Butai at Midway; torpedoed by a U.S. submarine in November 1944.',
    '1944年11月21日沉没', 'Sunk Nov 21, 1944'
  ),
  tanikaze: kageroDestroyer(
    '谷风', 'Tanikaze',
    '阳炎级驱逐舰，第十七驱逐舰战队成员，中途岛海战中为机动部队护航；1944 年 6 月被美军潜艇击沉。',
    'A Kagero-class destroyer of Destroyer Division 17 screening the Kido Butai at Midway; sunk by a U.S. submarine in June 1944.',
    '1944年6月9日沉没', 'Sunk June 9, 1944'
  ),
  hamakaze: kageroDestroyer(
    '滨风', 'Hamakaze',
    '阳炎级驱逐舰，第十七驱逐舰战队成员，中途岛海战中随南云机动部队行动；1945 年 4 月坊之岬海战中沉没。',
    'A Kagero-class destroyer of Destroyer Division 17 with Nagumo’s force at Midway; sunk off Cape Bonomisaki in April 1945.',
    '1945年4月7日坊之岬沉没', 'Sunk off Cape Bonomisaki, Apr 7, 1945'
  ),

  ayanami: {
    ...kageroDestroyer(
      '绫波', 'Ayanami',
      '特型（吹雪级）驱逐舰，第十九驱逐舰战队成员，随第三驱逐舰战队为山本主力部队警戒；1942 年 11 月 15 日第三次所罗门海战中沉没。',
      'A Fubuki-class destroyer of Destroyer Division 19, screening Yamamoto’s Main Body with DesRon 3; sunk at the Naval Battle of Guadalcanal on November 15, 1942.',
      '1942年11月15日沉没', 'Sunk Nov 15, 1942'
    ),
    type: bi('驱逐舰 · 吹雪级（特型）', 'Destroyer · Fubuki-class'),
    meta: bi('第三驱逐舰战队 · 第十九驱逐队 · 山本主力部队警戒（场景以阳炎级模型呈现）', 'DesDiv 19, DesRon 3 · Main Body screen (model: Kagero-class)')
  },
  isonami: {
    ...kageroDestroyer(
      '矶波', 'Isonami',
      '特型（吹雪级）驱逐舰，第十九驱逐舰战队成员，中途岛海战中随山本主力部队警戒；1943 年 9 月 7 日在巴布亚新几内亚近海被美军潜艇鳊鱼号击沉。',
      'A Fubuki-class destroyer of Destroyer Division 19 screening the Main Body at Midway; torpedoed by USS Snook off New Guinea on September 7, 1943.',
      '1943年9月7日沉没', 'Sunk Sep 7, 1943'
    ),
    type: bi('驱逐舰 · 吹雪级（特型）', 'Destroyer · Fubuki-class'),
    meta: bi('第三驱逐舰战队 · 第十九驱逐队 · 山本主力部队警戒（场景以阳炎级模型呈现）', 'DesDiv 19, DesRon 3 · Main Body screen (model: Kagero-class)')
  },
  shikinami: {
    ...kageroDestroyer(
      '敷波', 'Shikinami',
      '特型（吹雪级）驱逐舰，第十九驱逐舰战队成员，中途岛海战中为山本主力部队警戒；1944 年 9 月 12 日在南海被美军潜艇黑鲈号击沉。',
      'A Fubuki-class destroyer of Destroyer Division 19 screening the Main Body at Midway; sunk by USS Growler in the South China Sea on September 12, 1944.',
      '1944年9月12日沉没', 'Sunk Sep 12, 1944'
    ),
    type: bi('驱逐舰 · 吹雪级（特型）', 'Destroyer · Fubuki-class'),
    meta: bi('第三驱逐舰战队 · 第十九驱逐队 · 山本主力部队警戒（场景以阳炎级模型呈现）', 'DesDiv 19, DesRon 3 · Main Body screen (model: Kagero-class)')
  },
  uranami: {
    ...kageroDestroyer(
      '浦波', 'Uranami',
      '特型（吹雪级）驱逐舰，第十九驱逐舰战队成员，中途岛海战中随山本主力部队行动；1944 年 10 月 26 日在莱特湾海战中被美军舰载机击沉。',
      'A Fubuki-class destroyer of Destroyer Division 19 with the Main Body at Midway; sunk by U.S. carrier aircraft during the Battle of Leyte Gulf on October 26, 1944.',
      '1944年10月26日沉没', 'Sunk Oct 26, 1944'
    ),
    type: bi('驱逐舰 · 吹雪级（特型）', 'Destroyer · Fubuki-class'),
    meta: bi('第三驱逐舰战队 · 第十九驱逐队 · 山本主力部队警戒（场景以阳炎级模型呈现）', 'DesDiv 19, DesRon 3 · Main Body screen (model: Kagero-class)')
  },

  // ---------------------------------------------------------------- 美军舰艇
  portland: {
    name: bi('波特兰号 Portland', 'USS Portland (CA-33)'),
    type: bi('重巡洋舰 · 波特兰级', 'Heavy cruiser · Portland-class'),
    meta: bi('第17特混舰队护航', 'Task Force 17 escort'),
    faction: 'us',
    sideTag: US,
    modelKey: 'portland',
    summary: bi(
      '波特兰级一号舰，1942 年 6 月随弗莱彻的第17特混舰队参加中途岛海战，为约克城号提供防空与护航。',
      'Lead ship of the Portland class, she sailed with Fletcher’s Task Force 17 at Midway, screening Yorktown with anti-aircraft fire.'
    ),
    specs: [
      spec('舰长', 'Length', '185.9 m'),
      spec('满载排水量', 'Displacement', '12,755 t'),
      spec('主炮', 'Main guns', bi('3×3 203 mm', '3×3 203 mm')),
      spec('航速', 'Speed', bi('32.7 节', '32.7 kn'))
    ]
  },
  pensacola: {
    name: bi('彭萨科拉号 Pensacola', 'USS Pensacola (CA-24)'),
    type: bi('重巡洋舰 · 彭萨科拉级', 'Heavy cruiser · Pensacola-class'),
    meta: bi('第16特混舰队护航', 'Task Force 16 escort'),
    faction: 'us',
    sideTag: US,
    modelKey: 'pensacola',
    summary: bi(
      '彭萨科拉级首舰，美国海军第一型条约重巡洋舰。中途岛海战中隶属第16特混舰队，为斯普鲁恩斯护航。',
      'Lead ship of the Pensacola class and the U.S. Navy’s first treaty heavy cruiser, she screened Spruance’s Task Force 16 at Midway.'
    ),
    specs: [
      spec('舰长', 'Length', '178.0 m'),
      spec('满载排水量', 'Displacement', bi('约 11,500 t', '≈ 11,500 t')),
      spec('主炮', 'Main guns', bi('10×203 mm', '10×203 mm')),
      spec('结局', 'Fate', bi('1948年作为靶舰沉没', 'Sunk as a target, 1948'))
    ]
  },
  neworleans: {
    name: bi('新奥尔良号 New Orleans', 'USS New Orleans (CA-32)'),
    type: bi('重巡洋舰 · 新奥尔良级', 'Heavy cruiser · New Orleans-class'),
    meta: bi('第16特混舰队护航', 'Task Force 16 escort'),
    faction: 'us',
    sideTag: US,
    modelKey: 'neworleans',
    summary: bi(
      '新奥尔良级首舰，中途岛海战中随第16特混舰队行动；同年 11 月塔萨法隆加海战中舰艏被鱼雷炸断，仍顽强返航。',
      'Lead ship of the New Orleans class, she screened Task Force 16 at Midway; at Tassafaronga that November a torpedo blew off her bow and she still made it home.'
    ),
    specs: newOrleansSpecs
  },
  minneapolis: {
    name: bi('明尼阿波利斯号 Minneapolis', 'USS Minneapolis (CA-36)'),
    type: bi('重巡洋舰 · 新奥尔良级', 'Heavy cruiser · New Orleans-class'),
    meta: bi('第16特混舰队护航（场景以同级新奥尔良号模型呈现）', 'Task Force 16 escort (model: sister New Orleans)'),
    faction: 'us',
    sideTag: US,
    modelKey: 'neworleans',
    summary: bi(
      '新奥尔良级重巡洋舰，随第16特混舰队参加中途岛海战，为航母编队提供远程防空与屏护。',
      'A New Orleans-class heavy cruiser, she sailed with Task Force 16 at Midway, screening the carriers against air attack.'
    ),
    specs: newOrleansSpecs
  },
  astoria: {
    name: bi('阿斯托利亚号 Astoria', 'USS Astoria (CA-34)'),
    type: bi('重巡洋舰 · 新奥尔良级', 'Heavy cruiser · New Orleans-class'),
    meta: bi('第17特混舰队护航（场景以同级新奥尔良号模型呈现）', 'Task Force 17 escort (model: sister New Orleans)'),
    faction: 'us',
    sideTag: US,
    modelKey: 'neworleans',
    summary: bi(
      '新奥尔良级重巡洋舰，跟随弗莱彻的第17特混舰队掩护约克城号；1942 年 8 月萨沃岛海战中被日军巡洋舰击沉。',
      'A New Orleans-class cruiser screening Yorktown with Fletcher’s Task Force 17, she was sunk by Japanese cruisers at the Battle of Savo Island in August 1942.'
    ),
    specs: newOrleansSpecs
  },
  atlanta: {
    name: bi('亚特兰大号 Atlanta', 'USS Atlanta (CL-51)'),
    type: bi('防空轻巡洋舰 · 亚特兰大级', 'Anti-aircraft light cruiser · Atlanta-class'),
    meta: bi('第16特混舰队护航', 'Task Force 16 escort'),
    faction: 'us',
    sideTag: US,
    modelKey: 'atlanta',
    summary: bi(
      '专用防空巡洋舰，装备 8 座双联装 127 毫米高平两用炮。中途岛海战中为第16特混舰队提供防空屏护，同年 11 月瓜达尔卡纳尔海战中被重创后自沉。',
      'A cruiser built for anti-aircraft defense with eight twin 5-inch dual-purpose mounts, she screened Task Force 16 at Midway and was scuttled after being crippled at Guadalcanal that November.'
    ),
    specs: [
      spec('舰长', 'Length', '164.9 m'),
      spec('满载排水量', 'Displacement', bi('约 7,400 t', '≈ 7,400 t')),
      spec('主炮', 'Main guns', bi('8×2 127 mm', '8×2 127 mm')),
      spec('结局', 'Fate', bi('1942年11月13日自沉', 'Scuttled Nov 13, 1942'))
    ]
  },
  phelps: {
    name: bi('菲尔普斯号 Phelps', 'USS Phelps (DD-360)'),
    type: bi('驱逐领舰 · 波特级', 'Destroyer leader · Porter-class'),
    meta: bi('第16特混舰队护航', 'Task Force 16 escort'),
    faction: 'us',
    sideTag: US,
    modelKey: 'porter',
    summary: bi(
      '波特级驱逐领舰，中途岛海战期间随第16特混舰队护航，承担反潜与防空警戒。',
      'A Porter-class destroyer leader, she screened Task Force 16 at Midway on anti-submarine and anti-aircraft watch.'
    ),
    specs: porterSpecs
  },
  worden: {
    name: bi('沃登号 Worden', 'USS Worden (DD-352)'),
    type: bi('驱逐舰 · 波特级', 'Destroyer · Porter-class'),
    meta: bi('第16特混舰队护航', 'Task Force 16 escort'),
    faction: 'us',
    sideTag: US,
    modelKey: 'porter',
    summary: bi(
      '波特级驱逐舰，中途岛海战中为第16特混舰队护航；1943 年 1 月在阿姆奇特卡岛附近触礁沉没。',
      'A Porter-class destroyer screening Task Force 16 at Midway, she was lost after running aground near Amchitka in January 1943.'
    ),
    specs: porterSpecs
  },
  balch: {
    name: bi('巴尔奇号 Balch', 'USS Balch (DD-363)'),
    type: bi('驱逐舰 · 波特级', 'Destroyer · Porter-class'),
    meta: bi('第16特混舰队护航', 'Task Force 16 escort'),
    faction: 'us',
    sideTag: US,
    modelKey: 'porter',
    summary: bi(
      '波特级驱逐舰，随第16特混舰队参加中途岛海战，其后长期在太平洋战区执行护航与炮击任务。',
      'A Porter-class destroyer with Task Force 16 at Midway, she went on to escort and bombardment duties across the Pacific.'
    ),
    specs: porterSpecs
  },
  porter: {
    name: bi('波特号 Porter', 'USS Porter (DD-356)'),
    type: bi('驱逐舰 · 波特级', 'Destroyer · Porter-class'),
    meta: bi('第16特混舰队护航', 'Task Force 16 escort'),
    faction: 'us',
    sideTag: US,
    modelKey: 'porter',
    summary: bi(
      '波特级首舰，中途岛海战中为第16特混舰队护航；1942 年 10 月圣克鲁斯海战中被日军潜艇鱼雷击中后自沉。',
      'Lead ship of the Porter class, she screened Task Force 16 at Midway and was scuttled after a Japanese submarine torpedoed her at Santa Cruz in October 1942.'
    ),
    specs: porterSpecs
  },

  hammann: {
    name: bi('哈曼号 Hammann', 'USS Hammann (DD-412)'),
    type: bi('驱逐舰 · 西姆斯级', 'Destroyer · Sims-class'),
    meta: bi('第17特混舰队护航（场景以波特级驱逐舰模型呈现）', 'Task Force 17 escort (model: Porter-class)'),
    faction: 'us',
    sideTag: US,
    modelKey: 'porter',
    summary: bi(
      '西姆斯级驱逐舰，中途岛海战期间为弗莱彻的第17特混舰队护航；6月6日救助约克城号时被日军伊-168潜艇鱼雷击中沉没。',
      'A Sims-class destroyer screening Fletcher’s Task Force 17 at Midway; she was sunk by the Japanese submarine I-168 on June 6 while assisting the damaged Yorktown.'
    ),
    specs: [
      spec('舰长', 'Length', '106.2 m'),
      spec('满载排水量', 'Displacement', bi('约 2,250 t', '≈ 2,250 t')),
      spec('武备', 'Armament', bi('4×1 127 mm · 2×4 533 mm 鱼雷', '4×1 5-inch · 2×4 torpedo tubes')),
      spec('结局', 'Fate', bi('1942年6月6日沉没', 'Sunk June 6, 1942'))
    ]
  },
  hughes: {
    name: bi('休斯号 Hughes', 'USS Hughes (DD-410)'),
    type: bi('驱逐舰 · 西姆斯级', 'Destroyer · Sims-class'),
    meta: bi('第17特混舰队护航（场景以波特级驱逐舰模型呈现）', 'Task Force 17 escort (model: Porter-class)'),
    faction: 'us',
    sideTag: US,
    modelKey: 'porter',
    summary: bi(
      '西姆斯级驱逐舰，中途岛海战中随第17特混舰队护卫约克城号；此后继续参加太平洋战区的护航与登陆作战。',
      'A Sims-class destroyer screening Yorktown with Task Force 17 at Midway, she went on to escort and amphibious operations across the Pacific.'
    ),
    specs: [
      spec('舰长', 'Length', '106.2 m'),
      spec('满载排水量', 'Displacement', bi('约 2,250 t', '≈ 2,250 t')),
      spec('武备', 'Armament', bi('4×1 127 mm · 2×4 533 mm 鱼雷', '4×1 5-inch · 2×4 torpedo tubes')),
      spec('分队', 'Unit', bi('第17特混舰队', 'Task Force 17'))
    ]
  },

  // ---------------------------------------------------------------- 舰载机 / 岸基机
  pby: {
    name: bi('卡特琳娜 PBY-5', 'PBY-5 Catalina'),
    type: bi('远程侦察水上飞机', 'Long-range patrol flying boat'),
    meta: bi('联合飞机公司 · 中途岛岸基巡逻', 'Consolidated · Midway-based patrol'),
    faction: 'us',
    sideTag: US,
    modelKey: 'pby',
    summary: bi(
      '6月4日拂晓从东面展开搜索，5时34分报告“发现许多敌舰”，美军由此确认日军机动部队的位置。',
      'Sweeping east at dawn on June 4, a PBY sighted “many ships” at 05:34, giving the U.S. fleet the first confirmed location of the Japanese carriers.'
    ),
    specs: [
      spec('翼展', 'Wingspan', '31.7 m'),
      spec('巡航速度', 'Cruise speed', '188 km/h'),
      spec('航程', 'Range', '4,030 km'),
      spec('任务', 'Role', bi('远程搜索 / 侦察', 'Search / reconnaissance'))
    ]
  },
  zero: {
    name: bi('零式舰战 A6M2', 'Mitsubishi A6M2 Zero'),
    type: bi('舰载战斗机', 'Carrier fighter'),
    meta: bi('三菱 A6M2 · 舰队直卫 CAP', 'Mitsubishi A6M2 · fleet combat air patrol'),
    faction: 'ijn',
    sideTag: IJN,
    modelKey: 'zero',
    summary: bi(
      '零式在舰队上空担任直卫；机动与航程占优，却缺乏装甲与自封油箱。',
      'The Zero kept watch over the fleet: superb range and agility, but no armor and no self-sealing tanks.'
    ),
    specs: [
      spec('最大速度', 'Max speed', '533 km/h'),
      spec('航程', 'Range', '1,870 km'),
      spec('武装', 'Armament', '2×20mm + 2×7.7mm'),
      spec('盟军代号', 'Allied code', 'Zeke')
    ]
  },
  wildcat: {
    name: bi('F4F 野猫 Wildcat', 'Grumman F4F Wildcat'),
    type: bi('陆战队战斗机', 'Marine fighter'),
    meta: bi('格鲁曼 F4F-3 · VMF-221 陆战队战斗机中队', 'Grumman F4F-3 · VMF-221 Marine fighter squadron'),
    faction: 'us',
    sideTag: US,
    modelKey: 'wildcat',
    summary: bi(
      'VMF-221 的野猫紧急升空迎击，以惨重代价击落多架日机；面对零式与轰炸机群，多数飞行员经验不足。',
      'VMF-221’s Wildcats scrambled to intercept and downed several raiders at heavy cost; facing Zeros and bombers, many pilots were inexperienced.'
    ),
    specs: [
      spec('最大速度', 'Max speed', '512 km/h'),
      spec('翼展', 'Wingspan', '11.6 m'),
      spec('武装', 'Armament', bi('4×12.7mm 机枪', '4×12.7mm machine guns')),
      spec('分队', 'Unit', 'VMF-221')
    ]
  },
  buffalo: {
    name: bi('F2A-3 水牛 Buffalo', 'Brewster F2A-3 Buffalo'),
    type: bi('陆战队战斗机', 'Marine fighter'),
    meta: bi('布鲁斯特 F2A-3 · VMF-221 陆战队战斗机中队', 'Brewster F2A-3 · VMF-221 Marine fighter squadron'),
    faction: 'us',
    sideTag: US,
    modelKey: 'buffalo',
    summary: bi(
      'VMF-221 与 F4F-3 混装的布鲁斯特水牛；中途岛海战中性能落后于零式，但仍升空迎击第一攻击波。',
      'The Brewster Buffalo flew alongside VMF-221’s F4F-3s; outclassed by the Zero at Midway, it still rose to meet the first wave.'
    ),
    specs: [
      spec('最大速度', 'Max speed', '517 km/h'),
      spec('翼展', 'Wingspan', '10.7 m'),
      spec('武装', 'Armament', bi('2×12.7 mm + 2×7.62 mm', '2×.50 in + 2×.30 in')),
      spec('分队', 'Unit', 'VMF-221')
    ]
  },
  avenger: {
    name: bi('TBF-1 复仇者 Avenger', 'Grumman TBF-1 Avenger'),
    type: bi('舰载鱼雷轰炸机', 'Carrier torpedo bomber'),
    meta: bi('格鲁曼 TBF-1 · VT-8 中途岛分队', 'Grumman TBF-1 · VT-8 Midway detachment'),
    faction: 'us',
    sideTag: US,
    modelKey: 'avenger',
    summary: bi(
      '1942年6月4日，VT-8 的中途岛分队 6 架 TBF-1 从东岛起飞迎击机动部队；这是复仇者的首次实战，5 架被击落。',
      'On June 4, 1942, VT-8’s six TBF-1s flew from Eastern Island against the Kido Butai in the Avenger’s combat debut; five were shot down.'
    ),
    specs: [
      spec('最大速度', 'Max speed', '436 km/h'),
      spec('乘员', 'Crew', bi('3 人', '3')),
      spec('挂载', 'Payload', bi('1× Mk 13 鱼雷', '1× Mk 13 torpedo')),
      spec('首次实战', 'Combat debut', bi('1942-06-04 中途岛', 'Midway, June 4, 1942'))
    ]
  },
  b17e: {
    name: bi('B-17E 空中堡垒 Flying Fortress', 'Boeing B-17E Flying Fortress'),
    type: bi('岸基重型轰炸机', 'Land-based heavy bomber'),
    meta: bi('波音 B-17E · 美国陆军航空兵第5、第11轰炸机大队', 'Boeing B-17E · USAAF 5th & 11th Bomb Groups'),
    faction: 'us',
    sideTag: US,
    modelKey: 'b17e',
    summary: bi(
      '中途岛海战中，陆军航空兵的 B-17E 从东岛起飞，对日军机动部队实施中高空水平轰炸；因缺乏俯冲轰炸精度，未直接命中航母。',
      'USAAF B-17Es flew from Eastern Island and bombed the Japanese fleet from medium altitude; lacking dive-bombing accuracy, they scored no direct carrier hits.'
    ),
    specs: [
      spec('最大速度', 'Max speed', '508 km/h'),
      spec('乘员', 'Crew', bi('9–10 人', '9–10')),
      spec('载弹量', 'Bomb load', bi('约 2,300 kg', '≈ 2,300 kg')),
      spec('武器', 'Armament', bi('13×12.7 mm 机枪', '13×.50 in machine guns'))
    ]
  },
  b26: {
    name: bi('B-26 掠夺者 Marauder', 'Martin B-26 Marauder'),
    type: bi('岸基中型轰炸机', 'Land-based medium bomber'),
    meta: bi('马丁 B-26 · 美国陆军航空兵第18侦察中队', 'Martin B-26 · USAAF 18th Reconnaissance Squadron'),
    faction: 'us',
    sideTag: US,
    modelKey: 'b26',
    summary: bi(
      '中途岛海战中，4 架陆航 B-26 挂载鱼雷从东岛起飞，在默里中尉带领下低空强攻日军航母；全部安全返航。',
      'Four USAAF B-26s flew from Eastern Island with torpedoes on June 4; led by Lt. James Muri, they made low-level runs on the Japanese carriers and all returned.'
    ),
    specs: [
      spec('最大速度', 'Max speed', '455 km/h'),
      spec('乘员', 'Crew', bi('3–4 人', '3–4')),
      spec('挂载', 'Payload', bi('1× Mk 13 鱼雷', '1× Mk 13 torpedo')),
      spec('参战', 'At Midway', bi('4 架 · 全部返航', '4 aircraft · all returned'))
    ]
  },
  kate: {
    name: bi('九七舰攻 B5N2', 'Nakajima B5N2 “Kate”'),
    type: bi('舰载鱼雷 / 水平轰炸机', 'Carrier torpedo / level bomber'),
    meta: bi('中岛 B5N2 · 第一攻击波', 'Nakajima B5N2 · first wave'),
    faction: 'ijn',
    sideTag: IJN,
    modelKey: 'kate',
    summary: bi(
      '九七舰攻是机动部队的主力攻击机；空袭中途岛时挂载 800 公斤陆用炸弹，专为轰炸机场而设。',
      'The B5N2 was the Kido Butai’s principal strike aircraft: for Midway it carried 800 kg land bombs meant for airfields.'
    ),
    specs: [
      spec('最大速度', 'Max speed', '378 km/h'),
      spec('乘员', 'Crew', bi('3 人', '3')),
      spec('挂载', 'Payload', bi('800kg 陆用炸弹', '800 kg land bomb')),
      spec('盟军代号', 'Allied code', 'Kate')
    ]
  },
  tbd: {
    name: bi('TBD-1 毁灭者', 'Douglas TBD-1 Devastator'),
    type: bi('舰载鱼雷轰炸机', 'Carrier torpedo bomber'),
    meta: bi('道格拉斯 TBD-1 · 鱼雷机中队', 'Douglas TBD-1 · torpedo squadrons'),
    faction: 'us',
    sideTag: US,
    modelKey: 'tbd',
    summary: bi(
      '7时至10时20分，三支鱼雷机中队先后低空强攻。没有一枚鱼雷命中，仅6架返航，却把零式直卫引到了低空。',
      'From 07:00 to 10:20 three squadrons pressed home low-level attacks. No torpedo hit and only six aircraft returned, but the Zero CAP was pulled down to the waves.'
    ),
    specs: [
      spec('最大速度', 'Max speed', '331 km/h'),
      spec('乘员', 'Crew', bi('3 人', '3')),
      spec('挂载', 'Payload', bi('1× Mk 13 鱼雷', '1× Mk 13 torpedo')),
      spec('出击', 'Launched', bi('41 架 · 返航 6 架', '41 · 6 returned'))
    ]
  },
  sbd: {
    name: bi('SBD 无畏 Dauntless', 'Douglas SBD Dauntless'),
    type: bi('舰载侦察轰炸机', 'Carrier scout bomber'),
    meta: bi('道格拉斯 SBD · 企业号 / 约克城号', 'Douglas SBD · Enterprise / Yorktown'),
    faction: 'us',
    sideTag: US,
    modelKey: 'sbd',
    summary: bi(
      '10时22分至26分，企业号与约克城号的 SBD 从高空近乎垂直俯冲，五分钟内重创赤城、加贺、苍龙。',
      'Between 10:22 and 10:26, Enterprise and Yorktown SBDs plunged nearly vertically to wreck Akagi, Kaga and Soryu in five minutes.'
    ),
    specs: [
      spec('最大速度', 'Max speed', '410 km/h'),
      spec('挂载', 'Payload', bi('1×454 kg 炸弹', '1×454 kg bomb')),
      spec('俯冲角', 'Dive angle', bi('约 70°', '≈ 70°')),
      spec('战果', 'Result', bi('重创三艘航母', 'Three carriers crippled'))
    ]
  },
  val: {
    name: bi('九九舰爆 D3A1', 'Aichi D3A1 “Val”'),
    type: bi('舰载俯冲轰炸机', 'Carrier dive bomber'),
    meta: bi('爱知 D3A1 · 飞龙号舰爆队', 'Aichi D3A1 · Hiryu’s dive bombers'),
    faction: 'ijn',
    sideTag: IJN,
    modelKey: 'val',
    summary: bi(
      '第五幕中，飞龙号的九九舰爆于 12 时左右突防并重创约克城号，是南云机动部队当天为数不多的反击战果。',
      'In Act VI Hiryu’s Vals broke through around noon and crippled Yorktown — one of the Kido Butai’s few successful strikes that day.'
    ),
    specs: [
      spec('最大速度', 'Max speed', '387 km/h'),
      spec('乘员', 'Crew', bi('3 人', '3')),
      spec('挂载', 'Payload', bi('1×250 kg 炸弹', '1×250 kg bomb')),
      spec('盟军代号', 'Allied code', 'Val')
    ]
  },

  // ---------------------------------------------------------------- 地标
  midway: {
    name: bi('中途岛环礁 Midway Atoll', 'Midway Atoll'),
    type: bi('美军前进基地', 'U.S. advance base'),
    meta: bi('太平洋中部 · 夏威夷西北约 2,100 km', 'Central Pacific · ≈ 2,100 km NW of Hawaii'),
    faction: 'us',
    sideTag: BASE,
    summary: bi(
      '由沙岛与东岛组成的环礁，美军在此驻有陆战队第 6 防卫营与岸基航空队。6月4日清晨遭南云第一波 108 架舰载机空袭，油库与机库起火。',
      'An atoll of Sand and Eastern Islands garrisoned by the 6th Marine Defense Battalion and shore-based air units. On the morning of June 4 Nagumo’s first wave of 108 aircraft hit it, setting fuel tanks and hangars ablaze.'
    ),
    specs: [
      spec('位置', 'Location', bi('夏威夷西北约 2,100 km', '≈ 2,100 km NW of Hawaii')),
      spec('岸基飞机', 'Aircraft', bi('约 119 架', '≈ 119')),
      spec('驻军', 'Garrison', bi('陆战队第 6 防卫营等', '6th Marine Defense Bn. etc.')),
      spec('角色', 'Role', bi('美军前进基地 / 诱饵', 'U.S. advance base / bait'))
    ]
  }
}
