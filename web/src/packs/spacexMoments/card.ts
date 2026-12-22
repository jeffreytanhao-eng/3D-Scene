import type { CardSpec } from '../types'
import recoveryPhoto from '@/assets/moments/recovery-lz1.jpg'
import heavyPhoto from '@/assets/moments/falcon-heavy-liftoff.jpg'
import starmanPhoto from '@/assets/moments/starman-roadster.jpg'
import starlinkPhoto from '@/assets/moments/starlink-stack.jpg'
import starmindPhoto from '@/assets/moments/starmind-hero.webp'
import marsPhoto from '@/assets/moments/mars-base-concept.jpg'

const MODEL_HINT = { zh: '拖动模型可旋转查看 · 滚轮缩放', en: 'Drag to rotate · scroll to zoom' }

/** SpaceX Moments 六幕卡片：只放与场景直接相关的事实与描述，不展示技术、来源或署名信息 */
export const MOMENTS_CARD: CardSpec = {
  side: 'right',
  acts: {
    recovery: {
      eyebrow: { zh: '第一幕 · 一级回收', en: 'ACT I · BOOSTER RECOVERY' },
      title: { zh: '猎鹰 9 号 · LZ-1 着陆', en: 'Falcon 9 · Landing Zone 1' },
      meta: {
        zh: '2015 年 12 月 21 日 · 卡纳维拉尔角 1 号着陆区',
        en: 'December 21, 2015 · Landing Zone 1, Cape Canaveral'
      },
      model: { key: 'falcon9', hint: MODEL_HINT, motion: 'scan' },
      params: [
        { label: { zh: '发射任务', en: 'Mission' }, value: 'ORBCOMM-2' },
        { label: { zh: '着陆地点', en: 'Landing site' }, value: { zh: '1 号着陆区', en: 'LZ-1' } },
        { label: { zh: '回收方式', en: 'Recovery' }, value: { zh: '垂直着陆', en: 'Vertical landing' } },
        { label: { zh: '历史意义', en: 'Milestone' }, value: { zh: '首次轨道级回收', en: 'First orbital-class recovery' } }
      ],
      quote: {
        zh: '一级助推器在分离后掉头返回，穿过大气层，最终在 1 号着陆区稳稳落地，轨道级火箭第一次实现回收。',
        en: 'After separation the first stage turned back, flew through the atmosphere and landed upright at Landing Zone 1 — the first recovery of an orbital-class booster.'
      },
      photo: {
        src: recoveryPhoto,
        caption: {
          zh: '着陆后的猎鹰 9 号一级助推器停在 1 号着陆区',
          en: 'The recovered Falcon 9 first stage standing at Landing Zone 1'
        }
      }
    },
    falconHeavy: {
      eyebrow: { zh: '第二幕 · 重型猎鹰首飞', en: 'ACT II · FALCON HEAVY' },
      title: { zh: '重型猎鹰 · 三芯级起飞', en: 'Falcon Heavy · Three Cores' },
      meta: {
        zh: '2018 年 2 月 6 日 · 肯尼迪航天中心 39A 发射台',
        en: 'February 6, 2018 · Launch Complex 39A, Kennedy Space Center'
      },
      model: { key: 'falconHeavy', hint: MODEL_HINT, motion: 'scan' },
      params: [
        { label: { zh: '芯级', en: 'Cores' }, value: { zh: '3 枚并联', en: '3 side by side' } },
        { label: { zh: '近地轨道运力', en: 'LEO capacity' }, value: '63.8 t' },
        { label: { zh: '侧助推器', en: 'Side boosters' }, value: '2' },
        { label: { zh: '回收方式', en: 'Recovery' }, value: { zh: '双助推器同时着陆', en: 'Twin simultaneous landing' } }
      ],
      quote: {
        zh: '三枚芯级共 27 台发动机同时点火；两枚侧助推器在分离后折返，几乎同时降落在相邻的两处着陆区。',
        en: 'All 27 engines across three cores ignited together; the two side boosters turned back and landed almost simultaneously on adjacent pads.'
      },
      photo: {
        src: heavyPhoto,
        caption: {
          zh: '重型猎鹰三枚芯级从 39A 发射台升空',
          en: 'Falcon Heavy lifts off from Launch Complex 39A with all three cores burning'
        }
      }
    },
    starman: {
      eyebrow: { zh: '第三幕 · Starman', en: 'ACT III · STARMAN' },
      title: { zh: '红色 Roadster 与 Starman', en: 'The Red Roadster and Starman' },
      meta: {
        zh: '2018 年 2 月 6 日 · 重型猎鹰首飞载荷',
        en: 'February 6, 2018 · Payload on the maiden Falcon Heavy flight'
      },
      model: { key: 'starman', hint: MODEL_HINT },
      params: [
        { label: { zh: '座驾', en: 'Vehicle' }, value: { zh: '2008 款 Tesla Roadster', en: '2008 Tesla Roadster' } },
        { label: { zh: '驾驶员', en: 'Driver' }, value: 'Starman' },
        { label: { zh: '轨道', en: 'Orbit' }, value: { zh: '绕太阳运行', en: 'Heliocentric' } },
        { label: { zh: '去向', en: 'Trajectory' }, value: { zh: '越过火星轨道', en: 'Beyond Mars’s orbit' } }
      ],
      quote: {
        zh: 'Starman 坐在红色 Roadster 的驾驶位上，系好安全带，身后是渐渐远去的地球。它没有登陆火星，而是沿着绕太阳的轨道越过火星轨道继续飞行。',
        en: 'Starman sits belted into the red Roadster with Earth receding behind him. It did not land on Mars — it travels around the Sun on an orbit that crosses the orbit of Mars.'
      },
      photo: {
        src: starmanPhoto,
        caption: {
          zh: 'Starman 坐在红色 Roadster 驾驶位，身后是地球',
          en: 'Starman at the wheel of the red Roadster with Earth behind him'
        }
      }
    },
    starlink: {
      eyebrow: { zh: '第四幕 · 星链', en: 'ACT IV · STARLINK' },
      title: { zh: '首批 60 颗星链卫星', en: 'The First 60 Starlink Satellites' },
      meta: {
        zh: '2019 年 5 月 · 猎鹰 9 号一箭 60 星',
        en: 'May 2019 · 60 satellites on a single Falcon 9'
      },
      model: { key: 'starlink', hint: MODEL_HINT },
      params: [
        { label: { zh: '首批数量', en: 'First batch' }, value: { zh: '60 颗', en: '60' } },
        { label: { zh: '在轨规模', en: 'Constellation' }, value: { zh: '60 → 11000+ 颗', en: '60 → 11,000+' } },
        { label: { zh: '轨道高度', en: 'Orbit altitude' }, value: '≈ 550 km' },
        { label: { zh: '目标', en: 'Goal' }, value: { zh: '全球卫星互联网', en: 'Global broadband' } }
      ],
      quote: {
        zh: '60 颗平板卫星整齐堆叠在整流罩内，入轨后依次释放，在地球周围铺成通信阵列；随着后续发射，星座规模持续扩大，如今在轨卫星已超过 11000 颗。',
        en: 'Sixty flat satellites rode stacked inside the fairing, deployed one after another and spread out around Earth into a communications constellation; as more launches followed, the fleet grew to more than 11,000 satellites in orbit today.'
      },
      photo: {
        src: starlinkPhoto,
        caption: {
          zh: '整流罩内整齐堆叠的 60 颗星链卫星',
          en: 'The 60 Starlink satellites stacked inside the fairing'
        }
      }
    },
    starmind: {
      eyebrow: { zh: 'FUTURE · Starmind', en: 'FUTURE · Starmind' },
      title: { zh: 'Starmind 太空数据中心', en: 'Starmind Space Data Center' },
      meta: {
        zh: '概念设想 · 目前尚未部署',
        en: 'Proposed concept · none deployed yet'
      },
      model: { key: 'starmind', hint: MODEL_HINT, scale: 1.2, motion: 'zoom' },
      params: [
        { label: { zh: '编队规模', en: 'Formation' }, value: { zh: '100万颗', en: '1,000,000' } },
        { label: { zh: '展开高度', en: 'Deployed height' }, value: '20 m' },
        { label: { zh: '翼展', en: 'Wingspan' }, value: '70 m' },
        { label: { zh: '计算载荷', en: 'Compute load' }, value: '150 kW' }
      ],
      quote: {
        zh: 'Starmind 是 SpaceX 计划中的太空 AI 数据中心卫星：中央计算舱展开大面积散热器与太阳翼，随着计划进行，卫星数量不断增加，上百万颗卫星将组成密密麻麻的超大规模阵列。',
        en: 'Starmind is SpaceX’s proposed space-based AI data center satellite: a central compute module unfolds large radiators and solar wings. As the plan advances, the number of satellites keeps growing — millions of satellites will form a dense, ultra-large-scale array.'
      },
      photo: {
        src: starmindPhoto,
        caption: {
          zh: '概念设想：中央计算舱、可展开散热器与两侧太阳翼',
          en: 'Concept: central compute module, deployable radiator and twin solar wings'
        }
      }
    },
    marsBase: {
      eyebrow: { zh: 'FUTURE · MARS BASE', en: 'FUTURE · MARS BASE' },
      title: { zh: '火星基地', en: 'Mars Base' },
      meta: {
        zh: '概念设想 · 尚未建成',
        en: 'A future concept · not built'
      },
      params: [
        { label: { zh: '位置', en: 'Location' }, value: { zh: '火星表面', en: 'Martian surface' } },
        { label: { zh: '组成', en: 'Elements' }, value: { zh: '居住舱、通信塔与太阳能阵列', en: 'Habitats, comms tower and solar arrays' } },
        { label: { zh: '能源', en: 'Power' }, value: { zh: '太阳能阵列', en: 'Solar arrays' } },
        { label: { zh: '状态', en: 'Status' }, value: { zh: '未来概念', en: 'Future concept' } }
      ],
      quote: {
        zh: '未来的火星基地包括居住舱、通信塔与太阳能阵列在红色地表展开，远处的地球与火星出现在同一片星空里。人类未来的第二家园。',
        en: 'The future Mars base will spread habitats, a communications tower and solar arrays across the red surface, while distant Earth and Mars appear together in the same starry sky. Humanity’s second home in the future.'
      },
      photo: {
        src: marsPhoto,
        caption: {
          zh: '火星基地概念设想：穹顶、居住舱与火星荒原',
          en: 'Concept vision of a Mars base: domes, habitats and the red terrain'
        }
      }
    }
  }
}
