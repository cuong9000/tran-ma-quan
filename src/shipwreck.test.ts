import {expect,test} from 'vitest'
import * as T from 'three'
import {Game,frostDuration,type Enemy} from './game'
import {pose,Departures} from './actors'
import {marine} from './marines'
import {rider} from './rider'
import {junk} from './junk'
import {centre} from './cannon'
import {gangway,rampTip,shoreDepth,sandHeight,waterLevel} from './shore'
import {shipwreckFx} from './shipwreck'
import {replay,start,impact,end} from '../ops/shipwreckReplay'

function landing(seconds=12.1,damageAtSea=false){
 const g=new Game()
 g.startPass('coast')
 g.next()
 const hull=g.enemies.find(e=>e.landing&&e.track===0)!
 if(damageAtSea){
  g.hit(hull,1,false)
  g.update(2)
  g.hit(hull,1,false)
  seconds-=2
 }
 g.update(seconds)
 const pair=g.enemies.filter(e=>e.beach&&Math.abs(e.track)<2&&e.z< -rampTip)
 return {g,hull,pair}
}
function sink(g:Game,hull:Enemy){
 while(hull.hp)g.hit(hull,2,true)
}
function effects(){
 const root=new T.Group(),sheets:number[][]=[]
 const fx=shipwreckFx(root,(...data)=>sheets.push(data))
 const batch=root.children[0] as T.InstancedMesh
 return {fx,root,batch,sheets}
}

test('a cannon destroys the ramp, the surviving pair jumps from its actual height and wades ashore',()=>{
 // Far enough down the ramp to have cleared the six-metre splash radius.
 const {g,hull,pair}=landing(12.24,true)
 expect(pair.length).toBe(2)
 const original=pair.map(e=>e.y)
 const denied=hull.landing!.remaining
 const model=junk(true,true)
 model.userData.enemy=hull
 const recycled:T.Group[]=[]
 const departures=new Departures(m=>recycled.push(m))
 let calls=0
 g.onSink=e=>{
  calls++
  expect(e).toBe(hull)
  expect(e.hp).toBe(0)
  pose(model,e,false)
  departures.retire(model,e.uid,0,true)
 }
 g.detonate(centre(hull),hull)
 expect([calls,g.kills,g.intercepted,denied]).toEqual([1,1,6,6])
 expect(pair.map(e=>e.y)).toEqual(original)
 expect(pair.every(e=>e.plunge&&e.hp>0)).toBe(true)
 expect(g.enemies.filter(e=>e.plunge)).toEqual(pair)
 g.update(.15)
 const man=pair[0],rig=marine(man.id==='archer')
 expect(man.y).toBeCloseTo(original[0]+1.8*.15-11*.15**2,4)
 pose(rig,man,false)
 expect(rig.getObjectByName('legL')!.rotation.x).toBeCloseTo(.52)
 const {fx,sheets}=effects()
 g.update(.45)
 fx.update(.6,g.enemies,.6,0,false)
 const splash=sheets.filter(a=>a[6]===3)
 expect(splash.length).toBe(6)
 expect(splash.some(a=>a[0]===man.plunge!.x)).toBe(true)
 expect(man.y).toBeLessThan(0)
 expect(man.y).toBeGreaterThanOrEqual(-gangway.wade)
 g.update(2)
 departures.update(2.6,false)
 expect(recycled).toEqual([model])
 for(const e of pair){
  expect(e.plunge).toBeUndefined()
  expect(e.z).toBeGreaterThan(-shoreDepth)
  expect(e.y).toBeCloseTo(sandHeight(e.z))
 }
 expect(g.enemies.filter(e=>e.beach&&Math.abs(e.track)<2)).toHaveLength(2)
 fx.dispose()
})

test('only survivors of the naval blast jump, a wounded guard counts as a kill and not denied cargo',()=>{
 const {g,hull,pair}=landing(12.04,true)
 expect(pair).toHaveLength(2)
 const [wounded,survivor]=pair
 g.hit(wounded,0,false)
 g.hit(wounded,0,false)
 expect(g.kills).toBe(0)
 const hit=g.detonate(centre(hull),hull)
 expect([hit.kills,g.kills,g.intercepted]).toEqual([2,2,6])
 expect(wounded.hp).toBe(0)
 expect(survivor.hp).toBeLessThan(survivor.maxHp)
 expect(g.enemies.filter(e=>e.plunge)).toEqual([survivor])
 g.update(3)
 expect(g.enemies.every(e=>!e.plunge)).toBe(true)
})

test('ice and pause stop a jump, including the last pair on an empty ship',()=>{
 const {g,hull,pair}=landing(14.3)
 expect(pair).toHaveLength(2)
 expect(hull.landing!.remaining).toBe(0)
 sink(g,hull)
 expect(g.intercepted).toBe(0)
 const man=pair[0]
 const state=()=>[man.y,man.z,man.plunge?.velocity,man.age]
 g.update(.1)
 expect(man.plunge).toBeDefined()
 expect(g.skill(0)).toBe(true)
 const before=state()
 g.pause();g.update(3)
 expect(state()).toEqual(before)
 g.resume();g.update(frostDuration)
 expect(state()).toEqual(before)
 g.update(2)
 expect(man.plunge).toBeUndefined()
 expect(man.z).toBeGreaterThan(-shoreDepth)
})

test('a blast between ships notifies both sinks just once and skips retreating intact ships',()=>{
 const {g,hull}=landing(0)
 const left=g.enemies.find(e=>e.landing&&e.track===-1)!
 const sunk:number[]=[]
 g.onSink=e=>sunk.push(e.uid)
 for(const e of [hull,left]){
  g.hit(e,1,false)
  g.hit(e,1,false)
 }
 g.detonate({lane:'sea',x:-5.5,y:0,z:-81})
 expect(sunk.sort()).toEqual([hull.uid,left.uid].sort())
 expect(g.intercepted).toBe(16)
 g.update(26)
 expect(sunk).toHaveLength(2)
})

