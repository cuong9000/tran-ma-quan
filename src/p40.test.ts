import * as T from 'three'
import {expect,test} from 'vitest'
import {Game} from './game'
import {immortalHead} from './immortalHead'
import {createGuardian,limitThreats,retaliation,vitality} from './guardianCombat'
import {rankLod} from './rankLod'

test('portrait and combat keep the same face landmarks and valid ear islands',()=>{
 const near=immortalHead(true),far=immortalHead(false)
 expect(far.index!.count).toBeLessThan(near.index!.count/2)
 for(const geo of [near,far]){
  const {position,uv,normal}=geo.attributes
  expect(uv.count).toBe(position.count)
  expect(normal.array.every(Number.isFinite)).toBe(true)
  expect(uv.array.every(v=>v>=0&&v<=1)).toBe(true)
  expect(Math.max(...geo.index!.array)).toBeLessThan(position.count)
  geo.computeBoundingBox()
  expect(geo.boundingBox!.max.x).toBeGreaterThan(.20)
  expect(geo.boundingBox!.max.z).toBeGreaterThan(.19)
  expect(geo.boundingBox!.min.z).toBeLessThan(-.19)
  geo.dispose()
 }
 expect(near.boundingBox!.max.distanceTo(far.boundingBox!.max)).toBeLessThan(.009)
})

test('compact rigid ranks retain full resolution up close, with hysteresis and intact weak points',()=>{
 const lod=rankLod(true),detail=rankLod(),source=new T.SphereGeometry(1,96,64)
 const m=new T.Mesh(source),proxy=lod.select(m,55)
 expect(detail.select(m,55)).toBe(source)
 expect(proxy.index!.count).toBeLessThan(detail.select(m,20).index!.count)
 expect(lod.select(m,75)).toBe(proxy)
 expect(lod.select(m,85)).toBe(source)
 expect(lod.select(m,75)).toBe(source)
 m.name='weak'
 expect(lod.select(m,3)).toBe(source)
 m.name='body';m.morphTargetInfluences=[0]
 expect(lod.select(m,3)).toBe(source)
 expect(m.geometry).toBe(source)
 let disposed=0
 proxy.addEventListener('dispose',()=>disposed++)
 lod.dispose();detail.dispose()
 expect(disposed).toBe(1)
 source.dispose()
})

function encounter(id:'immortal'|'turtle',kind:'melee'|'air'|'shot'|'boss'){
 const g=new Game()
 g.startCampaign('mountain',39);g.next();g.update(8)
 const s=createGuardian(id,1)
 const e=g.enemies.find(e=>e.hp>0&&!e.hidden&&!e.launch&&!e.reserve&&!e.arrival)!
 g.enemies=[e]
 e.x=s.position.x;e.z=s.position.z
 e.def={...e.def,isBoss:kind==='boss'}
 s.threats.push({...s.position,uid:e.uid,kind,left:.01,damage:100,period:1})
 s.scan=10
 const tick=()=>{
  let reflected=0
  s.threats[0].left=.01
  retaliation(g,s,.02,'attack',(_,v,n)=>{expect(v).toBe(e);reflected+=n})
  return reflected
 }
 return {tick,s}
}
test.each(['shot','air','melee'] as const)('immortal dodges %s but the four-second cooldown survives save and restore',kind=>{
 const {tick,s}=encounter('immortal',kind)
 expect(limitThreats(s,'attack')).toBe(3)
 expect(limitThreats(s,'focus')).toBe(3)
 tick()
 expect(s.hp).toBe(s.maxHp)
 const snapshot=vitality(s)
 expect(snapshot.blinkAt).toBe(1)
 Object.assign(s,createGuardian('immortal',4.9),snapshot,{threats:s.threats,scan:10})
 tick()
 expect(s.hp).toBe(s.maxHp-85)
 s.age=5
 tick()
 expect(s.hp).toBe(s.maxHp-85)
 expect(s.blinkAt).toBe(5)
})
test('immortal cannot dodge a boss hit',()=>{
 const {s,tick}=encounter('immortal','boss')
 tick()
 expect(s.hp).toBe(s.maxHp-85)
 expect(s.blinkAt).toBe(-10)
})
test('turtle counter peaks only during the five seconds of Kim Cang',()=>{
 const {tick,s}=encounter('turtle','melee')
 expect(tick()).toBe(15)
 s.hp=1360
 expect(tick()).toBe(25)
 s.age+=4.9
 expect(tick()).toBe(25)
 s.age=6
 expect(tick()).toBe(15)
 expect(encounter('turtle','shot').tick()).toBe(0)
})
