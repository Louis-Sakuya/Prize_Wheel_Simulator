# Prize Wheel Simulator

可自定义奖品与概率的 Web 抽奖轮盘（Vite + React + TypeScript + Tailwind）。

## 开发

```bash
npm install
npm run dev
```

## 功能

- 人名轮盘 + 奖品轮盘：先抽人，再配对奖品，合并写入中奖记录
- 奖品库存：数量即权重，抽中减 1，为 0 时移除
- 平分 / 按数量概率、内置预设、可调旋转时长（末段强减速）
- localStorage 持久化
