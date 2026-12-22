import type { SceneStep } from '@/director/schema'

export type MidwayActId = 'prologue' | 'prelude' | 'contact' | 'firstWave' | 'torpedo' | 'dive' | 'endgame'

/** 序幕 + 六幕时长（毫秒），合计 3 分 54 秒；场景动画与字幕共用同一份配置 */
export const MIDWAY_ACT_MS: Record<MidwayActId, number> = {
  prologue: 60000,
  prelude: 26000,
  contact: 26000,
  firstWave: 24000,
  torpedo: 28000,
  dive: 34000,
  endgame: 36000
}

export const MIDWAY_STEPS: SceneStep[] = [
  {
    id: 'prologue',
    durationMs: MIDWAY_ACT_MS.prologue,
    narration: {
      zh: '1942年5月，日本联合舰队司令长官山本五十六制定「MI 作战」：攻占中途岛，把美国太平洋舰队主力引出来歼灭；同时以「AL 作战」进攻阿留申群岛牵制美军。美军太平洋舰队情报组海波站（Station HYPO）破译 JN-25 密码，并用「AF 缺水」的假电报确认 AF 就是中途岛。山本亲率主力部队（第一战队大和、长门、陆奥，轻母凤翔，第三驱逐舰战队川内与警戒驱逐舰）在后跟进；南云忠一的机动部队则集中了全部四艘舰队航母——赤城、加贺、苍龙、飞龙——以及榛名、雾岛两艘战列舰，利根、筑摩两艘重巡，长良号轻巡与 11 艘驱逐舰；近藤的攻略部队与细萱的北方部队则在别的方向，不与机动部队同行。美军在中途岛驻有陆战队 VMF-221（F4F-3 野猫、F2A-3 水牛）、VMSB-241（SBD-2 无畏、SB2U-3 守护者）与海军 TBF-1 复仇者、PBY 卡特琳娜，陆军航空兵的 B-17E 空中堡垒与 B-26 掠夺者也从东岛起飞参战。海上，企业号、大黄蜂号组成斯普鲁恩斯的第16特混舰队，约克城号带伤加入弗莱彻的第17特混舰队，两支舰队各自保持护航队形、相距数百海里协同机动，而非挤作一团。',
      en: 'In May 1942 Admiral Isoroku Yamamoto devised Operation MI: seize Midway and draw out the U.S. carriers for destruction, while Operation AL struck the Aleutians as a diversion. At Station HYPO the JN-25 cipher was broken, and a fake “fresh-water plant failed” message from Midway drew the reply “AF is short of water,” confirming AF as Midway. Yamamoto himself led the Main Body — BatDiv 1’s Yamato, Nagato and Mutsu, the light carrier Hosho, and DesRon 3’s Sendai with her screening destroyers — following astern, while Nagumo’s Kido Butai concentrated all four fleet carriers, Akagi, Kaga, Soryu and Hiryu, with the battleships Haruna and Kirishima, the cruisers Tone and Chikuma, the light cruiser Nagara and 11 destroyers. Kondo’s invasion force and Hosogaya’s Northern Force operated on separate axes. Midway itself fielded VMF-221 (F4F-3 Wildcats, F2A-3 Buffaloes), VMSB-241 (SBD-2 Dauntlesses, SB2U-3 Vindicators), a USN TBF-1 Avenger detachment and PBYs, plus USAAF B-17E Flying Fortresses and B-26 Marauders from Eastern Island. At sea, Enterprise and Hornet formed Spruance’s Task Force 16 while the patched-up Yorktown joined Fletcher’s Task Force 17 — two separate task forces steaming hundreds of nautical miles apart, not one crowded mass.'
    },
    caption: { zh: '1942年5月 · 山雨欲来', en: 'May 1942 · Before the Storm' },
    segments: [
      { atMs: 0, caption: { zh: '1942年5月 · 日本制定作战计划', en: 'May 1942 · Japan plans its operation' } },
      { atMs: 3000, caption: { zh: '山本五十六：攻占中途岛，诱歼美国舰队', en: 'Yamamoto: take Midway, lure out and destroy the U.S. fleet' } },
      { atMs: 6000, caption: { zh: '山本主力舰队 · 大和、长门、陆奥、凤翔等', en: 'Yamamoto’s Main Body · Yamato, Nagato, Mutsu, Hosho and more' } },
      { atMs: 9000, caption: { zh: '旗舰大和 · 联合舰队司令部', en: 'Flagship Yamato · Combined Fleet Headquarters' } },
      { atMs: 12000, caption: { zh: '南云机动部队 · 包括四艘舰队航母', en: 'Nagumo’s Kido Butai · all four fleet carriers' } },
      { atMs: 15000, caption: { zh: '赤城、加贺、苍龙、飞龙与驱逐舰队', en: 'Akagi, Kaga, Soryu, Hiryu and the destroyer screen' } },
      { atMs: 18000, caption: { zh: '美军三艘航母 vs 南云四艘航母', en: 'Three U.S. carriers vs Nagumo’s four' } },
      { atMs: 21000, caption: { zh: '美军破译日军电报密码，确认日军目标是中途岛', en: 'U.S. codebreakers confirm Japan’s target is Midway' } },
      { atMs: 24000, caption: { zh: '中途岛 · 东岛机场与岸基航空兵', en: 'Midway · Eastern Island airfield and shore-based air power' } },
      { atMs: 27000, caption: { zh: 'F4F-3 野猫、F2A-3 水牛紧急升空', en: 'F4F-3 Wildcats and F2A-3 Buffaloes scramble' } },
      { atMs: 30000, caption: { zh: 'SBD-2、SB2U-3；TBF-1、PBY', en: 'SBD-2, SB2U-3; TBF-1, PBY' } },
      { atMs: 33000, caption: { zh: '陆航 B-17E 空中堡垒与 B-26 掠夺者从东岛起飞', en: 'USAAF B-17E Flying Fortresses and B-26 Marauders rise from Eastern Island' } },
      { atMs: 36000, caption: { zh: '美军第16特混舰队 · 企业号、大黄蜂号', en: 'U.S. Task Force 16 · Enterprise and Hornet' } },
      { atMs: 39000, caption: { zh: '第16特混舰队护航群', en: 'Task Force 16 screen' } },
      { atMs: 42000, caption: { zh: '两支特混舰队各自成队 · 相距数百海里', en: 'Two separate task forces · hundreds of nautical miles apart' } },
      { atMs: 45000, caption: { zh: '美军第17特混舰队 · 约克城号', en: 'U.S. Task Force 17 · Yorktown' } },
      { atMs: 48000, caption: { zh: '双方指挥官 · 弗莱彻、斯普鲁恩斯 vs 南云、山口', en: 'Commanders · Fletcher & Spruance vs Nagumo & Yamaguchi' } },
      { atMs: 53000, caption: { zh: '弗莱彻统一指挥两支特混舰队 · 斯普鲁恩斯率第16特混舰队', en: 'Fletcher commanded both task forces; Spruance led TF 16' } },

      { atMs: 57000, caption: { zh: '四艘航母 vs 三艘航母 · 大战一触即发', en: 'Four carriers vs three · the clash is about to begin' } }
    ],
    actions: []
  },
  {
    id: 'prelude',
    durationMs: MIDWAY_ACT_MS.prelude,
    narration: {
      zh: '第16特混舰队（企业号、大黄蜂号）于5月28日离港，带伤的约克城号在珊瑚海海战后仅用72小时抢修便加入第17特混舰队。6月2日，三艘美军航母在中途岛东北约325海里处会合，进入伏击阵位；而南云忠一的机动部队对此一无所知，仍在暮色与海雾中向中途岛逼近。',
      en: 'Task Force 16 — Enterprise and Hornet — sailed on May 28, and the damaged Yorktown, patched up in just 72 hours after the Coral Sea, joined Task Force 17. On June 2 the three U.S. carriers rendezvoused about 325 nautical miles northeast of Midway and took up their ambush positions, while Nagumo’s carriers steamed on through dusk and sea mist, unaware.'
    },
    caption: { zh: '1942年5月末 · 中途岛东北海域', en: 'Late May 1942 · Northeast of Midway' },
    segments: [
      { atMs: 0, caption: { zh: '5月28日 · 第16特混舰队自珍珠港起航', en: 'May 28 · Task Force 16 sails from Pearl Harbor' } },
      { atMs: 4200, caption: { zh: '6月2日 · 美军三艘航母会合设伏', en: 'June 2 · Three U.S. carriers rendezvous to set the trap' } },
      { atMs: 8800, caption: { zh: '约克城号带伤赶赴战场', en: 'The damaged Yorktown rushes to the front' } },
      { atMs: 13200, caption: { zh: '第16、第17特混舰队进入中途岛东北海域', en: 'Task Forces 16 and 17 take station northeast of Midway' } },
      { atMs: 18000, caption: { zh: '暮色中 · 南云机动部队仍在逼近', en: 'At dusk · Nagumo’s carriers close in, still unaware' } }
    ],
    actions: []
  },
  {
    id: 'contact',
    durationMs: MIDWAY_ACT_MS.contact,
    narration: {
      zh: '6月4日拂晓，美军 PBY 卡特琳娜水上飞机从东面展开扇形搜索。5时34分，飞行员报告“发现许多敌舰”。此时南云忠一正为是否换装陆用炸弹而犹豫，零式舰战仍在舰队上空担任直卫。',
      en: 'At dawn on June 4, U.S. PBY Catalinas fanned out east of Midway. At 05:34 a pilot radioed “many ships sighted.” Aboard Akagi, Nagumo was torn over whether to rearm his aircraft for a second strike on Midway, while Zero fighters kept watch overhead.'
    },
    caption: { zh: '1942年6月4日 04:30 · 拂晓搜索', en: 'June 4, 1942, 04:30 · Dawn search' },
    segments: [
      { atMs: 0, caption: { zh: '1942年6月4日 04:30 · 拂晓搜索', en: 'June 4, 1942, 04:30 · Dawn search' } },
      { atMs: 4200, caption: { zh: 'PBY 卡特琳娜贴着海面搜索', en: 'PBY Catalinas sweep low over the sea' } },
      { atMs: 9200, caption: { zh: '05:34 “发现许多敌舰！”', en: '05:34 · “Many ships sighted!”' } },
      { atMs: 14600, caption: { zh: '南云忠一陷入换装炸弹的两难', en: 'Nagumo faces the rearming dilemma' } },
      { atMs: 19800, caption: { zh: '零式舰战仍在舰队上空盘旋直卫', en: 'Zero fighters still circle overhead on CAP' } }
    ],
    actions: []
  },
  {
    id: 'firstWave',
    durationMs: MIDWAY_ACT_MS.firstWave,
    narration: {
      zh: '6时30分，南云派出108架飞机——九七舰攻、九九舰爆与零战——空袭中途岛。岛上 VMF-221 中队的野猫式战斗机紧急升空迎击，机场、油库与机库在轰炸中起火。',
      en: 'At 06:30 Nagumo launched 108 aircraft — B5N2 Kates, D3A1 Vals and Zero fighters — against Midway. VMF-221’s Wildcats scrambled to meet them while the airfield, fuel tanks and hangars erupted in flames.'
    },
    caption: { zh: '06:30 · 第一波空袭中途岛', en: '06:30 · First wave strikes Midway' },
    segments: [
      { atMs: 0, caption: { zh: '06:30 · 108 架日机扑向中途岛', en: '06:30 · 108 Japanese aircraft head for Midway' } },
      { atMs: 4200, caption: { zh: '九七舰攻与九九舰爆依次升空', en: 'Kates and Vals lift off from the carriers' } },
      { atMs: 9600, caption: { zh: 'VMF-221 野猫紧急升空迎击', en: 'VMF-221 Wildcats scramble to intercept' } },
      { atMs: 14400, caption: { zh: '东岛机场与油库中弹起火', en: 'Eastern Island airfield and fuel tanks burn' } },
      { atMs: 19000, caption: { zh: '第一波空袭未能摧毁中途岛的航空力量', en: 'The first wave fails to knock out Midway’s air power' } }
    ],
    actions: []
  },
  {
    id: 'torpedo',
    durationMs: MIDWAY_ACT_MS.torpedo,
    narration: {
      zh: '7时至10时20分，三支美军鱼雷机中队共41架 TBD 先后低空切入日军舰队。零式战机与密集的防空炮火几乎将他们全部击落：没有一枚鱼雷命中，仅6架返航——但他们把零式直卫引向了贴近海面的低空。',
      en: 'From 07:00 to 10:20, 41 TBD Devastators from three squadrons made low-level runs on the Japanese fleet. Zeros and massed anti-aircraft fire shot nearly all of them down: not one torpedo hit, and only six aircraft returned — yet they dragged the Zero CAP down to wave-top height.'
    },
    caption: { zh: '07:00 · 鱼雷机中队进入攻击航路', en: '07:00 · Torpedo squadrons begin their runs' },
    segments: [
      { atMs: 0, caption: { zh: '07:00 · 第8鱼雷机中队率先进入', en: '07:00 · Torpedo Squadron 8 attacks first' } },
      { atMs: 4200, caption: { zh: 'TBD 贴着海面发起鱼雷攻击', en: 'TBDs press in low to launch torpedoes' } },
      { atMs: 9600, caption: { zh: '零式俯冲而下 · 防空炮火交织', en: 'Zeros dive in · anti-aircraft fire fills the sky' } },
      { atMs: 15000, caption: { zh: '41 架出击 · 仅 6 架返航', en: '41 launched · only 6 returned' } },
      { atMs: 21200, caption: { zh: '未中一雷 · 却为俯冲轰炸机撕开了天空', en: 'No hits — but the sky opens for the dive bombers' } }
    ],
    actions: []
  },
  {
    id: 'dive',
    durationMs: MIDWAY_ACT_MS.dive,
    narration: {
      zh: '10时20分，企业号与约克城号的 SBD 无畏式俯冲轰炸机抵达战场。10时22分至26分，它们从数千米高度近乎垂直地俯冲投弹：赤城、加贺、苍龙三艘航母相继中弹起火，短短五分钟决定了中途岛的胜负。',
      en: 'At 10:20, SBD Dauntless dive bombers from Enterprise and Yorktown arrived over the Japanese fleet. Between 10:22 and 10:26 they plunged almost vertically from high altitude: Akagi, Kaga and Soryu were hit and set ablaze in five minutes that decided the Battle of Midway.'
    },
    caption: { zh: '10:20 · SBD 抵达日军舰队上空', en: '10:20 · SBDs arrive over the Japanese fleet' },
    segments: [
      { atMs: 0, caption: { zh: '10:20 · SBD 抵达日军舰队上空', en: '10:20 · SBDs reach the Japanese fleet' } },
      { atMs: 4200, caption: { zh: '近乎垂直的俯冲 · 约 70°', en: 'A near-vertical dive · about 70 degrees' } },
      { atMs: 11200, caption: { zh: '10:22 赤城号中弹起火', en: '10:22 · Akagi is hit and bursts into flames' } },
      { atMs: 16000, caption: { zh: '加贺号连中数弹 · 苍龙号甲板被贯穿', en: 'Kaga takes several hits · Soryu’s deck is pierced' } },
      { atMs: 23200, caption: { zh: '五分钟 · 三艘日本航母失去战斗力', en: 'Five minutes · three Japanese carriers knocked out' } },
      { atMs: 29000, caption: { zh: 'SBD 拉起脱离 · 舰队上空浓烟滚滚', en: 'SBDs pull out · smoke boils over the fleet' } }
    ],
    actions: []
  },
  {
    id: 'endgame',
    durationMs: MIDWAY_ACT_MS.endgame,
    narration: {
      zh: '飞龙号是唯一幸存的日本航母。它派出九九舰爆炸伤约克城号；随后企业号的 SBD 找到飞龙号，将其重创。6月5日，赤城、飞龙被日军自沉；6月7日，约克城号在拖航途中被伊-168号潜艇击沉。中途岛海战以美军胜利告终。',
      en: 'Hiryu, the only Japanese carrier left, launched her Vals against Yorktown and damaged her. Then Enterprise’s SBDs found Hiryu and wrecked her. On June 5 Japan scuttled Akagi and Hiryu; on June 7 the submarine I-168 sank Yorktown while she was under tow. Midway ended in an American victory.'
    },
    caption: { zh: '飞龙号舰爆升空反击', en: 'Hiryu launches her counterstrike' },
    segments: [
      { atMs: 0, caption: { zh: '飞龙号舰爆升空反击', en: 'Hiryu launches her counterstrike' } },
      { atMs: 4600, caption: { zh: '九九舰爆重创约克城号', en: 'Vals cripple Yorktown' } },
      { atMs: 11200, caption: { zh: '企业号 SBD 俯冲击中飞龙号', en: 'Enterprise SBDs dive and hit Hiryu' } },
      { atMs: 17800, caption: { zh: '6月5日 · 赤城、飞龙被日军自沉', en: 'June 5 · Japan scuttles Akagi and Hiryu' } },
      { atMs: 24200, caption: { zh: '6月7日 · 伊-168 击沉约克城号', en: 'June 7 · I-168 sinks Yorktown' } },
      { atMs: 29800, caption: { zh: '中途岛海战 · 太平洋战争的转折点', en: 'Midway · the turning point of the Pacific War' } }
    ],
    actions: []
  }
]
