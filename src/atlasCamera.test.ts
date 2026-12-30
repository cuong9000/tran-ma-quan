import {describe,it,expect} from 'vitest'
import {Vector3} from 'three'
import {atlasCamera} from './atlasCamera'
import {sites} from './atlasLand'

describe('P56 chart camera',()=>{
 it.each([[1366,768,937,656],[844,390,565,339],[568,320,351,269],[390,844,374,560],[320,568,307,290]])(
  'frames all sites and centres close views inside the free space at %i × %i',(width,height,w,h)=>{
   const f=atlasCamera(),frame={width:w,height:h,left:width*.02,top:height*.09}
   const project=(x:number,y:number,z:number)=>{
    const p=new Vector3(x,y,z).project(f.camera)
    return [((1+p.x)*width*.5-frame.left)/w,((1-p.y)*height*.5-frame.top)/h]
   }
   expect(f.update(width,height,frame,1,false,0,false)).toBe(true)
   sites.forEach(([x,z])=>{
    for(const [y,d] of [[.56,2],[4.76,0]]){
     const point=project(x,y,z*f.pose.stretch+d)
     for(const value of point){expect(value).toBeGreaterThan(0);expect(value).toBeLessThan(1)}
    }
   })
   sites.forEach(([x,z],i)=>{
    expect(f.update(width,height,frame,i,true,0,true)).toBe(true)
    expect(f.focus[i]).toBe(1)
    const [u,v]=project(x,f.pose.y,z)
    expect(u).toBeCloseTo(.5,7);expect(v).toBeCloseTo(.5,7)
    expect(project(x,4.76,z)[1]).toBeGreaterThan(.06)
    expect(project(x,.56,z+2)[1]).toBeLessThan(.9)
   })
  })
 it('can interrupt a cross-map flight without jumping and reset on reentry',()=>{
  const f=atlasCamera(),frame={width:860,height:612,left:20,top:61}
  const fly=(i:number,t:number)=>f.update(1280,720,frame,i,i>=0,t,false)
  fly(-1,0)
  expect(fly(0,.42)).toBe(false)
  expect(f.focus[0]).toBeGreaterThan(0)
  expect(fly(0,1)).toBe(true)
  expect(fly(4,.62)).toBe(false)
  const previous=f.camera.position.clone()
  expect(fly(3,0)).toBe(false)
  expect(previous.distanceTo(f.camera.position)).toBeLessThan(1e-7)
  expect(fly(3,1.4)).toBe(true)
  expect(f.focus).toEqual([0,0,0,1,0])
  f.reset()
  expect(fly(-1,0)).toBe(true)
  expect(f.focus).toEqual([0,0,0,0,0])
 })
})
