import type { SceneStep } from '@/director/schema'

export type MidwayActId = 'prologue' | 'prelude' | 'firstWave' | 'torpedo' | 'dive' | 'endgame'

/** 序幕 + 五幕时长（毫秒），合计 6 分 40.5 秒；序幕五段 54/46/32/36/30 秒（21 条字幕，按情节不等长）；场景动画与字幕共用同一份配置 */
export const MIDWAY_ACT_MS: Record<MidwayActId, number> = {
  prologue: 198000,
  prelude: 40000,
  firstWave: 40000,
  torpedo: 35000,
  dive: 42500,
  endgame: 45000
}

export const MIDWAY_STEPS: SceneStep[] = [
  {
    id: 'prologue',
    durationMs: MIDWAY_ACT_MS.prologue,
    narration: {
      zh: '1942年5月，日本联合舰队司令长官山本五十六制定「MI 作战」：攻占中途岛，把美国太平洋舰队主力引出来歼灭；同时以「AL 作战」进攻阿留申群岛牵制美军。山本亲率主力部队（第一战队大和、长门、陆奥，轻母凤翔，第三驱逐舰战队川内与警戒驱逐舰）在后跟进；南云忠一的机动部队则集中了全部四艘舰队航母——赤城、加贺、苍龙、飞龙——以及榛名、雾岛两艘战列舰，利根、筑摩两艘重巡，长良号轻巡与 11 艘驱逐舰。美军太平洋舰队情报组海波站（Station HYPO）破译 JN-25 密码，并用「AF 缺水」的假电报确认 AF 就是中途岛。中途岛东岛机场集结了陆战队 VMF-221（F4F-3 野猫、F2A-3 水牛）、VMSB-241（SBD-2 无畏、SB2U-3 守护者）、海军 TBF-1 复仇者与 PBY 卡特琳娜，以及陆航 B-17E 空中堡垒与 B-26 掠夺者。海上，企业号、大黄蜂号组成斯普鲁恩斯的第16特混舰队，约克城号带伤加入弗莱彻的第17特混舰队，两支舰队各自保持护航队形、相距数百海里协同机动。',
      en: 'In May 1942 Admiral Isoroku Yamamoto devised Operation MI: seize Midway and draw out the U.S. carriers for destruction, while Operation AL struck the Aleutians as a diversion. Yamamoto himself led the Main Body — BatDiv 1’s Yamato, Nagato and Mutsu, the light carrier Hosho, and DesRon 3’s Sendai with her screening destroyers — following astern, while Nagumo’s Kido Butai concentrated all four fleet carriers, Akagi, Kaga, Soryu and Hiryu, with the battleships Haruna and Kirishima, the cruisers Tone and Chikuma, the light cruiser Nagara and 11 destroyers. At Station HYPO the JN-25 cipher was broken, and a fake “fresh-water plant failed” message from Midway drew the reply “AF is short of water,” confirming AF as Midway. Midway’s Eastern Island airfield massed VMF-221 (F4F-3 Wildcats, F2A-3 Buffaloes), VMSB-241 (SBD-2 Dauntlesses, SB2U-3 Vindicators), a USN TBF-1 Avenger detachment and PBYs, plus USAAF B-17E Flying Fortresses and B-26 Marauders. At sea, Enterprise and Hornet formed Spruance’s Task Force 16 while the patched-up Yorktown joined Fletcher’s Task Force 17 — two separate task forces steaming hundreds of nautical miles apart, not one crowded mass.'
    },
    caption: { zh: '1942年5月 · 山雨欲来', en: 'May 1942 · Before the Storm' },
    chapters: [0, 54000, 100000, 132000, 168000],
    segments: [
      // 段一 0–54s：山本主力出动 → 大和舰首掠过特写（主炮/副炮/舰桥）
      { atMs: 0, caption: { zh: '1942年5月 · 日本联合舰队制定「MI 作战」', en: 'May 1942 · Japan’s Combined Fleet plans Operation MI' } },
      { atMs: 12000, caption: { zh: '山本五十六：攻占中途岛，诱歼美国太平洋舰队', en: 'Yamamoto: seize Midway, lure out and destroy the U.S. Pacific Fleet' } },
      { atMs: 24000, caption: { zh: '山本主力舰队出动 · 大和、长门、陆奥、凤翔', en: 'Yamamoto’s Main Body sails · Yamato, Nagato, Mutsu, Hosho' } },
      { atMs: 34000, caption: { zh: '旗舰大和 · 460mm 主炮、副炮与舰桥', en: 'Flagship Yamato · 460 mm main guns, secondary batteries and bridge' } },
      { atMs: 44000, caption: { zh: '联合舰队司令部坐镇大和', en: 'Combined Fleet headquarters aboard Yamato' } },
      // 段二 54–100s：南云机动部队 → 赤城特写 → 拉高展示四航母与护航圈（密电与四对三对比仅以字幕交代，不与美军同框）
      { atMs: 54000, caption: { zh: '南云机动部队出动 · 赤城、加贺、苍龙、飞龙', en: 'Nagumo’s Kido Butai sails · Akagi, Kaga, Soryu, Hiryu' } },
      { atMs: 66000, caption: { zh: '赤城号 · 南云忠一的旗舰', en: 'Akagi · flagship of Chūichi Nagumo' } },
      { atMs: 78000, caption: { zh: '美军海波站破译 JN-25 · 「AF 缺水」确认目标', en: 'Station HYPO breaks JN-25 · “AF is short of water” confirms the target' } },
      { atMs: 88000, caption: { zh: '南云四艘航母 · 美军三艘航母在数百海里外', en: 'Nagumo’s four carriers · three U.S. carriers hundreds of miles away' } },
      // 段三 100–132s：中途岛东岛机场（无卡片）
      { atMs: 100000, caption: { zh: '中途岛 · 东岛机场与岸基航空兵', en: 'Midway · Eastern Island airfield and shore-based air power' } },
      { atMs: 108000, caption: { zh: 'F4F-3 野猫、F2A-3 水牛在机场待命', en: 'F4F-3 Wildcats and F2A-3 Buffaloes wait at the airfield' } },
      { atMs: 116000, caption: { zh: 'SBD 无畏、TBF 复仇者与 PBY 卡特琳娜', en: 'SBD Dauntlesses, TBF Avengers and PBY Catalinas' } },
      { atMs: 124000, caption: { zh: '陆航 B-17E 空中堡垒与 B-26 掠夺者停驻东岛', en: 'USAAF B-17E Flying Fortresses and B-26 Marauders parked on Eastern Island' } },
      // 段四 132–168s：美军两支特混舰队设伏（无卡片）
      { atMs: 132000, caption: { zh: '5月28日 · 第16特混舰队自珍珠港起航', en: 'May 28 · Task Force 16 sails from Pearl Harbor' } },
      { atMs: 141000, caption: { zh: '企业号、大黄蜂号与护航群', en: 'Enterprise, Hornet and their screen' } },
      { atMs: 150000, caption: { zh: '6月2日 · 三艘美军航母会合设伏 · 相距数百海里', en: 'June 2 · three U.S. carriers rendezvous to set the trap · hundreds of miles apart' } },
      { atMs: 159000, caption: { zh: '第17特混舰队 · 约克城号', en: 'Task Force 17 · Yorktown' } },
      // 段五 168–198s：双方指挥官与收束（先美军舰队，184s 硬切到南云四航母；双方相隔数百海里，不同框）
      { atMs: 168000, caption: { zh: '双方指挥官 · 弗莱彻、斯普鲁恩斯 vs 南云、山口', en: 'Commanders · Fletcher & Spruance vs Nagumo & Yamaguchi' } },
      { atMs: 176000, caption: { zh: '弗莱彻统一指挥两支特混舰队 · 斯普鲁恩斯率第16特混舰队', en: 'Fletcher commanded both task forces; Spruance led TF 16' } },
      { atMs: 184000, caption: { zh: '南云四艘航母 · 美军三艘航母在数百海里外', en: 'Nagumo’s four carriers · three U.S. carriers hundreds of miles away' } },
      { atMs: 191000, caption: { zh: '四艘航母 vs 三艘航母 · 大战一触即发', en: 'Four carriers vs three · the clash is about to begin' } }
    ],
    actions: []
  },
  {
    id: 'prelude',
    durationMs: MIDWAY_ACT_MS.prelude,
    narration: {
      zh: '第16特混舰队（企业号、大黄蜂号）于5月28日离港，带伤的约克城号在珊瑚海海战后仅用72小时抢修便加入第17特混舰队；6月2日，三艘美军航母在中途岛东北约325海里处会合设伏。暮色与海雾中，南云忠一的机动部队向中途岛逼近，对美军航母就在附近一无所知。6月4日拂晓，美军 PBY 卡特琳娜从东面展开搜索，5时34分报告“发现许多敌舰”。日军侦察机因搜索扇区缺口及利根4号机起飞延误，未能先发现美军航母，南云仍按原计划准备空袭中途岛。',
      en: 'Task Force 16 — Enterprise and Hornet — sailed on May 28, and the damaged Yorktown, patched up in just 72 hours after Coral Sea, joined Task Force 17. On June 2 the three U.S. carriers rendezvoused about 325 nautical miles northeast of Midway and took up ambush positions, while Nagumo’s carrier force closed on Midway through dusk and sea mist, unaware that U.S. carriers were nearby. At dawn on June 4, U.S. PBY Catalinas fanned out east of Midway; at 05:34 a pilot radioed “many ships sighted.” Japanese scouts, hampered by gaps in their search sectors and the delayed launch of Tone’s No. 4 floatplane, failed to find the U.S. carriers first, and Nagumo still planned to strike Midway.'
    },
    caption: { zh: '1942年5月末至6月4日拂晓 · 战前设伏与拂晓发现', en: 'Late May–Dawn, June 4, 1942 · The Ambush and First Contact' },
    segments: [
      { atMs: 0, caption: { zh: '5月28日 · 第16特混舰队自珍珠港起航', en: 'May 28 · Task Force 16 sails from Pearl Harbor' } },
      { atMs: 5000, caption: { zh: '6月2日 · 约克城号带伤赶来 · 三艘美军航母会合设伏', en: 'June 2 · Yorktown joins · three U.S. carriers rendezvous to set the trap' } },
      { atMs: 10000, caption: { zh: '暮色中 · 南云机动部队向中途岛逼近', en: 'At dusk · Nagumo’s carriers close on Midway' } },
      { atMs: 15000, caption: { zh: '6月4日 04:30 · PBY 拂晓搜索', en: 'June 4, 04:30 · PBYs begin their dawn search' } },
      { atMs: 20000, caption: { zh: '05:34 “发现许多敌舰！”', en: '05:34 · “Many ships sighted!”' } },
      { atMs: 25000, caption: { zh: '日军侦察机搜索未果 · 未能发现美军航母', en: 'Japanese scouts fail to find the U.S. carriers' } },
      { atMs: 30000, caption: { zh: '南云仍不知美军航母就在附近', en: 'Nagumo still unaware that U.S. carriers are nearby' } },
      { atMs: 34375, caption: { zh: '第一波 108 架日机直扑中途岛', en: '108 Japanese aircraft head for Midway' } }
    ],
    actions: []
  },
  {
    id: 'firstWave',
    durationMs: MIDWAY_ACT_MS.firstWave,
    narration: {
      zh: '6时30分，南云第一攻击波的108架飞机空袭中途岛，VMF-221 野猫升空迎击，东岛机场与油库中弹起火。7时，友永丈市报告“需要第二次攻击”，南云下令预备机换装陆用炸弹；7时28分，迟来的利根4号侦察机报告称发现美军舰艇，南云随之陷入换装与迎击的两难。与此同时，中途岛的陆航 B-17E 与 B-26 起飞反击南云舰队，虽未直接命中航母，却让日军无法从容应对。',
      en: 'At 06:30 Nagumo’s first wave of 108 aircraft struck Midway; VMF-221’s Wildcats scrambled to intercept while Eastern Island’s airfield and fuel tanks burned. At 07:00 Tomonaga radioed that a second strike was needed, and Nagumo ordered his reserve aircraft rearmed with land bombs. At 07:28 the delayed report from Tone’s No. 4 scout finally reported U.S. ships, leaving Nagumo torn between rearming and meeting the American fleet. Meanwhile USAAF B-17Es and B-26s rose from Midway to strike back; they scored no direct carrier hits but kept the Japanese fleet from rearming in peace.'
    },
    caption: { zh: '06:30 · 空袭中途岛与换装两难', en: '06:30 · Strike on Midway and the Rearming Dilemma' },
    segments: [
      { atMs: 0, caption: { zh: '06:30 · 108 架日机空袭中途岛', en: '06:30 · 108 Japanese aircraft strike Midway' } },
      { atMs: 5000, caption: { zh: '九七舰攻与九九舰爆轰炸东岛机场', en: 'Kates and Vals bomb Eastern Island airfield' } },
      { atMs: 10000, caption: { zh: 'VMF-221 野猫迎击 · 东岛油库中弹起火', en: 'VMF-221 Wildcats intercept · fuel tanks burn on Eastern Island' } },
      { atMs: 15000, caption: { zh: '07:00 友永丈市报告：需要再次攻击', en: '07:00 · Tomonaga reports a second strike is needed' } },
      { atMs: 20000, caption: { zh: '南云下令预备机换装陆用炸弹', en: 'Nagumo orders reserve aircraft rearmed with land bombs' } },
      { atMs: 25000, caption: { zh: '07:28 利根 4 号侦察机报告发现美舰 · 南云陷入两难', en: '07:28 · Tone’s No. 4 scout reports U.S. ships · Nagumo’s dilemma' } },
      { atMs: 30000, caption: { zh: '陆航 B-17E 与 B-26 从东岛起飞反击日舰', en: 'USAAF B-17Es and B-26s rise from Eastern Island to strike the Japanese fleet' } },
      { atMs: 35000, caption: { zh: '岸基反击虽未命中 · 却让日军无法从容换装', en: 'No direct hits, but the counterstrike keeps the Japanese fleet off balance' } }
    ],
    actions: []
  },
  {
    id: 'torpedo',
    durationMs: MIDWAY_ACT_MS.torpedo,
    narration: {
      zh: '上午9时20分至10时20分，三支美军鱼雷机中队共41架 TBD 先后低空切入日军舰队。零式战机与密集的防空炮火几乎将他们全部击落：没有一枚鱼雷命中，仅6架返航——但他们把零式直卫引向了贴近海面的低空。',
      en: 'From 09:20 to 10:20, 41 TBD Devastators from three squadrons made low-level runs on the Japanese fleet. Zeros and massed anti-aircraft fire shot nearly all of them down: not one torpedo hit, and only six aircraft returned — yet they dragged the Zero CAP down to wave-top height.'
    },
    caption: { zh: '09:20 · 鱼雷机中队进入攻击航路', en: '09:20 · Torpedo squadrons begin their runs' },
    segments: [
      { atMs: 0, caption: { zh: '09:20 · 第8鱼雷机中队率先进入', en: '09:20 · Torpedo Squadron 8 attacks first' } },
      { atMs: 5250, caption: { zh: 'TBD 贴着海面发起鱼雷攻击', en: 'TBDs press in low to launch torpedoes' } },
      { atMs: 12000, caption: { zh: '零式俯冲而下 · 防空炮火交织', en: 'Zeros dive in · anti-aircraft fire fills the sky' } },
      { atMs: 18750, caption: { zh: '41 架出击 · 仅 6 架返航', en: '41 launched · only 6 returned' } },
      { atMs: 26500, caption: { zh: '未中一雷 · 却为俯冲轰炸机撕开了天空', en: 'No hits — but the sky opens for the dive bombers' } }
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
      { atMs: 5250, caption: { zh: '近乎垂直的俯冲 · 约 70°', en: 'A near-vertical dive · about 70 degrees' } },
      { atMs: 14000, caption: { zh: '10:22 赤城号中弹起火', en: '10:22 · Akagi is hit and bursts into flames' } },
      { atMs: 20000, caption: { zh: '加贺号连中数弹 · 苍龙号甲板被贯穿', en: 'Kaga takes several hits · Soryu’s deck is pierced' } },
      { atMs: 29000, caption: { zh: '五分钟 · 三艘日本航母失去战斗力', en: 'Five minutes · three Japanese carriers knocked out' } },
      { atMs: 36250, caption: { zh: 'SBD 拉起脱离 · 舰队上空浓烟滚滚', en: 'SBDs pull out · smoke boils over the fleet' } }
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
      { atMs: 5750, caption: { zh: '九九舰爆重创约克城号', en: 'Vals cripple Yorktown' } },
      { atMs: 14000, caption: { zh: '企业号 SBD 俯冲击中飞龙号', en: 'Enterprise SBDs dive and hit Hiryu' } },
      { atMs: 22250, caption: { zh: '6月5日 · 赤城、飞龙被日军自沉', en: 'June 5 · Japan scuttles Akagi and Hiryu' } },
      { atMs: 30250, caption: { zh: '6月7日 · 伊-168 击沉约克城号', en: 'June 7 · I-168 sinks Yorktown' } },
      { atMs: 37250, caption: { zh: '中途岛海战 · 太平洋战争的转折点', en: 'Midway · the turning point of the Pacific War' } }
    ],
    actions: []
  }
]
