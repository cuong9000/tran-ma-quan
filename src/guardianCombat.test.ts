import {test,expect} from 'vitest'
import {Game,type Enemy} from './game'
import {campaigns} from './pass'
import {summonsList,Command,validCommand,recall,lifetime,type SummonId} from './command'
import {createGuardian,intercept,retaliation,wound,empowered,traits,pursue} from './guardianCombat'
import {migrate,restore,snapshot} from './save'

function arena(id:SummonId,enemy='archer',count=6){
 const g=new Game()
 g.startPass('mountain',37)
 g.next()
 g.update(8)
 g.enemies=g.enemies.filter(e=>!e.hidden&&!e.reserve&&!e.launch).slice(0,count)
 g.kills=200
 expect(g.command.summon(g,id)).toBe(true)
 const s=g.command.active!
 for(const [i,e] of g.enemies.entries()){
  e.x=s.position.x+i*.24;e.z=s.position.z-2
  e.def={...e.def,lane:'land',isBoss:false,fortressDamage:10}
  e.id=enemy;e.hp=e.maxHp=10000;e.arrival=undefined
 }
 function advance(dt:number){
  const n=Math.ceil(dt*30)
  for(let i=0;i<n;i++){
   g.run.seconds+=dt/n
   g.command.update(g,dt/n,(_,e,d)=>{e.hp-=d})
  }
 }
 return {g,s,advance}
}

test.each(summonsList)('%s can die early to real opponents and never reappears on load',id=>{
 const {g,s,advance}=arena(id,'archer',7)
 g.command.issue(g,'attack')
 for(const e of g.enemies)e.def.isBoss=true
 const balance=g.command.souls(g)
 advance(2.5)
 expect(s.hp).toBeLessThan(s.maxHp)
 expect(s.threats.length).toBeLessThanOrEqual(id==='turtle'?6:4)
 while(g.command.active&&s.age<24)advance(.1)
 expect(s.hp).toBe(0)
 expect(g.command.departure?.reason).toBe('fallen')
 expect(g.command.active).toBeUndefined()
 expect(g.command.protect(100)).toBe(100)
 const saved=g.command.record()!
 expect(saved.vital).toBeNull()
 const copy=new Command()
 copy.restore(saved,g.run.seconds)
 expect(copy.active).toBeUndefined()
 expect(copy.cooldown).toBeCloseTo(recall-(g.run.seconds-saved.last!.at))
 expect(copy.souls(g)).toBe(balance)
 expect(copy.summon(g,id)).toBe(false)
})

test('returning to guard releases the extra opponent immediately',()=>{
 const {g,s,advance}=arena('tiger')
 g.command.issue(g,'attack')
 advance(.6)
 expect(s.threats).toHaveLength(4)
 const fourth=g.enemies.find(e=>e.uid===s.threats[3].uid)!
 expect(g.command.intercept(fourth,.01)).toBe(true)
 g.command.issue(g,'defend')
 expect(s.threats).toHaveLength(3)
 expect(g.command.intercept(fourth,.01)).toBe(false)
 g.command.issue(g,'focus',fourth)
 advance(.3)
 expect(s.threats).toHaveLength(4)
 fourth.hp=0
 g.command.focus(g)
 expect(g.command.order).toBe('defend')
 expect(s.threats).toHaveLength(3)
})

test('withdrawal releases attackers and refunds neither time nor souls',()=>{
 const {g,s,advance}=arena('turtle','infantry')
 const before=g.command.souls(g)
 advance(1.3)
 expect(intercept(s,g.enemies[0],.03)).toBe(true)
 expect(g.command.withdraw(g)).toBe(true)
 expect(g.command.departure?.reason).toBe('recalled')
 expect(g.command.intercept(g.enemies[0],.03)).toBe(false)
 expect(g.command.withdraw(g)).toBe(false)
 expect(g.command.souls(g)).toBe(before)
 expect(g.command.cooldown).toBeCloseTo(43.7)
 expect(g.command.summon(g,'tiger')).toBe(false)
 advance(43.7)
 expect(g.command.summon(g,'tiger')).toBe(true)
})

test('expiry releases guard without a final strike or a charge refund',()=>{
 const {g,advance}=arena('turtle','catapult')
 advance(lifetime-.01)
 expect(g.command.active?.hp).toBe(traits.turtle.hp)
 advance(.01)
 expect(g.command.active).toBeUndefined()
 expect(g.command.departure?.reason).toBe('expired')
 expect(g.command.cooldown).toBeCloseTo(15)
})

test('focus and attack move the patrol, guard returns to the gate',()=>{
 const {g,s}=arena('tiger')
 const e=g.enemies[0];e.x=16;e.z=-45
 pursue(g,s,'focus',e,5)
 expect(s.position.x).toBeGreaterThan(10)
 expect(s.position.z).toBe(-42)
 pursue(g,s,'defend',undefined,5)
 expect(s.position.z).toBe(-19)
 pursue(g,s,'attack',undefined,5)
 expect(s.position.z).toBe(-33)
})

