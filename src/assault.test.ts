import {expect,test} from 'vitest'
import {fronts,countsForVictory} from './assault'
import type {Campaign} from './campaigns'
import {Game,type Enemy} from './game'

const regions=Object.keys(fronts) as Campaign[]
function start(region:Campaign){
 const g=new Game()
 g.start(region,true)
 g.next()
 return g
}
function clearTarget(g:Game,e:Enemy){
 for(let i=0;i<180&&g.state==='combat'&&e.hp>0;i++)g.hit(e,2,e.weak)
}
function approachBoss(g:Game){
 for(let t=0;t<500&&g.kills<g.bossAt;t++){
  const e=g.enemies.find(x=>countsForVictory(x)&&!x.hidden&&!x.def.isBoss)
  if(e)clearTarget(g,e)
  g.update(.05)
 }
 expect(g.kills).toBe(g.bossAt)
 expect(g.enemies.filter(e=>e.def.isBoss)).toHaveLength(1)
}

test.each(regions)('%s streams from beyond the old spawn, respects pause, freeze and still loses without input',region=>{
 const g=start(region)
 expect(g.state).toBe('combat')
 expect(g.musterLeft).toBe(0)
 expect(g.enemies.length).toBeGreaterThan(4)
 expect(g.enemies.every(e=>e.z<=-79)).toBe(true)
 const first=g.enemies[0],startZ=first.z,n=g.enemies.length
 g.pause()
 g.update(15)
 expect(g.enemies.length).toBe(n)
 expect(first.z).toBe(startZ)
 g.resume()
 expect(g.skill(0)).toBe(true)
 g.update(.75)
 expect(first.z).toBe(startZ)
 g.update(7)
 expect(first.z).toBeGreaterThan(startZ)
 expect(g.enemies.length).toBeGreaterThan(n)
 const max=fronts[region].cap
 expect(g.enemies.filter(e=>!e.launch).length).toBeLessThanOrEqual(max)
 g.update(260)
 expect(g.state).toBe('defeat')
 expect(g.kills).toBe(0)
})

test.each(regions)('%s kill quota ends combat immediately even with boss and projectiles still alive',region=>{
 const g=start(region)
 approachBoss(g)
 const boss=g.enemies.find(e=>e.def.isBoss)!
 for(let i=0;i<500&&g.state==='combat';i++){
  const target=g.enemies.find(e=>!e.def.isBoss&&!e.hidden)
  if(target)clearTarget(g,target)
  g.update(.06)
 }
 expect(g.state).toBe('victory')
 expect(boss.hp).toBeGreaterThan(0)
 expect(g.bossSlain).toBe(false)
 expect(g.remaining).toBe(0)
 expect(g.kills).toBe(g.quota)
 expect(g.enemies).toHaveLength(0)
 const {hp,gold}=g
 g.update(600)
 expect([g.hp,g.gold]).toEqual([hp,gold])
 g.start(region,true)
 g.next()
 expect(g.kills).toBe(0)
 expect(g.state).toBe('combat')
})

test.each(regions)('%s killing the boss ends combat without clearing escorts',region=>{
 const g=start(region)
 approachBoss(g)
 const boss=g.enemies.find(e=>e.def.isBoss)!
 g.update(6)
 expect(g.enemies.length).toBeGreaterThan(1)
 for(const ward of [...g.enemies])if(ward.id==='abyss_ward')clearTarget(g,ward)
 expect(g.kills).toBe(g.bossAt)
 clearTarget(g,boss)
 expect(g.state).toBe('victory')
 expect(g.bossSlain).toBe(true)
 expect(g.remaining).toBe(0)
 expect(g.kills).toBeLessThan(g.quota)
 expect(g.enemies.length).toBe(0)
})

test('defensive targets and launched ammunition never fill the kill quota',()=>{
 for(const id of ['abyss_ward','firestone','sky_blade','sword_circle'])expect(countsForVictory({id} as Enemy)).toBe(false)
 const g=start('mountain')
 g.update(10)
 g.kills=g.quota-1
 const target=g.enemies.find(e=>e.id==='vanguard')!
 g.hit(target,1,false)
 expect(g.kills).toBe(g.quota)
 expect(g.state).toBe('victory')
})

