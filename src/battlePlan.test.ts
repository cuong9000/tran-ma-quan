import {expect,test,vi} from 'vitest'
import {Game} from './game'
import {BattlePlan,campaignSeconds} from './battlePlan'
import {campaigns} from './pass'
import type {Campaign} from './campaigns'
import {snapshot,migrate,restore} from './save'
import {keepBest,readBest} from './honours'
import {soulIncome} from './command'

function fight(zone:Campaign='coast',wave=1){
 const g=new Game()
 g.startCampaign(zone,34)
 g.wave=wave
 g.next(300)
 return g
}
const zones=Object.keys(campaigns) as Campaign[]

test.each(zones)('%s has 40 assaults and 30 resupply intervals in a 640-second defence',zone=>{
 const g=new Game()
 g.startCampaign(zone,34)
 const b=g.battle!
 let seconds=0,rests=0,rounds=0
 for(g.wave=1;g.wave<=10;g.wave++){
  b.begin(g)
  let progress=0
  rounds+=b.rounds
  while(!b.done&&b.elapsed<140){
   const before=b.rest
   b.update(g,1/30)
   if(b.rest&&!before)rests++
   if(b.progress<progress-1e-6)throw Error('Progress went backwards')
   progress=b.progress
  }
  expect(b.done).toBe(true)
  expect(Math.abs(b.duration-b.elapsed)).toBeLessThan(.15)
  seconds+=b.elapsed
 }
 expect({rounds,rests,campaignSeconds}).toEqual({rounds:40,rests:30,campaignSeconds:640})
 expect(Math.abs(seconds-campaignSeconds)).toBeLessThan(1)
})

test('an area kill can call the next column early but cannot skip it or collect multiple rewards',()=>{
 const g=fight(),b=g.battle!
 g.kills=1000
 g.update(.1)
 expect([g.wave,b.round,g.pendingCards,g.gold]).toEqual([1,1,0,0])
 g.update(12.9)
 expect(b.rest).toBeGreaterThan(0)
 expect(b.rest).toBeLessThanOrEqual(3)
 g.update(3)
 expect(b.round).toBe(2)
 g.update(14.2)
 expect([g.wave,g.pendingCards,b.round,g.waveKills]).toEqual([2,1,1,0])
})

test('resupply restores mana once, pause and quick card picks preserve the current round and clocks',()=>{
 const g=fight('grove',2),b=g.battle!
 g.update(11)
 g.mana=0
 g.update(.5)
 expect(g.mana).toBeCloseTo(9)
 expect(b.rest).toBeGreaterThan(2)
 const state=()=>[b.round,b.rest,b.elapsed,g.run.seconds,g.mana]
 const before=state()
 g.pause();g.update(4);g.resume()
 expect(state()).toEqual(before)
 expect(g.openCards()).toBe(true)
 g.update(90);g.next()
 expect(state()).toEqual(before)
 g.update(3)
 expect(b.round).toBe(2)
 expect(g.mana).toBeCloseTo(15)
})

test.each([3,6,9])('camp %i round-trips the timed campaign and command purchases',wave=>{
 const g=fight('coast',wave)
 g.kills=500
 g.update(9)
 expect(g.command.summon(g,'tiger')).toBe(true)
 // Keep the camp reachable without simulating aiming in this persistence test.
 for(let i=0;i<100&&g.state==='combat';i++){g.hp=g.maxHp;g.update(1)}
 expect(g.state).toBe('intermission')
 const data=snapshot(g,g.gold)
 const record=migrate(JSON.parse(JSON.stringify(data)))
 expect(record).toBeDefined()
 expect(migrate({...data,battle:false})).toBeUndefined()
 expect(migrate({...data,battle:undefined})).toBeUndefined()
 expect(migrate({...data,kills:-1})).toBeUndefined()
 const copy=new Game()
 copy.start('coast')
 restore(copy,record!)
 expect(copy.battle).toBeInstanceOf(BattlePlan)
 expect(copy.command.souls(copy)).toBe(g.command.souls(g))
 expect(copy.run.seconds).toBeCloseTo(g.run.seconds)
 const money=copy.gold
 copy.update(20)
 copy.next()
 expect([copy.wave,copy.waveKills,copy.battle!.elapsed,copy.gold]).toEqual([wave+1,0,0,money])
})

