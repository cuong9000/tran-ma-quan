import { weapons } from '../tran-ma-quan-spec/specs/weapons.json'
import balance from './balance.json'

// The order also identifies each card in the illustration atlas and campaign saves.
export const splitPercent = 35
export const chainPercent = 50
export const chainRange = 16
export const burnTicks = 4
export const burnInterval = .5
export const burnDamage = 6
const speedPercent = 10
export const maxRank = 3

export const cards: {name:string,description:(rank:number)=>string}[] = [
  {name:'Vạn Tiễn', description:n => `Bắn thêm ${n} mục tiêu với ${splitPercent}% sát thương.`},
  {name:'Lôi Điện', description:n => `Sét lan qua ${n} mục tiêu, mỗi lần gây ${chainPercent}%.`},
  {name:'Hỏa Tiễn', description:n => `Gây ${burnDamage * burnTicks * n} sát thương lửa trong ${burnTicks * burnInterval} giây.`},
  {name:'Thần Tốc', description:n => `Giảm ${speedPercent * n}% thời gian nạp đạn.`},
  {name:'Liên Kích', description:n => `Tăng ${speedPercent * n}% tốc độ bắn.`},
  {name:'Linh Tuyền', description:n => `Hồi thêm ${n} linh lực mỗi giây.`},
]

// Keep the previous choices on screen after claiming a final rank.
const rotation = [[0,1,2,3,4,5], [3,4,5,0,1,2], [1,5,0,4,2,3], [2,4,3,1,5,0]]
export function offerIds(wave:number, ranks:number[], picked=-1) {
  return rotation[(wave-1) % rotation.length].filter(i => i===picked || ranks[i]<maxRank).slice(0,3)
}

const costs = [
  {gold:90, gems:0},
  {gold:150, gems:0},
  {gold:240, gems:1},
  {gold:360, gems:2},
]
export const maxTier = costs.length + 1
export function tierCost(targetTier:number) {
  return costs[targetTier-2] ?? {gold:0, gems:0}
}

export function weaponStats(i:number, tier:number, level:number, ranks:number[]) {
  const w = weapons[i]
  const steps = tier - 1
  return {
    ...w,
    damage: w.damage * (1 + balance.damagePerLevel * (level-1) + .15 * steps),
    fireRatePerSecond: w.fireRatePerSecond * (1 + .05 * steps + ranks[4] * speedPercent / 100),
    reloadSeconds: w.reloadSeconds * (1 - .05 * steps - ranks[3] * speedPercent / 100)
  }
}
