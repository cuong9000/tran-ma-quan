import {expect,test} from 'vitest'
import * as T from 'three'
import {Game,frostDuration} from './game'
import {frostFx} from './frostFx'
import type {Campaign} from './campaigns'

function start(region:Campaign='mountain'){
 const g=new Game()
 g.start(region,true)
 g.next(500)
 return g
}

test.each(['mountain','coast','heaven','grove','abyss'] as const)('%s freezes the living army, not subsequent arrivals',region=>{
 const g=start(region)
 const locked=g.enemies.filter(e=>!e.hidden)
 const initial=new Set(locked.map(e=>e.uid))
 const snapshot=()=>locked.map(e=>[e.uid,e.x,e.y,e.z,e.age,e.attack])
 const before=snapshot()
 expect(g.skill(0,()=>false)).toBe(true)
 expect(g.frost).toEqual({age:0,locked:locked.length,broken:0})
 expect(locked.every(e=>e.frozen===4)).toBe(true)
 expect(g.mana).toBe(65)
 expect(g.cooldowns[0]).toBe(18)
 expect(g.skill(0)).toBe(false)
 g.update(1.373)
 g.pause();g.update(10)
 expect(g.frost!.age).toBeCloseTo(1.373)
 g.resume();g.update(2.627)
 expect(g.frost).toBeUndefined()
 expect(locked.every(e=>e.frozen===0)).toBe(true)
 expect(snapshot()).toEqual(before)
 const newcomers=g.enemies.filter(e=>!initial.has(e.uid))
 if(region!=='mountain')expect(newcomers.length).toBeGreaterThan(0)
 expect(newcomers.every(e=>!e.frozen)).toBe(true)
 g.update(.1)
 expect(snapshot()).not.toEqual(before)
})

test('hidden enemies are excluded and insufficient mana never consumes a cast',()=>{
 const g=start('grove')
 const hidden=g.enemies[0]
 hidden.hidden=true
 const count=g.enemies.filter(e=>!e.hidden).length
 g.mana=34
 expect(g.skill(0)).toBe(false)
 expect(g.cooldowns[0]).toBe(0)
 expect(g.frost).toBeUndefined()
 g.mana=35
 expect(g.skill(0)).toBe(true)
 expect(hidden.frozen).toBe(0)
 expect(g.frost!.locked).toBe(count)
})

test('weapon and spell kills break each prison once, ordinary hits and natural thaw never do',()=>{
 const g=start('grove')
 const [victim,survivor]=g.enemies.filter(e=>!e.hidden)
 victim.hp=1;survivor.hp=500
 const broken:number[]=[]
 g.onShatter=e=>broken.push(e.uid)
 g.skill(0)
 g.hit(survivor,0,false)
 expect(broken).toHaveLength(0)
 g.hit(victim,0,false)
 g.hit(victim,0,false)
 expect(broken).toEqual([victim.uid])
 const next=g.enemies.find(e=>e!==survivor&&!e.hidden)!
 const id=next.uid
 next.hp=1
 g.skill(1,e=>e===next)
 g.update(.35)
 expect(broken).toEqual([victim.uid,id])
 expect(g.frost!.broken).toBe(2)
 g.update(4)
 survivor.hp=1
 g.hit(survivor,0,false)
 expect(broken).toHaveLength(2)
})

test('a shatter on the last kill stops the storm, retry keeps the callback but no cast',()=>{
 const g=start('grove')
 let calls=0
 g.onShatter=()=>calls++
 const e=g.enemies.find(t=>!t.hidden)!
 g.kills=g.quota-1
 e.hp=1
 g.skill(0);g.skill(1,t=>t===e)
 g.update(1)
 expect(g.state).toBe('victory')
 expect(g.frost).toBeUndefined()
 expect(g.storm).toBeUndefined()
 expect(calls).toBe(1)
 g.start('grove',true);g.next()
 expect(g.frost).toBeUndefined()
 expect(g.cooldowns[0]).toBe(0)
 const fresh=g.enemies.find(t=>!t.hidden)!
 fresh.hp=1
 g.skill(0);g.hit(fresh,0,false)
 expect(calls).toBe(2)
})

test('the ten-wave campaign keeps its old freeze without spawning assault FX',()=>{
 const g=new Game()
 g.start('grove');g.next()
 const e=g.enemies.find(t=>!t.hidden)!
 const shatters:number[]=[]
 g.onShatter=t=>shatters.push(t.uid)
 expect(g.skill(0)).toBe(true)
 expect(g.frost).toBeUndefined()
 expect(e.frozen).toBe(4)
 e.hp=1;g.hit(e,0,false)
 expect(shatters).toHaveLength(0)
})

test('a large frame ends frost precisely at the four second boundary',()=>{
 const g=start('grove')
 const enemy=g.enemies.find(e=>!e.hidden&&!e.reserve)!
 g.skill(0)
 g.update(3.986)
 expect(enemy.frozen).toBeCloseTo(.014)
 g.update(.04)
 expect(enemy.age).toBeCloseTo(.026)
 expect(g.frost).toBeUndefined()
})

test('blizzard uses fixed pools, is stable at dt 0 and cannot alias newly spawned enemies',()=>{
 const g=start()
 const root=new T.Group(),cam=new T.PerspectiveCamera(51,16/9,.05,550)
 cam.position.y=7
 cam.updateMatrixWorld()
 const ice=frostFx(root,{uDepth:{value:null},uScreen:{value:new T.Vector2(1280,720)},
  uHasDepth:{value:0},uNear:{value:.05},uFar:{value:550}},new T.Texture())
 const count=root.children.length
 g.skill(0)
 for(const low of [false,true]){
  g.frost!.age=.85
  const frame=(dt=0,clear=false)=>ice.update(dt,g.frost,g.enemies,cam,low,clear)
  frame()
  expect(ice.shells).toBeGreaterThan(0)
  expect(ice.flakes).toBeGreaterThan(0)
  for(let i=0;i<100;i++)ice.shatter(g.enemies[i])
  frame(.12)
  const shards=root.getObjectByName('frost-shards') as T.InstancedMesh
  const positions=shards.instanceMatrix.array.slice()
  expect(ice.fragments).toBeGreaterThan(0)
  g.enemies[88].x+=10
  frame()
  expect(shards.instanceMatrix.array).toEqual(positions)
  for(const m of root.children)if(m instanceof T.InstancedMesh){
   expect(m.count).toBeLessThanOrEqual(m.instanceMatrix.count)
   expect(m.instanceMatrix.array.every(Number.isFinite)).toBe(true)
  }
  g.frost!.age=frostDuration-.01;frame(1)
  expect(ice.fragments).toBe(0)
  frame(0,true)
  expect(root.children.every(m=>!m.visible)).toBe(true)
  expect(root.children.length).toBe(count)
 }
 ice.dispose()
 expect(root.children.length).toBe(0)
})
