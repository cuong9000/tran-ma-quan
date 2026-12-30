import * as T from 'three'
import {describe,expect,it} from 'vitest'
import {arrivalFlight} from './arrivalFlight'
import {passLens,passPitch} from './guardianFormation'
import {beachEye} from './shore'
import type {Campaign} from './campaigns'

// A visible world-space point on each of the five real field relics.
const relics:Record<Campaign,T.Vector3>={
 coast:new T.Vector3(33.1,2.1,-41),
 mountain:new T.Vector3(-28.6,9,-39),
 grove:new T.Vector3(14.92,6,-23),
 heaven:new T.Vector3(-21.7,7,-39),
 abyss:new T.Vector3(11.83,4,-18.9)
}

describe('P57 battlefield approach',()=>{
 it.each(Object.keys(relics) as Campaign[])('%s flies forward, clears the wall and settles on the battle sightline',zone=>{
  const fly=arrivalFlight(zone)
  const height=zone==='coast'?beachEye:7
  for(const aspect of [844/390,16/9,390/844]){
   const camera=new T.PerspectiveCamera(45,aspect,.05,550)
   fly(-1,camera)
   const initial=camera.matrixWorld.clone()
   const previous=camera.position.clone(),orientation=camera.quaternion.clone()
   for(let i=1;i<=90;i++){
    fly(i/90,camera)
    const step=camera.position.clone().sub(previous)
    expect(step.dot(camera.getWorldDirection(new T.Vector3()))).toBeGreaterThan(0)
    expect(camera.position.y).toBeGreaterThanOrEqual(height)
    expect(step.y).toBeLessThan(0)
    expect(step.z).toBeLessThan(0)
    expect(orientation.angleTo(camera.quaternion)).toBeLessThan(.04)
    if(i===27){
     const p=relics[zone].clone().project(camera)
     expect(Math.abs(p.x)).toBeLessThan(.9)
     expect(Math.abs(p.y)).toBeLessThan(.65)
     expect(Math.abs(p.z)).toBeLessThan(1)
    }
    previous.copy(camera.position)
    orientation.copy(camera.quaternion)
   }
   expect(camera.position.toArray()).toEqual([0,height,0])
   const forward=camera.getWorldDirection(new T.Vector3())
   expect(forward.x).toBeCloseTo(0)
   expect(T.MathUtils.radToDeg(Math.asin(forward.y))).toBeCloseTo(passPitch[zone])
   expect(camera.fov).toBeCloseTo(aspect>1?passLens[zone]:96)
   const end=camera.matrixWorld.clone()
   fly(1.2,camera)
   expect(camera.matrixWorld.equals(end)).toBe(true)
   fly(0,camera)
   expect(camera.matrixWorld.equals(initial)).toBe(true)
  }
 })
})
