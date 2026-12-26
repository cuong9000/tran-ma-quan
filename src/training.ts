import {fortress} from '../tran-ma-quan-spec/specs/battlefield-hai-long-quan.json'
import balance from './balance.json'

export const training = balance.training
export type Branch = keyof typeof training
export type Training = Record<Branch, number>
export const branches = Object.keys(training) as Branch[]
export function initialTraining(): Training {
  return {walls:0, repair:0, mana:0, power:0, haste:0}
}

export function trainingValue(key: Branch, rank: number) {
  const bonus = training[key].step * rank
  switch (key) {
    case 'walls': return fortress.maxHp + bonus
    case 'repair': return fortress.repairAmount + bonus
    case 'mana': return balance.baseMana + bonus
    case 'power': return 100 + bonus
    case 'haste': return 100 - bonus
  }
}