test('attackers use UIDs, exclude siege and frozen units and cannot reach airborne allies on foot',()=>{
 const {g,s,advance}=arena('dragon','infantry')
 advance(.7)
 expect(s.threats).toHaveLength(0)
 const e=g.enemies[0]
 e.id='archer'
 advance(.36)
 expect(s.threats).toHaveLength(1)
 expect(g.command.intercept(e,.01)).toBe(true)
 e.uid+=999
 expect(g.command.intercept(e,.01)).toBe(false)
 e.frozen=2
 advance(1)
 expect(s.hp).toBe(s.maxHp)
 expect(s.threats).toHaveLength(0)
 e.frozen=0;e.id='siege_ram'
 advance(1)
 expect(s.threats).toHaveLength(0)
})

test('one dragon shield absorbs damage then expires',()=>{
 const {g,s}=arena('dragon')
 expect(wound(s,1575)).toBe(true)
 expect(s.hp).toBe(540)
 expect(s.shield).toBe(720)
 expect(wound(s,500)).toBe(false)
 expect(s.shield).toBe(320)
 expect(s.hp).toBe(540)
 s.age=6.01
 retaliation(g,s,.01,'defend',()=>{})
 expect(s.shield).toBe(0)
 expect(wound(s,100)).toBe(false)
 expect(s.hp).toBe(460)
})

test('tiger fury speeds up attacks and lifesteals only while the buff lasts',()=>{
 const {s,advance}=arena('tiger','catapult')
 expect(wound(s,2500)).toBe(true)
 expect(s.hp).toBe(750)
 advance(1.55)
 expect(s.strikes).toBe(2)
 expect(s.hp).toBe(848)
 advance(6)
 expect(empowered(s)).toBe(false)
 const hp=s.hp
 advance(1.6)
 expect(s.hp).toBe(hp)
})

test('phoenix revives once, preserving elapsed time and skill charge across a real camp',()=>{
 const g=new Game()
 g.startPass('coast',37)
 g.wave=6;g.kills=campaigns.coast.totals[5];g.next()
 expect(g.command.summon(g,'phoenix')).toBe(true)
 g.update(1)
 const s=g.command.active!
 expect(wound(s,3000)).toBe(true)
 expect(s.hp).toBe(490)
 expect(s.age).toBeCloseTo(1)
 g.state='intermission';g.kills=campaigns.coast.totals[6]
 const saved=snapshot(g,0),copy=new Game()
 copy.start('coast')
 const data=migrate(JSON.parse(JSON.stringify(saved)))!
 expect(data).toBeDefined()
 restore(copy,data)
 const ally=copy.command.active!
 expect(ally.hp).toBe(490)
 expect(ally.skillAt).toBeCloseTo(1)
 expect(wound(ally,3000)).toBe(false)
 expect(ally.hp).toBe(0)
})

test('turtle reflects melee hits and sustains the additional reduction for five seconds',()=>{
 const {s,g}=arena('turtle','infantry')
 s.age=2
 expect(wound(s,6300)).toBe(true)
 const enemy=g.enemies[0],hp=enemy.hp
 retaliation(g,s,.61,'defend',(_,e,damage)=>{e.hp-=damage})
 expect(enemy.hp).toBeLessThan(hp)
 wound(s,100)
 expect(s.loss).toBe(10)
 s.age=7
 wound(s,100)
 expect(s.loss).toBe(50)
})

test('immortal blinks away from melee and retaliates against eight distinct targets once',()=>{
 const {s,g}=arena('immortal','infantry',10)
 s.age=1
 const victims=new Set<Enemy>()
 const hit=(_:Game,e:Enemy)=>{victims.add(e)}
 retaliation(g,s,.6,'defend',hit)
 expect(s.blinkAt).toBe(1)
 s.hp=490
 retaliation(g,s,.2,'defend',hit)
 expect(victims.size).toBe(8)
 victims.clear()
 retaliation(g,s,.2,'defend',hit)
 expect(victims.size).toBe(0)
})

test('a P36 expired summon is never revived and malformed HP or timer data is rejected',()=>{
 const {g}=arena('phoenix')
 const record=g.command.record()!
 for(const change of [{hp:0},{hp:1401},{shield:720},{skillAt:12},{nextStrike:-1},{strikes:77},{dodge:NaN}]){
  expect(validCommand({...record,vital:{...record.vital!,...change}},999,g.run.seconds)).toBe(false)
 }
 delete record.vital
 const c=new Command()
 c.restore(record,g.run.seconds+11)
 expect(c.active).toBeUndefined()
 expect(createGuardian('tiger').duration).toBe(30)
})
