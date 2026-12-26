import {expect,test} from 'vitest'
import * as T from 'three'
import {Game} from './game'
import {spindrift,hullDrive} from './spindrift'
import {shipwreckFx} from './shipwreck'
import {beachEye,sandHeight} from './shore'

function landing(wave=1){
 const g=new Game()
 g.startPass('coast')
 g.wave=wave
 g.next()
 return g
}

test('the foam fan follows the direction of travel and stops at the escort anchorage',()=>{
 const scene=new T.Scene(),spray=spindrift(scene)
 const batch=scene.getObjectByName('spindrift') as T.Mesh<T.InstancedBufferGeometry>
 const g=landing()
 g.update(9)
 const e=g.enemies.find(e=>e.landing&&e.track===0)!
 const escort=g.enemies.find(e=>e.id==='light_warship'&&!e.reserve)!
 const {geometry}=batch
 const z=()=>geometry.attributes.origin.getZ(0)-e.z
 expect(hullDrive(e)).toBe(1)
 spray([e],false)
 expect(z()).toBeGreaterThan(0)
 expect(geometry.instanceCount).toBe(74)
 e.landing!.phase='withdraw'
 spray([e],false,true)
 expect(geometry.instanceCount).toBe(37)
 expect(z()).toBeLessThan(0)
 expect(geometry.attributes.origin.itemSize+geometry.attributes.shape.itemSize).toBe(7)
 escort.z=-49
 spray([escort],false)
 expect(batch.visible).toBe(false)
 spray([e],true)
 expect(geometry.instanceCount).toBe(0)
})

test('wet tracks preserve the step locations on pause and fade away after all troops leave',()=>{
 for(const low of [true,false]){
  const root=new T.Group(),fx=shipwreckFx(root,()=>{})
  const batch=root.getObjectByName('landing-tracks') as T.Mesh<T.InstancedBufferGeometry>
  const {geometry}=batch,marks=geometry.attributes.mark
  const g=landing(3)
  for(let n=0;n<9*30;n++){
   g.update(1/30)
   fx.update(1/30,g.enemies,n/30,0,low)
  }
  expect(batch.visible).toBe(true)
  expect(geometry.instanceCount).toBeGreaterThan(50)
  expect(geometry.instanceCount).toBeLessThanOrEqual(low?160:512)
  const shape=new Set<boolean>()
  for(let i=0;i<geometry.instanceCount;i++){
   expect(marks.getY(i)).toBeGreaterThan(-34)
   shape.add(marks.getZ(i)>3)
  }
  expect(shape.size).toBe(2)
  const snapshot=marks.array.slice()
  fx.update(0,g.enemies,9,0,low)
  expect(marks.array).toEqual(snapshot)
  fx.update(5,[],14,0,low)
  expect(batch.visible).toBe(false)
  expect(geometry.instanceCount).toBe(0)
  fx.dispose()
  expect(root.children).toHaveLength(0)
 }
})

test('glowing spars stop burning before sinking and low detail avoids extra reflections',()=>{
 const g=landing()
 const hull=g.enemies.find(e=>e.landing)!
 for(const low of [false,true]){
  const fire:number[][]=[],glow:number[][]=[]
  const fx=shipwreckFx(new T.Group(),(...p)=>fire.push(p),(...p)=>glow.push(p))
  fx.sink(hull)
  fx.update(1.64,[],1.64,1,low)
  expect(fire.some(s=>s[6]===1&&s[9]>0)).toBe(true)
  expect(glow.some(s=>s[6]===5&&s[9]>0)).toBe(!low)
  glow.length=fire.length=0
  fx.update(3.06,[],4.7,1,low)
  expect(glow.length+fire.length).toBe(0)
  expect(fx.count).toBeGreaterThan(0)
  fx.clear()
  expect(fx.count).toBe(0)
  fx.dispose()
 }
})

test('the causeway lanes and beach landing remain in sight at standard and zoomed FOV',()=>{
 const camera=new T.PerspectiveCamera(65,16/9,.05,550)
 const point=new T.Vector3()
 for(const fov of [65,45]){
  camera.fov=fov
  camera.updateProjectionMatrix()
  camera.position.set(0,7,0)
  camera.lookAt(0,7,-1)
  camera.updateMatrixWorld()
  for(const [x,y] of [[-.4,1],[.38,0]])for(const d of [24,42,80]){
   point.set(x*d,y,-d).project(camera)
   expect(Math.max(Math.abs(point.x),Math.abs(point.y))).toBeLessThan(1)
  }
  camera.position.set(0,beachEye,0)
  camera.lookAt(0,0,-34)
  camera.updateMatrixWorld()
  for(const x of [-22,0,22])for(const z of [-34,-45]){
   point.set(x,sandHeight(z),z).project(camera)
   expect(Math.max(Math.abs(point.x),Math.abs(point.y))).toBeLessThan(1)
  }
 }
})