test('a last kill from a delayed spell cancels all overlapping impacts and future arrivals',()=>{
 const g=start('mountain')
 g.kills=g.quota-1
 g.ultimate=100
 // The meteor now lands before the sword waves. Make its first hit
 // lethal even when the front rank is led by an armoured unit.
 for(const e of g.enemies)if(countsForVictory(e))e.hp=1
 expect(g.skill(2)).toBe(true)
 expect(g.skill(3)).toBe(true)
 let hits=0
 g.onSpellHit=()=>hits++
 g.update(5)
 expect(g.state).toBe('victory')
 expect(g.kills).toBe(g.quota)
 expect(hits).toBe(1)
 expect(g.rain).toBeUndefined()
 expect(g.enemies).toHaveLength(0)
})

test('ground patrols stay on the causeway even at their furthest approach',()=>{
 const g=start('coast')
 for(let i=0;i<120;i++){
  for(const e of g.enemies)if(e.def.lane==='land')expect(Math.abs(e.x-e.z*.4)).toBeLessThan(4.7)
  g.update(.1)
 }
})

test('replacements wait behind the leading guard and advance when it falls',()=>{
 const g=start('abyss')
 g.update(21)
 const guards=g.enemies.filter(e=>e.id==='dread_guard')
 const first=guards[0],second=guards.find(e=>e!==first&&e.track===first.track)!
 expect(first.z-second.z).toBeGreaterThan(2.6)
 const startZ=second.z
 const spot={x:first.x,z:first.z}
 clearTarget(g,first)
 g.update(3)
 expect(second.z).toBeGreaterThan(startZ)
 expect(g.wrecks[0]).toMatchObject(spot)
 g.start('abyss',true)
 expect(g.wrecks).toHaveLength(0)
})

test('Sơn Môn uses distinct paths for cavalry and replaces a lost catapult on its empty flank',()=>{
 const g=start('mountain')
 const cavalry=g.enemies.filter(e=>e.id==='cavalry')
 expect(new Set(cavalry.map(e=>e.track)).size).toBe(cavalry.length)
 const cart=g.enemies.find(e=>e.id==='catapult'&&e.stop===38)!
 clearTarget(g,cart)
 for(let n=0;n<15;n++){
  clearTarget(g,g.enemies.find(e=>e.id==='vanguard')!)
  g.update(1)
 }
 expect(g.enemies.filter(e=>e.id==='catapult').map(e=>e.stop).sort()).toEqual([38,52])
})

test.each(regions)('%s can be won with starter equipment and normal reloads',region=>{
 const g=start(region)
 let elapsed=0,shots=0
 for(;elapsed<180&&g.state==='combat';elapsed+=.05){
  const e=g.enemies.find(x=>x.id==='abyss_ward')??g.enemies.filter(x=>!x.hidden&&countsForVictory(x)&&!x.def.isBoss&&Math.hypot(x.x,x.z)<90).sort((a,b)=>b.z-a.z)[0]
  if(e&&g.fire()&&++shots%5!==0)g.hit(e,0,false)
  if(g.enemies.length>=6&&!g.cooldowns[1])g.skill(1)
  if(g.ultimate>=100&&!g.cooldowns[3])g.skill(3)
  g.update(.05)
 }
 expect(g.state,`${region} · ${g.kills} of ${g.quota} after ${elapsed.toFixed(1)}s`).toBe('victory')
})

test.each(regions)('%s focusing the boss wins before quota using weapon cooldowns',region=>{
 const g=start(region)
 let elapsed=0
 for(;elapsed<160&&g.state==='combat';elapsed+=.05){
  const visible=g.enemies.filter(e=>!e.hidden&&Math.hypot(e.x,e.y-7,e.z)<90)
  const target=visible.find(e=>e.id==='abyss_ward')??visible.find(e=>e.def.isBoss)??visible.sort((a,b)=>b.z-a.z)[0]
  if(target&&g.fire())g.hit(target,0,target.weak)
  if(g.kills<g.bossAt&&visible.length>=6&&!g.cooldowns[1])g.skill(1)
  if(g.ultimate>=100&&!g.cooldowns[3])g.skill(3)
  if(g.kills>=g.bossAt&&!g.cooldowns[0])g.skill(0)
  g.update(.05)
 }
 expect(g.state).toBe('victory')
 expect(g.bossSlain).toBe(true)
 expect(g.kills).toBeLessThan(g.quota)
})
