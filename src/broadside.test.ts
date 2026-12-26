import {expect,test} from 'vitest'
import {Group,Raycaster,Vector3} from 'three'
import {enemyModel} from './models'
import {pose} from './actors'
import {beachEye} from './shore'
import {Game,frostDuration} from './game'
import {chargeSeconds,flightSeconds,shellPoint,volleyPeriod} from './broadside'
import {broadsideFx} from './broadsideFx'
import {countsForVictory} from './assault'

function battle(seconds:number){
 const g=new Game()
 g.startPass('coast')
 g.next()
 g.update(seconds)
 return g
}
const shell=(g:Game)=>g.enemies.find(e=>e.id==='naval_shell')!
const escort=(g:Game)=>g.enemies.find(e=>e.id==='light_warship'&&!e.reserve&&e.track===-1)!

test('only front escorts fire, alternating from the two sides, with damage at impact only',()=>{
 const g=battle(18)
 const log:{kind:string,side:number,time:number}[]=[]
 g.onThreat=(kind,e)=>{
  if(e.id==='light_warship'||e.id==='naval_shell'){
   expect(e.reserve).toBeUndefined()
   log.push({kind,side:e.track,time:g.run.seconds})
  }
 }
 g.update(12)
 expect(log.filter(e=>e.kind==='launch').map(e=>e.side)).toEqual([-1,1,-1,1])
 const first=log.find(e=>e.kind==='launch')!
 const impact=log.find(e=>e.kind==='strike')!
 expect(log[0].kind).toBe('warning')
 expect(first.time-log[0].time).toBeCloseTo(chargeSeconds,1)
 expect(impact.time-first.time).toBeCloseTo(flightSeconds)
 for(const e of log.slice(1))if(e.kind==='launch'&&e.side===1){
  const previous=log.filter(t=>t.kind==='launch'&&t.time<e.time).at(-1)!
  expect(e.time-previous.time).toBeCloseTo(volleyPeriod/2,1)
 }
})

test('a bolt breaks a live shell without granting quota, rewards or a combo',()=>{
 const a=battle(21.3),b=battle(21.3)
 const shot=shell(a)
 expect(shot.launch).toBeDefined()
 expect(countsForVictory(shot)).toBe(false)
 expect(a.fire()).toBe(true)
 expect(a.hit(shot,0,false)).toBe(1)
 expect(a.hit(shot,0,false)).toBe(0)
 expect(shell(a)).toBeUndefined()
 expect([a.kills,a.gold,a.gems,a.combo,a.wrecks.length]).toEqual([0,0,0,0,0])
 for(const g of [a,b])g.update(shot.attack-.04)
 expect(a.hp).toBe(b.hp)
 for(const g of [a,b])g.update(.08)
 expect(a.hp-b.hp).toBe(14)
 expect(shell(b)).toBeUndefined()
})

test('sinking before the shot prevents it, sinking afterwards preserves its flight',()=>{
 const a=battle(19.5)
 const target=escort(a)
 expect(target.critical).toBe(true)
 while(target.hp)a.hit(target,2,false)
 a.update(2)
 expect(shell(a)).toBeUndefined()
 const b=battle(21.2)
 const owner=escort(b),flying=shell(b)
 while(owner.hp)b.hit(owner,2,false)
 const launches:number[]=[]
 b.onThreat=(kind,e)=>{if(kind==='strike'&&e.launch)launches.push(e.uid)}
 b.update(1.5)
 expect(launches).toEqual([flying.uid])
})

test('ice, pause and thaw preserve the fuse and ballistic path',()=>{
 const g=battle(20.8)
 const shot=shell(g)
 const point=()=>[shot.x,shot.y,shot.z,shot.age,shot.attack]
 const before=point()
 g.pause();g.update(8);g.resume()
 expect(point()).toEqual(before)
 expect(g.skill(0)).toBe(true)
 g.update(frostDuration)
 expect(point()).toEqual(before)
 g.update(.25)
 const sample={x:0,y:0,z:0}
 shellPoint(shot.launch!,shot.age,sample)
 expect(shot).toMatchObject(sample)
 expect(shot.attack).toBeCloseTo(before[4]-.25)
 expect(shot.z).toBeGreaterThan(before[2])
})

test('the projectile model is targetable at its simulated centre during flight',()=>{
 const shot=shell(battle(21.3))
 const pearl=enemyModel(shot.id)
 pose(pearl,shot,false)
 pearl.updateMatrixWorld()
 const eye=new Vector3(0,beachEye,0)
 const ray=new Raycaster(eye,pearl.position.clone().sub(eye).normalize())
 const hits=ray.intersectObject(pearl,true)
 expect(hits.length).toBeGreaterThan(0)
 expect(hits[0].point.distanceTo(pearl.position)).toBeLessThan(1.15)
})

test('the visual batch follows charge, flight, reduced effects, freezing, and scene cleanup',()=>{
 const g=battle(19.6)
 const parent=new Group(),fx=broadsideFx(parent)
 fx.update(true,g.enemies,false)
 expect(fx.count).toBeGreaterThan(0)
 g.update(1.6)
 fx.update(true,g.enemies,false)
 const bright=fx.count
 fx.update(true,g.enemies,true)
 expect(fx.count).toBeGreaterThan(0)
 expect(fx.count).toBeLessThan(bright)
 g.skill(0)
 fx.update(true,g.enemies,false)
 expect(fx.count).toBe(0)
 g.update(frostDuration+.1)
 fx.update(false,g.enemies,false)
 expect(fx.count).toBe(0)
 fx.dispose()
 expect(parent.children).toHaveLength(0)
})

test('a shore archer only draws an attack in the firing lane and stops when frozen or defeated',()=>{
 const g=new Game()
 g.startPass('coast')
 g.wave=2
 g.next()
 g.update(6)
 const archer=g.enemies.find(e=>e.id==='archer')!
 const fx=broadsideFx(new Group())
 fx.update(true,[archer],false)
 expect(fx.count).toBe(0)
 for(let i=0;i<400&&archer.attack>.5;i++)g.update(1/30)
 expect(archer.z).toBe(-25)
 fx.update(true,[archer],false)
 expect(fx.count).toBeGreaterThan(0)
 g.skill(0)
 fx.update(true,[archer],false)
 expect(fx.count).toBe(0)
 const uid=archer.uid
 let struck=false
 g.onThreat=(kind,e)=>{if(kind==='strike'&&e.uid===uid)struck=true}
 g.hit(archer,2,false)
 g.update(frostDuration+1)
 expect(struck).toBe(false)
 expect(g.enemies.some(e=>e.uid===uid)).toBe(false)
 fx.dispose()
})

test('legacy coast campaigns keep direct damage and no naval projectiles',()=>{
 for(const assault of [false,true]){
  const g=new Game()
  g.start('coast',assault)
  if(!assault)g.wave=4
  g.next()
  let hits=0
  g.onThreat=(kind,e)=>{if(kind==='strike'&&e.id==='light_warship')hits++}
  for(let i=0;i<240;i++){
   g.update(.25)
   expect(shell(g)).toBeUndefined()
  }
  expect(hits).toBeGreaterThan(0)
 }
})
