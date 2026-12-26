import {expect,test} from 'vitest'
import {Game} from './game'
import {branches,initialTraining,training} from './training'
import {migrate,restore,snapshot} from './save'

function camp(){
 const g=new Game()
 g.start()
 g.state='intermission'
 g.wave=9
 g.gold=3000
 return g
}

test('training is paid only between waves and every branch caps at three',()=>{
 const g=camp()
 g.pause()
 expect(g.train('walls')).toBe(false)
 g.resume()
 for(const key of branches){
  for(const price of training[key].cost){
   g.gold=price-1
   expect(g.train(key)).toBe(false)
   expect(g.gold).toBe(price-1)
   g.gold++
   expect(g.train(key)).toBe(true)
   expect(g.gold).toBe(0)
  }
  g.gold=1000
  expect(g.train(key)).toBe(false)
  expect(g.gold).toBe(1000)
  expect(g.training[key]).toBe(3)
 }
 expect([g.maxHp,g.repairAmount,g.maxMana]).toEqual([1450,375,160])
 g.start()
 expect(g.training).toEqual(initialTraining())
 expect([g.hp,g.maxHp,g.mana,g.maxMana]).toEqual([1000,1000,100,100])
 g.next()
 g.gold=1000
 expect(g.train('power')).toBe(false)
})

test('walls preserve missing health, repairs cap and a full wall costs nothing',()=>{
 const g=camp()
 g.hp=670
 g.train('walls')
 expect([g.hp,g.maxHp,g.healthPercent]).toEqual([820,1150,72])
 g.train('repair')
 const gold=g.gold
 expect(g.repair()).toBe(true)
 expect(g.hp).toBe(1045)
 expect(g.repair()).toBe(true)
 expect(g.hp).toBe(1150)
 expect(g.repair()).toBe(false)
 expect(g.gold).toBe(gold-200)
})

test('larger reserves work with regeneration, Linh Tuyền and paid spells',()=>{
 const g=camp()
 g.mana=90
 g.ranks[5]=3
 g.train('mana')
 expect(g.mana).toBe(110)
 g.update(1)
 expect(g.mana).toBe(115)
 g.update(10)
 expect(g.mana).toBe(120)
 g.next()
 expect(g.skill(3)).toBe(true)
 expect(g.skill(0)).toBe(true)
 expect(g.mana).toBe(5)
})

test('haste rescales running timers and all four spells, including free swords',()=>{
 const g=camp()
 g.cooldowns=[9,12,16,22.5]
 g.train('haste')
 expect(g.cooldowns).toEqual([8.1,10.8,14.4,20.25])
 g.train('haste')
 g.train('haste')
 g.cooldowns.forEach((left,i)=>expect(left).toBeCloseTo(g.cooldown(i)/2))
 g.update(16)
 g.next()
 for(const i of [0,1,2,3]){
  g.mana=100
  if(i===3){g.mana=0;g.ultimate=100}
  expect(g.skill(i)).toBe(true)
  expect(g.cooldowns[i]).toBe([12.6,16.8,22.4,31.5][i])
  expect(g.skill(i)).toBe(false)
 }
 expect(g.enemies[0].frozen).toBe(4)
 expect(g.ultimate).toBe(0)
})

test.each([[1,132],[2,121+25*3],[3,207]])('power scales spell %i including each burn tick', (index,damage)=>{
 const g=camp()
 const weapon=g.stats(0)
 g.train('power')
 expect(g.stats(0)).toEqual(weapon)
 g.next()
 const boss=g.enemies[0],hp=boss.hp
 expect(g.skill(index)).toBe(true)
 g.update(2.4)
 expect(hp-boss.hp).toBe(damage)
})

test('checkpoints keep ranks and expanded limits without accepting invalid ranks or overflow',()=>{
 const g=camp()
 for(const key of branches)g.train(key)
 const data=snapshot(g,110)
 g.train('mana')
 expect(data.training?.mana).toBe(1)
 const save=migrate(data)!
 g.start()
 expect(restore(g,save)).toBe(110)
 expect([g.hp,g.mana,g.repairAmount,g.cooldown(3)]).toEqual([1150,120,225,40.5])
 g.train('walls')
 expect(migrate(data)).toEqual(save)
 for(const invalid of [null,[],{},undefined,...[-1,1.2,4,NaN].map(power=>({...data.training,power}))])
  expect(migrate({...data,training:invalid})).toBeUndefined()
 for(const invalid of [{hp:1151},{mana:121}])expect(migrate({...data,...invalid})).toBeUndefined()
})

test('legacy v1 and v2 saves start with base stats and no purchased ranks',()=>{
 const g=camp()
 for(const v of [1,2]){
  const data={...snapshot(g,0),version:v,hp:800,mana:95,training:undefined}
  g.start()
  restore(g,migrate(data)!)
  expect(g.training).toEqual(initialTraining())
  expect([g.maxHp,g.maxMana]).toEqual([1000,100])
  expect(migrate({...data,hp:1001})).toBeUndefined()
  expect(migrate({...data,mana:101})).toBeUndefined()
 }
})
