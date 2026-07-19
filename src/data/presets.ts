import type { NamePreset, Preset } from '../types/prize'

export const BUILTIN_PRESETS: Preset[] = [
  {
    presetId: 'preset-1',
    presetName: '测试用1（减库存）',
    mode: 'equal',
    consumeStock: true, // 抽中后数量 -1，到 0 移除
    items: [
      { name: '一等奖：西红柿', probability: 1 },
      { name: '二等奖：黄瓜', probability: 1 },
      { name: '三等奖：薯片', probability: 1 },
      { name: '纪念奖：西瓜', probability: 1 },
      { name: '谢谢参与', probability: 1 },
    ],
  },
  {
    presetId: 'preset-2',
    presetName: '喝酒项目（不减库存）',
    mode: 'equal',
    consumeStock: false, // 抽中不减，奖项可重复中
    items: [
      { name: '一等奖', probability: 1 },
      { name: '二等奖', probability: 1 },
      { name: '三等奖', probability: 1 },
      { name: '四等奖', probability: 1 },
      { name: '五等奖', probability: 1 },
    ],
  },
  {
    presetId: 'preset-3',
    presetName: '寿宴正式奖品（减库存）',
    consumeStock: true,
    items: [
      { name: '一等奖', probability: 1 },
      { name: '二等奖', probability: 3 },
      { name: '三等奖', probability: 5 },
      { name: '四等奖', probability: 7 },
      { name: '五等奖', probability: 9 },
      { name: '参与奖', probability: 40 },
    ],
  },
]

export const NAME_PRESETS: NamePreset[] = [
  {
    presetId: 'names-1',
    presetName: '测试用名单1',
    items: [
      { name: '吕震' },
      { name: '宋臻' },
      { name: '吕嘉致' },
    ],
  },
  {
    presetId: 'names-2',
    presetName: '测试用名单2',
    items: [
      { name: '吕斌' },
      { name: '戚环' },
      { name: '郑凯悦' },
      { name: '周航' },
      { name: '刘嘉川' },
      { name: '张昊泽' },
      { name: '袁媛' },
      { name: '吕贤平' },
      { name: '刘杰章' },
      { name: '吕安福' },
      { name: '李炳花' },
      { name: '吕安卿' },
      { name: '于秀香' },
      { name: '吕贤君' },
      { name: '郑波' },
      { name: '吕震' },
      { name: '宋臻' },
      { name: '吕嘉致' },
      { name: '张浩' },
      { name: '沙萌' },
      { name: '张景淅' },
      { name: '孙培玲' },
      { name: '张新乐' },
      { name: '吕晓宁' },
      { name: '王海龙' },
      { name: '吕安喜' },
      { name: '高振娟' },
      { name: '张军' },
      { name: '吕晓青' },
      { name: '吕嘉润' },
      { name: '郑非' },
      { name: '吕宁宁' },
    ],
  },
  {
    presetId: 'names-3',
    presetName: '正式用名单',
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
]

export const DEFAULT_PRIZES = BUILTIN_PRESETS[0]!.items
export const DEFAULT_NAMES = NAME_PRESETS[0]!.items
