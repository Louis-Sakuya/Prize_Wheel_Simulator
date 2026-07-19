import type { NamePreset, Preset } from '../types/prize'

export const BUILTIN_PRESETS: Preset[] = [
  {
    presetId: 'preset-annual',
    presetName: '年会经典',
    items: [
      { name: '一等奖：手机', probability: 1 },
      { name: '二等奖：耳机', probability: 2 },
      { name: '三等奖：购物卡', probability: 5 },
      { name: '纪念奖：抱枕', probability: 8 },
      { name: '谢谢参与', probability: 14 },
    ],
  },
  {
    presetId: 'preset-team',
    presetName: '团建大冒险',
    items: [
      { name: '免洗碗一天', probability: 3 },
      { name: '指定某人表演', probability: 4 },
      { name: '额外零食份额', probability: 5 },
      { name: '真心话', probability: 4 },
      { name: '再转一次', probability: 4 },
    ],
  },
  {
    presetId: 'preset-punish',
    presetName: '趣味惩罚',
    items: [
      { name: '学猫叫', probability: 4 },
      { name: '深蹲 10 次', probability: 5 },
      { name: '讲冷笑话', probability: 4 },
      { name: '倒立 5 秒', probability: 2 },
      { name: '幸运免罚', probability: 5 },
    ],
  },
]

export const NAME_PRESETS: NamePreset[] = [
  {
    presetId: 'names-team-a',
    presetName: '小组名单 A',
    items: [
      { name: '小明' },
      { name: '小红' },
      { name: '小刚' },
      { name: '小丽' },
      { name: '小华' },
      { name: '小强' },
    ],
  },
  {
    presetId: 'names-dept',
    presetName: '部门抽奖',
    items: [
      { name: '张伟' },
      { name: '王芳' },
      { name: '李娜' },
      { name: '刘洋' },
      { name: '陈静' },
      { name: '杨帆' },
      { name: '赵磊' },
      { name: '黄婷' },
    ],
  },
  {
    presetId: 'names-fun',
    presetName: '趣味代号',
    items: [
      { name: '闪电侠' },
      { name: '猫猫' },
      { name: '咖啡侠' },
      { name: '夜猫子' },
      { name: '干饭王' },
      { name: '摸鱼达人' },
    ],
  },
]

export const DEFAULT_PRIZES = BUILTIN_PRESETS[0]!.items
export const DEFAULT_NAMES = NAME_PRESETS[0]!.items
