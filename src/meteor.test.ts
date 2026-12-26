import {expect,test} from 'vitest'
import * as T from 'three'
import {Game,type Enemy} from './game'
import {MeteorField,impactAt,burnInterval,fieldEnd,shockDelay} from './meteor'
import {meteorFx} from './meteorFx'
import type {Campaign} from './campaigns'

function start(region:Campaign='grove'){
 const g=new Game()
 g.start(region,true);g.next()
 return g
}
function line(){
 const g=start()
 const units=g.enemies.filter(e=>e.def.lane==='land'&&!e.hidden).slice(0,6)
 for(const [i,e] of units.entries()){
  Object.assign(e,{x:[0,12,12.01,16,16.01,29][i],y:1,z:-40,hp:800,maxHp:800,frozen:9})
 }
 return {g,units,cast:()=>g.skill(2,e=>e===units[0])}
}
test('impact, outer front and six burns stay in their respective zones',()=>{
 const {g,units,cast}=line()
 expect(cast()).toBe(true)
 expect(g.mana).toBe(35)
 expect(g.cooldowns[2]).toBe(32)
 expect(cast()).toBe(false)
 const hp=()=>units.map(t=>t.hp)
 g.update(impactAt-.01)
 expect(hp()).toEqual([800,800,800,800,800,800])
 g.update(.01)
 expect(hp()).toEqual([695,695,800,800,800,800])
 g.update(shockDelay)
 expect(hp()).toEqual([695,695,765,765,800,800])
 g.update(burnInterval-shockDelay)
 expect(hp()).toEqual([673,673,765,765,800,800])
 g.update(burnInterval*5)
 expect(hp()).toEqual([563,563,765,765,800,800])
 expect(g.meteor!.pulse).toBe(8)
 expect(g.meteor!.hits).toBe(4)
 g.update(.55)
 expect(g.meteor).toBeUndefined()
 expect(hp()).toEqual([563,563,765,765,800,800])
})

test('the locked location stays fixed when the target runs away, reinforcements burn only while inside',()=>{
 const {g,units,cast}=line()
 const [target,runner,,,,late]=units
 cast()
 target.x=-40
 expect(g.meteor!.at.x).toBe(0)
 g.update(impactAt)
 expect(target.hp).toBe(800)
 runner.x=15
 g.update(shockDelay)
 expect(runner.hp).toBe(695)
 late.x=3
 g.update(burnInterval-shockDelay)
 expect(late.hp).toBe(778)
 late.x=30
 runner.x=0
 g.update(burnInterval)
 expect(late.hp).toBe(778)
 expect(runner.hp).toBe(673)
})
test('no target or insufficient mana does not start a field or spend a cooldown',()=>{
 const g=start()
 expect(g.skill(2,()=>false)).toBe(false)
 expect(g.mana).toBe(100)
 g.mana=64
 expect(g.skill(2)).toBe(false)
 expect(g.cooldowns[2]).toBe(0)
 expect(g.meteor).toBeUndefined()
})
test('only enemies on the locked layer take damage, with altitude on aerial hits',()=>{
 const g=start('coast')
 const e=g.enemies.find(e=>e.def.lane==='sea')!
 const field=new MeteorField(e)
 const victim={...e} as Enemy
 expect(field.at.y).toBe(0)
 expect(field.covers(victim)).toBe(true)
 victim.def={...victim.def,lane:'land'}
 expect(field.covers(victim)).toBe(false)
 victim.def={...victim.def,lane:'sky'}
 victim.y=15
 const air=new MeteorField(victim)
 victim.y=2
 expect(air.covers(victim)).toBe(false)
 victim.y=3
 expect(air.covers(victim)).toBe(true)
 victim.hidden=true
 expect(air.covers(victim)).toBe(false)
 expect(air.covers(e)).toBe(false)
})
test('armour, training, pause, weapon switch and retry preserve their existing rules',()=>{
 const {g,units,cast}=line()
 const e=units[0]
 g.training.power=1
 e.seals=1
 cast()
 g.update(.45);g.pause();g.update(7)
 expect(g.meteor!.age).toBeCloseTo(.45)
 expect(e.hp).toBe(800)
 g.resume();g.switchWeapon(2);g.update(.1)
 expect(e.hp).toBe(739)
 g.start('coast',true)
 expect(g.meteor).toBeUndefined()
 expect(g.mana).toBe(100)
})
test('the last burn stops combat immediately at the quota and pays a kill only once',()=>{
 const {g,units,cast}=line()
 const e=units[0]
 g.kills=g.quota-1
 e.hp=237
 cast()
 g.update(4.14)
 expect(e.hp).toBe(22)
 expect(g.state).toBe('combat')
 g.update(.01)
 expect(g.kills).toBe(g.quota)
 expect(g.state).toBe('victory')
 expect(g.meteor).toBeUndefined()
 const score=g.gold
 g.update(15)
 expect(g.gold).toBe(score)
})

test.each([300,400,500])('a single strike into a %i-unit mountain formation cannot decide the whole battle',cap=>{
 const g=new Game()
 g.start('mountain',true);g.next(cap);g.update(10.6)
 const candidates=g.enemies.filter(e=>!e.hidden&&e.id==='vanguard')
 const distance=(e:Enemy)=>Math.abs(e.z+46)+Math.abs(e.x)*.46
 const target=candidates.reduce((a,b)=>distance(a)<distance(b)?a:b)
 expect(g.skill(2,e=>e===target)).toBe(true)
 expect(g.meteor!.radius).toBe(6)
 expect(g.meteor!.outer).toBe(8)
 g.update(4.2)
 expect(g.state).toBe('combat')
 expect(g.kills).toBeGreaterThan(0)
 expect(g.kills).toBeLessThan(g.quota)
 expect(g.scars.some(s=>s.kind==='crater')).toBe(true)
})
test('classic fire keeps its three burns and does not start the assault effect',()=>{
 const g=new Game()
 g.start();g.wave=10;g.next()
 const dragon=g.enemies[0],hp=dragon.hp
 expect(g.skill(2)).toBe(true)
 expect(g.meteor).toBeUndefined()
 g.update(2.4)
 expect(hp-dragon.hp).toBe(171)
})
test('the meteor reuses its meshes, clears stale particles, and keeps a static marker in reduced mode',()=>{
 const root=new T.Group(),noise=new T.Texture()
 const fx=meteorFx(root,{uDepth:{value:null},uHasDepth:{value:0},uNear:{value:.05},uFar:{value:550},
  uScreen:{value:new T.Vector2(844,390)}},noise,()=>{},()=>{})
 const field=new MeteorField(start().enemies[0])
 for(const low of [false,true]){
  for(const t of [0,.41,.55,.59,.85,2.1,4.42]){
   field.age=t
   fx.update(field,false,low,false)
   expect(fx.falling).toBe(t<impactAt)
   const sparks=root.getObjectByName('meteor-embers') as T.InstancedMesh
   expect(sparks.instanceMatrix.array.every(Number.isFinite)).toBe(true)
   expect(sparks.count).toBeLessThanOrEqual(sparks.instanceMatrix.count)
  }
  field.age=.42
  fx.update(field,true,low,true)
  expect(fx.active).toBe(true)
  expect(fx.falling).toBe(false)
  expect(fx.particles).toBe(0)
  field.age=fieldEnd
  fx.update(undefined,false,low,false)
  expect(root.children.every(c=>!c.visible)).toBe(true)
 }
 fx.dispose();noise.dispose()
 expect(root.children).toHaveLength(0)
})
