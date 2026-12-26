import {expect,test} from 'vitest'
import {Game,type Enemy} from './game'
import {capacities} from './invasion'
import {fronts} from './assault'
import type {Campaign} from './campaigns'

function sortie(n=400){
 const g=new Game()
 g.start('mountain',true)
 g.next(n)
 return g
}
function kill(g:Game,e:Enemy){
 for(let n=0;n<60&&e.hp;n++)g.hit(e,2,false)
 expect(e.hp).toBe(0)
}

test.each(capacities)('the %i-unit formation has live files, staggered wings and room for a portal',capacity=>{
 const g=sortie(capacity)
 expect(g.enemies.every(e=>e.z< -100)).toBe(true)
 expect(g.enemies.some(e=>e.z< -150)).toBe(true)
 expect(g.enemies.some(e=>e.tactic==='flanker'&&e.x< -50)).toBe(true)
 expect(g.enemies.some(e=>e.tactic==='flanker'&&e.x>50)).toBe(true)
 let peak=0
 for(let i=0;i<120;i++){
  g.update(.1)
  const army=g.enemies.filter(e=>!e.launch)
  peak=Math.max(peak,army.length)
  expect(army.length).toBeLessThanOrEqual(capacity)
  expect(army.every(e=>Number.isFinite(e.x+e.y+e.z+e.hp))).toBe(true)
 }
 expect(peak).toBe(capacity)
 const f=g.enemies.filter(e=>e.tactic==='flanker'&&e.track===8)
 for(let i=1;i<f.length;i++)expect(f[i-1].z-f[i].z).toBeGreaterThan(2.4)
})

test('the rider standard accelerates nearby allies until killed',()=>{
 const g=sortie()
 g.update(9)
 const chief=g.invasion!.command!
 expect(chief.tactic).toBe('captain')
 const boosted=g.enemies.find(e=>e.rallied&&e.id==='vanguard'&&!e.tactic)!
 expect(boosted).toBeDefined()
 const start=boosted.z
 g.update(.1)
 const before=boosted.z-start
 kill(g,chief)
 expect(g.invasion!.command).toBeUndefined()
 expect(g.enemies.some(e=>e.rallied)).toBe(false)
 const next=boosted.z
 g.update(.1)
 expect(boosted.z-next).toBeLessThan(before)
})

test('two living escorts protect the cart against shots and damage loss is local',()=>{
 const g=sortie()
 const [cart,other]=g.enemies.filter(e=>e.id==='catapult')
 const [left,right]=g.enemies.filter(e=>e.guardFor===cart.uid)
 const shielded=g.hit(cart,0,false)
 kill(g,left)
 const single=g.hit(cart,0,false)
 kill(g,right)
 const exposed=g.hit(cart,0,false)
 expect(shielded).toBeLessThan(single)
 expect(single).toBeLessThan(exposed)
 expect(other.guards).toBe(2)
 expect(g.kills).toBe(2)
 kill(g,other)
 expect(g.enemies.some(e=>e.guardFor===other.uid)).toBe(false)
})

test('portals telegraph, switch sides, and stop with pause. Raiders are ordinary attack targets',()=>{
 const g=sortie()
 g.update(6.7)
 const open=g.invasion!.gate!
 expect(open.x).toBeGreaterThan(0)
 expect(g.enemies.some(e=>e.route)).toBe(false)
 const time=open.age
 g.pause();g.update(80)
 expect(open.age).toBe(time)
 g.resume();g.update(2.8)
 const raiders=g.enemies.filter(e=>e.route)
 expect(raiders).toHaveLength(6)
 expect(raiders.every(e=>e.x>0&&e.z>=open.z)).toBe(true)
 for(const e of raiders)kill(g,e)
 expect(g.kills).toBe(6)
 g.update(12)
 expect(g.invasion?.gate?.x).toBeLessThan(0)
})

test('incoming projectiles cause bounded dodges without instant displacement',()=>{
 const g=sortie()
 g.update(9.5)
 const e=g.enemies.find(e=>e.tactic==='flanker'&&e.z> -60)!
 const pos=e.x
 g.invasion!.evade([e],e.x-1,e.y+.9-7,e.z)
 expect(e.x).toBe(pos)
 g.update(.3)
 expect(Math.abs(e.evade!)).toBeGreaterThan(.9)
 g.update(.5)
 expect(e.evade).toBe(0)
})

test('a climbing raider pauses in frost and can be killed on the rampart before impact',()=>{
 const g=sortie()
 g.update(9.5)
 const e=g.enemies.find(e=>e.tactic==='climber')!
 for(let i=0;i<80&&!(e.climb!>.3);i++)g.update(.1)
 expect(e.leap).toBe(1)
 expect(e.y).toBeGreaterThan(1)
 expect(g.skill(0)).toBe(true)
 const y=e.y
 g.update(.76)
 expect(e.y).toBe(y)
 kill(g,e)
 expect(g.enemies).not.toContain(e)
 expect(g.kills).toBe(1)
})

test('casualties, blades and blast scars are bounded, persist during defence and clear on restart',()=>{
 const g=sortie()
 g.update(12)
 for(const e of [...g.enemies]){
  if(e.id!=='vanguard'||e.guardFor||e.z< -116)continue
  g.hit(e,1,false)
  if(g.kills>=94)break
 }
 expect(g.scars.filter(s=>s.kind==='body')).toHaveLength(48)
 const craters=g.scars.filter(s=>s.kind==='crater')
 expect(craters.length).toBeGreaterThan(0)
 expect(craters.length).toBeLessThanOrEqual(16)
 const before=[...g.scars]
 g.update(.75)
 expect(g.scars).toEqual(before)
 g.start('mountain')
 g.next()
 expect(g.invasion).toBeUndefined()
 expect(g.scars).toHaveLength(0)
 expect(g.musterLeft).toBe(8)
})

test.each(Object.keys(fronts) as Campaign[])('%s escalates on simulation time alone',region=>{
 const g=new Game()
 g.start(region,true);g.next()
 g.update(12)
 const pressure=g.pressure
 expect(pressure).toBeGreaterThan(0)
 expect(!!g.invasion).toBe(region==='mountain')
 g.pause();g.update(10)
 expect(g.pressure).toBe(pressure)
 g.resume();g.update(8)
 expect(g.pressure).toBeGreaterThan(pressure)
})
