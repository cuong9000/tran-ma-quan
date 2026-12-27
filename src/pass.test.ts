import {describe,expect,test} from 'vitest'
import {Game} from './game'
import {campAfter,passTargets,passTotals} from './pass'
import {migrate,restore,snapshot} from './save'
import {creature} from './campaigns'
import {branches} from './training'

function start(capacity=300){
 const g=new Game()
 g.startPass('mountain',3108)
 g.next(capacity)
 return g
}
function shoot(g:Game,n:number){
 const until=g.kills+n
 for(let i=0;i<n+60&&g.kills<until&&g.state==='combat';i++){
  const e=g.enemies.find(e=>e.id==='vanguard'&&!e.guardFor)
  if(!e)g.update(1.2)
  else g.hit(e,0,false)
 }
 g.update(0)
}
function finish(g:Game){shoot(g,g.waveTarget-g.waveKills)}
function camp(){
 const g=start()
 g.update(8)
 for(let i=0;i<3;i++)finish(g)
 expect(g.state).toBe('intermission')
 return g
}
describe('Sơn Môn · 10 đợt liên tiếp',()=>{
 test('only the first wave gathers for eight seconds, across quality presets',()=>{
  for(const capacity of [300,400,500]){
   const g=start(capacity)
   const first=g.enemies[0],id=first.uid,z=first.z
   expect(g.enemies.length).toBeGreaterThan(capacity-114)
   expect(g.enemies.every(e=>creature(e)==='crawler'&&e.z< -100)).toBe(true)
   g.update(7.99)
   expect(first.z).toBe(z)
   expect(g.invasion?.gate).toBeUndefined()
   g.update(.02)
   expect(first.uid).toBe(id)
   expect(first.z).toBeGreaterThan(z)
   expect(g.musterLeft).toBe(0)
   const survivor=g.enemies[100],position=survivor.z,army=g.invasion
   finish(g)
   expect(g.wave).toBe(2)
   expect(g.invasion).toBe(army)
   expect(g.enemies).toContain(survivor)
   expect(survivor.z).toBe(position)
   expect(g.musterLeft).toBe(0)
  }
 })
 test('introduces each unit on schedule, keeps its mini-boss optional and wins on 790 kills',()=>{
  const g=start()
  g.update(8)
  expect(g.quota).toBe(790)
  expect(g.bossAt).toBe(640)
  expect(g.openCards()).toBe(false)
  const has=(id:string)=>g.enemies.some(e=>e.id===id)
  for(const [index,target] of passTargets.entries()){
   const wave=index+1
   expect(g.wave).toBe(wave)
   expect(g.waveTarget).toBe(target)
   expect(g.kills).toBe(passTotals[index])
   expect(g.pendingCards).toBe(index)
   expect(has('cavalry')).toBe(wave>=2)
   if(wave===2)expect(g.enemies.filter(e=>e.id==='cavalry').every(e=>creature(e)==='wolf')).toBe(true)
   expect(!!g.invasion?.command).toBe(wave>=3)
   expect(has('catapult')).toBe(wave>=4)
   expect(g.enemies.filter(e=>e.guardFor)).toHaveLength(wave<4?0:wave<8?2:4)
   if(wave===5){
    const mini=g.enemies.find(e=>e.miniBoss)!
    expect(mini.hp).toBeGreaterThan(780)
    for(let i=0;i<30&&mini.hp;i++)g.hit(mini,2,true)
    g.update(1.2)
    expect(g.bossSlain||has('bull_demon')).toBe(false)
   }
   expect(has('blood_hawk')).toBe(wave>=6)
   if(wave===6){
    const hawk=g.enemies.find(e=>e.id==='blood_hawk')!
    expect(hawk.y).toBeGreaterThan(20)
    g.update(hawk.arrival!.seconds+.05)
    expect(hawk.y).toBeCloseTo(20,0)
    expect(hawk.arrival).toBeUndefined()
   }
   if(wave<7)expect(g.invasion?.gate).toBeUndefined()
   if(wave===7){
    expect(g.invasion?.gate).toBeDefined()
    g.update(2.5)
    expect(g.enemies.some(e=>e.tactic==='climber')).toBe(true)
   }
   if(wave>=8)expect(g.enemies.filter(e=>e.id==='bull_demon')).toHaveLength(2)
   expect(has('mountain_king')).toBe(wave===10)
   if(wave===10)expect(g.enemies.find(e=>e.def.isBoss)?.hp).toBe(3400)
   finish(g)
   expect(g.kills).toBe(passTotals[wave])
   expect(g.enemies.filter(e=>!e.launch).length).toBeLessThanOrEqual(300)
   if(campAfter(wave)){
    expect(g.state).toBe('intermission')
    expect(g.pendingCards).toBe(wave)
    g.next()
   }else if(wave<10)expect(g.state).toBe('combat')
  }
  expect(g.state).toBe('victory')
  expect(g.bossSlain).toBe(false)
  expect(g.enemies).toHaveLength(0)
 })
 test('a single blast crossing a camp banks all kills and preserves the battlefield',()=>{
  const g=start()
  g.update(8)
  shoot(g,119)
  const e=g.enemies.find(e=>e.id==='vanguard')!
  g.hit(e,1,false)
  expect(g.state).toBe('intermission')
  expect(g.kills).toBeGreaterThan(120)
  const kills=g.kills,formation=g.enemies.map(e=>e.uid),scars=g.scars.length
  const record=snapshot(g,100)
  expect(migrate(record)?.wave).toBe(3)
  g.next()
  expect(g.waveKills).toBe(kills-120)
  expect(g.enemies.slice(0,formation.length).map(e=>e.uid)).toEqual(formation)
  expect(g.scars.length).toBe(scars)
 })
 test('banked cards can be used outside camp without moving enemies, recharging or buying services',()=>{
  const g=start()
  g.update(8)
  finish(g);finish(g)
  g.skill(0)
  const z=g.enemies[0].z,mana=g.mana,cd=g.cooldowns[0]
  expect(g.openCards()).toBe(true)
  g.update(100)
  expect([g.enemies[0].z,g.mana,g.cooldowns[0]]).toEqual([z,mana,cd])
  g.hp-=100
  for(const key of branches)expect(g.train(key)).toBe(false)
  expect(g.repair()||g.upgrade()||g.evolve(0)).toBe(false)
  expect(g.pendingCards).toBe(2)
  expect(g.offers).toEqual([0,1,2])
  expect(g.pickCard(1)).toBe(true)
  expect(g.offers).toEqual([3,4,5])
  expect(g.pickCard(5)).toBe(true)
  expect(g.pickCard(4)).toBe(false)
  g.next()
  expect(g.wave).toBe(3)
  expect(g.pendingCards).toBe(0)
  expect(g.openCards()).toBe(false)
  expect(g.frost?.age).toBe(0)
  finish(g)
  expect(g.pendingCards).toBe(1)
 })
 test('all nine offers can be deferred until the last camp and claimed exactly once',()=>{
  const g=camp()
  for(let j=0;j<2;j++){
   g.next()
   for(let i=0;i<3;i++)finish(g)
  }
  expect(g.wave).toBe(9)
  for(let n=9;n>0;n--){
   expect(g.pendingCards).toBe(n)
   expect(new Set(g.offers).size).toBe(3)
   expect(g.pickCard(g.offers[0])).toBe(true)
   expect(migrate(snapshot(g,0))).toBeDefined()
  }
  expect(g.pickCard(g.offers[0])).toBe(false)
  expect(g.pendingCards).toBe(0)
  g.next()
  const boss=g.enemies.find(e=>e.def.isBoss)!
  for(let i=0;i<100&&boss.hp;i++)g.hit(boss,2,true)
  expect(g.state).toBe('victory')
  expect(g.bossSlain).toBe(true)
  expect(g.kills).toBeLessThan(g.quota)
  expect(g.remaining).toBe(0)
 })
 test('camp saves retain training, purchases, unspent choices and cooldowns, rejecting invalid checkpoints',()=>{
  const g=camp()
  g.hp-=170
  expect(g.repair()).toBe(true)
  expect(g.train('walls')).toBe(true)
  expect(g.evolve(0)).toBe(true)
  expect(g.pickCard(2)).toBe(true)
  const record=snapshot(g,360)
  const copy=new Game()
  copy.start('mountain')
  expect(restore(copy,migrate(record)!)).toBe(360)
  expect(snapshot(copy,360)).toEqual(record)
  expect(copy.pendingCards).toBe(2)
  expect(copy.unified&&copy.assault).toBe(true)
  copy.next()
  expect(copy.musterLeft).toBe(0)
  expect(copy.wave).toBe(4)
  expect(copy.enemies.some(e=>e.id==='catapult')).toBe(true)
  for(const edit of [{wave:4},{campaign:'grove'},{intermission:false},{kills:119},{kills:180},{kills:undefined},{picked:2}]){
   expect(migrate({...record,...edit})).toBeUndefined()
  }
  copy.start('mountain')
  expect(copy.unified||copy.assault||copy.invasion).toBeFalsy()
 })
 test('a cannon defence survives with one miss in four, subject to ammo, range and cooldowns',()=>{
  const g=start()
  g.switchWeapon(1)
  const camps:number[]=[]
  let shots=0
  for(let tick=1;tick<=3000;tick++){
   if(g.state==='intermission'){
    camps.push(g.wave)
    while(g.pendingCards){
     const id=g.offers.find(i=>i===1||i===4||i===0)??g.offers[0]
     expect(g.pickCard(id)).toBe(true)
    }
    if(g.maxHp-g.hp>100)g.repair()
    g.evolve(1)
    g.train('walls')
    g.upgrade()
    while(g.hp+80<g.maxHp&&g.repair()){ /* spend spare gold on the wall */ }
    g.next()
   }
   if(g.state!=='combat')break
   g.update(.1)
   if(tick<=120)continue
   const target=g.enemies.filter(e=>!e.hidden&&Math.hypot(e.x,e.z)<g.stats(1).range).sort((a,b)=>b.z-a.z)[0]
   if(!target)continue
   if(g.ultimate>=100)g.skill(3)
   else if(g.mana>=65)g.skill(2)
   if(g.fire(true)&&++shots%4)g.hit(target,1,target.weak)
  }
  expect(camps).toEqual([3,6,9])
  expect(g.state).toBe('victory')
  expect(g.hp).toBeGreaterThan(0)
  expect(g.kills).toBe(790)
 })
 test('an undefended gate falls and leaves the last camp replayable',()=>{
  const g=camp(),record=snapshot(g,360)
  g.next()
  g.update(300)
  expect(g.state).toBe('defeat')
  g.start('mountain')
  restore(g,record)
  g.next()
  expect([g.wave,g.kills,g.hp,g.state]).toEqual([4,120,1000,'combat'])
 })
})