test('the sink listener survives entering a new campaign and a mounted pair clears the broken ramp',()=>{
 const g=new Game()
 let count=0
 g.onSink=()=>count++
 for(let n=1;n<=2;n++){
  g.startPass('coast')
  g.wave=3
  g.next()
  g.update(4.1)
  const hull=g.enemies.find(e=>e.landing&&e.track===0)!
  const horse=g.enemies.find(e=>e.beach&&e.id==='cavalry'&&Math.abs(e.track)<2)!
  sink(g,hull)
  expect(count).toBe(n)
  expect(horse.plunge?.velocity).toBe(1.2)
  const model=rider()
  g.update(.13)
  pose(model,horse,false)
  const tucked=model.children[1].children[0].rotation.x
  pose(model,horse,true)
  expect(model.children[1].children[0].rotation.x).not.toBeCloseTo(tucked)
  g.update(2)
  expect(horse.plunge).toBeUndefined()
  expect(horse.z).toBeGreaterThan(-shoreDepth)
 }
})

test('burning hulls show damage at half health, with a quiet deck during frost',()=>{
 const {hull}=landing(0)
 const {fx,sheets}=effects()
 const update=()=>fx.update(0,[hull],4,0,false)
 hull.hp=hull.maxHp/2+1
 update()
 expect(sheets).toHaveLength(0)
 hull.hp--
 update()
 expect(sheets.some(a=>a[6]===1)).toBe(true)
 expect(sheets.some(a=>a[6]===0)).toBe(true)
 expect(sheets.every(a=>Math.abs(a[0]-hull.x)>1)).toBe(true)
 sheets.length=0
 hull.frozen=1
 update()
 expect(sheets).toHaveLength(0)
 fx.dispose()
})

test('timber follows the swell after the hull vanishes and never follows a reused enemy',()=>{
 const {hull}=landing()
 const {fx,root,batch,sheets}=effects()
 fx.sink(hull)
 hull.x=90;hull.z=-5
 fx.update(.92,[],.92,0,false)
 expect(sheets.some(a=>a[6]===3)).toBe(true)
 expect(fx.count).toBe(10)
 fx.update(2,[],2.92,1,false)
 const atRest=batch.instanceMatrix.array.slice()
 const m=new T.Matrix4(),point=new T.Vector3()
 for(let i=0;i<batch.count;i++){
  batch.getMatrixAt(i,m)
  point.setFromMatrixPosition(m)
  expect(Math.abs(point.x)).toBeLessThan(9)
  expect(point.z).toBeLessThan(-shoreDepth)
  expect(point.y).toBeCloseTo(waterLevel(point.x,point.z,2.92,1)+.055,4)
 }
 fx.update(0,[],2.92,1,false)
 expect(batch.instanceMatrix.array).toEqual(atRest)
 fx.update(4.1,[],7.02,1,false)
 expect(fx.count).toBe(0)
 expect(batch.visible).toBe(false)
 fx.dispose()
 expect(root.children).toHaveLength(0)
})

test('a fleet-wide attack has bounded debris and resets cleanly on both detail levels',()=>{
 const {hull}=landing()
 for(const low of [true,false]){
  const {fx,batch,sheets}=effects()
  for(let i=0;i<50;i++)fx.sink(hull)
  fx.update(1,[],1,0,low)
  expect(batch.count).toBe(low?72:120)
  expect(batch.count).toBeLessThanOrEqual(batch.instanceMatrix.count)
  expect(batch.instanceMatrix.array.every(Number.isFinite)).toBe(true)
  expect(sheets.every(a=>a.every(Number.isFinite))).toBe(true)
  fx.clear()
  fx.update(0,[],0,0,low)
  expect(batch.visible).toBe(false)
  expect(fx.count).toBe(0)
  fx.dispose()
 }
})

test('offline replay frames the broken plank and first pair at both aspect ratios, including replay',()=>{
 const scene=new T.Scene(),layer=new T.Group()
 const clip=replay(scene,layer,{uDepth:{value:null},uHasDepth:{value:0},uNear:{value:.05},uFar:{value:550},uScreen:{value:new T.Vector2(1280,720)}})
 for(const aspect of [16/9,390/844]){
  const low=aspect<1
  const step=(dt:number)=>clip.frame(dt,aspect,low)
  clip.reset()
  step(0)
  expect(clip.time).toBe(start)
  expect(clip.wood).toBe(0)
  let airborne=0,foam=0,peak=0
  const projected=new T.Vector3()
  for(let n=0;n<120&&clip.time<end;n++){
   const army=step(.085)
   if(clip.time<impact)expect(army.filter(e=>e.landing).length).toBe(5)
   for(const e of army){
    if(!e.plunge)continue
    projected.set(e.x,e.y+1,e.z).project(clip.camera)
    expect(Math.abs(projected.x)).toBeLessThan(.94)
    expect(Math.abs(projected.y)).toBeLessThan(.84)
    expect(Math.abs(projected.z)).toBeLessThan(1)
    if(e.plunge.landed===undefined)airborne++
    else foam++
   }
   peak=Math.max(peak,clip.wood)
  }
  expect(clip.time).toBe(end)
  expect(airborne).toBeGreaterThan(5)
  expect(foam).toBeGreaterThan(6)
  expect(peak).toBe(low?6:10)
  expect(clip.wood).toBe(0)
 }
})
