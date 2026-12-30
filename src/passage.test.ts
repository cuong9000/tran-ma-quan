import {describe,it,expect} from 'vitest'
import * as T from 'three'
import {flightFrame,showScenery} from './passage'
import {arrivalFlight} from './arrivalFlight'
import {atlasCamera} from './atlasCamera'
import {sites} from './atlasLand'
import {camera as cfg} from '../tran-ma-quan-spec/specs/battlefield-hai-long-quan.json'

describe('P57 map departure and arrival',()=>{
 it.each([true,false])('covers the cut and lands once from close=%s',close=>{
  const start=flightFrame(0,close)
  expect(start.veil).toBe(0)
  expect(start.progress).toBe(0)
  let prev=start,cuts=0
  for(let i=1;i<=400;i++){
   const next=flightFrame(i/100,close)
   expect(next.progress).toBeGreaterThanOrEqual(prev.progress)
   if(next.field!==prev.field){
    expect(next.veil).toBe(1)
    expect(prev.veil).toBe(1)
    cuts++
   }
   if(next.title===1)expect(next.field).toBe(true)
   prev=next
  }
  expect(cuts).toBe(1)
  expect(prev).toMatchObject({progress:1,landing:1,veil:0,title:0})
 })
 it.each([[1366,768],[390,844]])('departs from the current shot and centres the gate for %i by %i',(w,h)=>{
  const frame={left:w*.02,top:54,width:w*.69,height:h*.73}
  const map=atlasCamera()
  for(const [index,[x,z]] of sites.entries()){
   map.reset()
   map.update(w,h,frame,index,false,0,false)
   map.update(w,h,frame,index,true,.45,false)
   const start=map.camera.position.clone(),projection=map.camera.projectionMatrix.clone()
   map.update(w,h,frame,index,true,0,false,0)
   expect(map.camera.position.distanceTo(start)).toBeLessThan(.00001)
   expect(map.camera.projectionMatrix.equals(projection)).toBe(true)
   for(let i=1;i<=90;i++){
    map.update(w,h,frame,index,true,0,false,i/90)
    expect(map.camera.position.y).toBeGreaterThan(1.4)
    expect(map.camera.position.toArray().every(Number.isFinite)).toBe(true)
   }
   const gate=new T.Vector3(x,map.pose.y,z).project(map.camera)
   expect(gate.x).toBeCloseTo(0)
   expect(gate.y).toBeCloseTo(0)
   expect(map.focus[index]).toBe(1)
   map.reset()
   map.update(w,h,frame,index,false,0,false,0)
   const normal=atlasCamera()
   normal.update(w,h,frame,index,false,0,true)
   expect(map.camera.position.distanceTo(normal.camera.position)).toBeLessThan(.00001)
  }
 })
 it('respects the old coastal causeway instead of raising the player to the beach',()=>{
  const camera=new T.PerspectiveCamera(50,16/9)
  arrivalFlight('coast',false)(1,camera)
  expect(camera.position.toArray()).toEqual([0,7,0])
  expect(camera.fov).toBe(cfg.defaultFov)
 })
 it('masks the last battle for one draw and restores visibility even on a failed render',()=>{
  const scene=new T.Scene()
  const [sun,cliff,portal,gun,troops,hidden]=Array.from({length:6},()=>new T.Group())
  hidden.visible=false
  scene.add(sun,cliff,portal,gun,troops,hidden)
  expect(()=>showScenery(scene,new Set([sun,cliff]),[portal],()=>{
   expect(scene.children.filter(item=>item.visible)).toEqual([sun,cliff,portal])
   throw Error('webgl')
  })).toThrow('webgl')
  expect(scene.children.filter(item=>item.visible)).toEqual([sun,cliff,portal,gun,troops])
 })
})
