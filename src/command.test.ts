import {expect,test} from 'vitest'
import {Game,type Enemy} from './game'
import {campaigns} from './pass'
import {aimHeight,type Campaign} from './campaigns'
import {lifetime,recall,summons,summonsList,soulRates} from './command'
import {snapshot,migrate,restore} from './save'

function camp(zone:Campaign='mountain',wave=6){
 const g=new Game()
 g.startPass(zone)
 g.wave=wave
 g.kills=campaigns[zone].totals[wave]
 g.state='intermission'
 return g
}
const regions:Campaign[]=['mountain','coast','heaven','grove','abyss']
test.each(regions)('%s · legacy camps acquire income exactly once and remember upgrades',zone=>{
 const g=camp(zone),record=snapshot(g,0)
 expect(record.command).toBeUndefined()
 const prior=new Game()
 prior.start(zone)
 restore(prior,migrate(record)!)
 const income=prior.kills*soulRates[zone]
 expect(prior.command.souls(prior)).toBe(income)
 const c=prior.command
 expect(c.attune(prior,'thunder')).toBe(false)
 expect(prior.garrison.build(prior,'tower')).toBe(true)
 expect(prior.garrison.build(prior,'ward')).toBe(true)
 expect(c.attune(prior,'thunder')).toBe(true)
 expect(c.attune(prior,'lotus')).toBe(true)
 c.attune(prior,'arrow')
 c.attune(prior,'thunder')
 expect(c.souls(prior)).toBe(income-68)
 const saved=snapshot(prior,0)
 expect(migrate(saved)).toEqual(saved)
 const copy=new Game()
 copy.start(zone)
 restore(copy,migrate(saved)!)
 expect(copy.command.souls(copy)).toBe(income-68)
 expect(copy.command.towerType).toBe('thunder')
 copy.next()
 expect(copy.garrison.maxShield).toBe(36)
 expect(copy.command.attune(copy,'ice')).toBe(false)
 copy.startPass(zone)
 expect(copy.command.souls(copy)).toBe(0)
 expect(copy.command.learned('thunder')).toBe(false)
})
test.each(summonsList)('%s · call, freeze the clock, expire and recover',id=>{
 const g=camp(),c=g.command
 expect(c.summon(g,id)).toBe(false)
 g.next()
 const before=c.souls(g)
 expect(c.summon(g,id)).toBe(true)
 expect(c.souls(g)).toBe(before-summons[id].cost)
 expect(c.summon(g,'immortal')).toBe(false)
 g.update(.9)
 expect(c.active?.strikes).toBe(1)
 expect(c.active?.pulse).toBeLessThan(.3)
 g.pause()
 const left=c.cooldown
 g.update(25)
 expect(c.cooldown).toBe(left)
 g.resume()
 g.openCards()
 g.update(18)
 expect(c.cooldown).toBe(left)
 g.next()
 g.update(lifetime-.9)
 expect(c.active).toBeUndefined()
 expect(c.summon(g,id)).toBe(false)
 g.update(recall-lifetime+.01)
 expect(c.summon(g,id)).toBe(true)
 expect(g.run.shots).toBe(0)
})
test('Huyền Vũ mitigates repeated low damage and dormant summons do not',()=>{
 const g=camp()
 g.next()
 expect(g.command.protect(10)).toBe(10)
 g.command.summon(g,'turtle')
 let total=0
 for(let i=0;i<10;i++)total+=g.command.protect(1)
 expect(total).toBe(6)
 g.update(lifetime)
 expect(g.command.protect(10)).toBe(10)
})
test('attunement, recharge and active strikes survive a checkpoint without replay or double payment',()=>{
 const g=camp('coast',3)
 g.garrison.build(g,'tower')
 g.command.attune(g,'flame')
 g.next()
 g.command.issue(g,'attack')
 g.command.summon(g,'immortal')
 g.update(1)
 g.state='intermission';g.wave=6;g.kills=campaigns.coast.totals[6]
 const copy=new Game()
 copy.start('coast')
 const saved=snapshot(g,0)
 restore(copy,migrate(JSON.parse(JSON.stringify(saved)))!)
 expect(copy.command.record()).toEqual(g.command.record())
 expect(copy.command.active?.strikes).toBe(1)
 expect(copy.command.cooldown).toBeCloseTo(recall-1)
 copy.next()
 copy.update(.5)
 expect(copy.command.active?.strikes).toBe(1)
 expect(copy.command.souls(copy)).toBe(g.command.souls(g))
})
test('reject impossible soul balances, unknown arts, duplicate unlocks and invalid timer records',()=>{
 const g=camp()
 g.garrison.build(g,'tower')
 g.command.attune(g,'ice')
 const v=snapshot(g,0)
 for(const change of [
  {spent:-1},{spent:1},{spent:1.5},{spent:99999},{unlocked:['ice','ice']},{towerType:'dragon'},
  {unlocked:['lotus']},{formation:'lotus'},{unlocked:['__proto__']},{order:'focus'},
  {last:{id:'dragon',at:3}},{last:{id:'invalid',at:0}},{last:{id:'immortal',at:-2}}
 ])expect(migrate({...v,command:{...v.command,...change}})).toBeUndefined()
 expect(migrate({...v,fortifications:undefined})).toBeUndefined()
})
test('a focus order follows the chosen UID and clears as soon as it leaves play',()=>{
 const g=camp()
 g.next()
 const c=g.command
 const e=c.candidate(g,enemy=>enemy.z)!
 expect(c.issue(g,'focus',e)).toBe(true)
 expect(c.focus(g)).toBe(e)
 e.uid+=100000
 expect(c.focus(g)).toBeUndefined()
 expect(c.order).toBe('defend')
 e.hidden=true
 expect(c.issue(g,'focus',e)).toBe(false)
})
test('attack expands the archers’ reach, while defense protects the gate',()=>{
 const g=camp()
 g.next()
 const e=g.command.candidate(g,enemy=>enemy.z)!
 g.enemies=[e];e.x=0;e.z=-54
 const fired:number[]=[]
 const shot=(_:Game,t:Enemy)=>fired.push(t.uid)
 g.garrison.update(g,1.01,shot)
 expect(fired).toHaveLength(0)
 g.command.issue(g,'attack')
 g.garrison.update(g,.51,shot)
 expect(fired).toEqual([e.uid])
 g.breach.update(g,2.1)
 g.command.issue(g,'defend')
 g.garrison.update(g,2.3,shot)
 expect(g.breach.target?.hp).toBe(81)
})
test.each(['thunder','ice','flame'] as const)('%s tower hits the intended number of targets and never chains to itself',key=>{
 const g=camp()
 g.garrison.build(g,'tower')
 g.command.attune(g,key)
 g.next()
 const enemies=g.enemies.filter(e=>!e.hidden&&!e.reserve&&!e.launch).slice(0,7)
 g.enemies=enemies
 enemies.forEach((e,i)=>{e.z=-20;e.x=i;e.y=1})
 const hits=new Map<number,number>()
 const e=enemies[0]
 const p={x:0,y:aimHeight(e)+1,z:-20}
 g.command.impact(g,(_,t,power)=>hits.set(t.uid,(hits.get(t.uid)??0)+power),e,undefined,18,p)
 expect(hits.get(e.uid)).toBe(18)
 expect(hits.size).toBe(key==='ice'?1:key==='thunder'?3:5)
 if(key==='ice')expect(e.frozen).toBe(1.2)
 else expect(hits.get(enemies[1].uid)).toBe(key==='thunder'?12:9)
 expect(g.command.towerImpact?.age).toBe(0)
})
test('lotus and sword pulses use a 14 second combat clock and respect HP caps',()=>{
 for(const id of ['lotus','blades'] as const){
  const g=camp()
  g.garrison.build(g,'ward')
  g.command.attune(g,id)
  g.next()
  g.hp=g.maxHp-20
  for(const e of g.enemies)e.z=-30
  const c=g.command
  let hits=0
  const pulse=(dt:number)=>c.update(g,dt,()=>{hits++})
  pulse(.01)
  expect(g.hp).toBe(g.maxHp-(id==='lotus'?8:20))
  expect(hits).toBe(id==='lotus'?0:6)
  pulse(13.99)
  expect(hits).toBe(id==='lotus'?0:6)
  pulse(.02)
  expect(hits).toBe(id==='lotus'?0:12)
  expect(g.hp).toBe(id==='lotus'?g.maxHp:g.maxHp-20)
 }
})
test('no command spending in classic mode, during muster or when broke',()=>{
 const g=new Game()
 g.start('mountain');g.next()
 expect(g.command.issue(g,'attack')).toBe(false)
 expect(g.command.summon(g,'tiger')).toBe(false)
 g.startPass('mountain');g.next()
 g.kills=25
 expect(g.command.summon(g,'immortal')).toBe(false)
 g.update(8)
 expect(g.command.summon(g,'dragon')).toBe(false)
 expect(g.command.souls(g)).toBe(25)
})