test('old checkpoints keep P33 objectives, income and win records',()=>{
 const g=new Game()
 g.startPass('coast',34)
 g.wave=3
 g.state='intermission'
 g.kills=campaigns.coast.totals[3]
 const old=migrate(snapshot(g,0))!
 const copy=new Game()
 copy.start('coast')
 restore(copy,old)
 copy.next()
 expect(copy.battle).toBeUndefined()
 expect(copy.command.souls(copy)).toBe(soulIncome('coast',g.kills))
 copy.kills=campaigns.coast.totals[4];copy.update(0)
 expect(copy.wave).toBe(5)
 const entries=new Map<string,string>()
 vi.stubGlobal('localStorage',{getItem:(k:string)=>entries.get(k),setItem:(k:string,v:string)=>entries.set(k,v)})
 try{
  for(const game of [copy,fight()]){
   game.state='victory'
   game.run.seconds=game.battle?625:122
   expect(keepBest(game)).toBe(true)
  }
  expect(readBest('coast')?.seconds).toBe(122)
  expect(readBest('coast','normal',true)?.seconds).toBe(625)
 }finally{vi.unstubAllGlobals()}
})

test('the vanguard receives its ability, and killing it cancels the aura',()=>{
 const g=fight('grove',5)
 g.update(37)
 const leader=g.enemies.find(e=>e.def.name==='Hộ Pháp')
 expect(leader?.elite?.art).toBe('barrier')
 const other=g.enemies.find(e=>e!==leader)!
 expect(g.battle!.shielded(other)).toBe(true)
 for(let i=0;i<3&&leader!.hp;i++)g.assistEvent(leader!,10000)
 expect(g.battle!.shielded(other)).toBe(false)
})

test.each(['boss','defence'])('the final wave allows a %s victory only after the advance guard',route=>{
 const g=fight('coast',10)
 g.kills=900
 for(let i=0;i<78;i++){g.hp=g.maxHp;g.update(1)}
 expect(g.state).toBe('combat')
 expect(g.enemies.some(e=>e.def.isBoss)).toBe(false)
 for(let i=0;i<8;i++){g.hp=g.maxHp;g.update(1)}
 expect(g.battle!.round).toBe(5)
 const boss=g.enemies.find(e=>e.def.isBoss)!
 expect(boss).toBeDefined()
 if(route==='boss')g.assistEvent(boss,100000)
 else for(let i=0;i<40&&g.state==='combat';i++){g.hp=g.maxHp;g.update(1)}
 expect(g.state).toBe('victory')
 expect(g.bossSlain).toBe(route==='boss')
 const gold=g.gold
 g.update(1)
 expect(g.gold).toBe(gold)
})

test('missing the final objective keeps the boss active until another hit satisfies it',()=>{
 const g=fight('coast',10)
 for(let i=0;i<122;i++){g.hp=g.maxHp;g.update(1)}
 expect(g.battle!.done).toBe(true)
 expect(g.waveKills).toBeLessThan(g.waveTarget)
 expect(g.state).toBe('combat')
 const boss=g.enemies.find(e=>e.def.isBoss)!
 g.assistEvent(boss,100000)
 expect(g.state).toBe('victory')
})

test('losing a defence stops the clock and never grants a camp or victory',()=>{
 const g=fight('grove',8)
 g.hp=1
 g.update(90)
 expect(g.state).toBe('defeat')
 const elapsed=g.battle!.elapsed
 g.update(120)
 expect(g.battle!.elapsed).toBe(elapsed)
 expect(g.wave).toBe(8)
})

test('boss reinforcement thresholds do not repeat even when its health recovers',()=>{
 const g=fight('coast',10)
 for(let i=0;i<88;i++){g.hp=g.maxHp;g.update(1)}
 const boss=g.enemies.find(e=>e.def.isBoss)!
 const spy=vi.spyOn(g,'eventUnit')
 for(const [ratio,calls] of [[.74,1],[.9,1],[.73,1],[.49,3],[.24,5]]){
  boss.hp=boss.maxHp*ratio
  g.battle!.update(g,.02)
  expect(spy).toHaveBeenCalledTimes(calls)
 }
})
