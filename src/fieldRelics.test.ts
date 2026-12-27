import {test,expect} from 'vitest'
import * as T from 'three'
import {fieldRelics} from './fieldRelics'
import type {Campaign} from './campaigns'

const frames:[Campaign,number,number][]=[
 ['mountain',49,0],['coast',62,-31.5],['grove',51,-4.6],['heaven',55,10],['abyss',52,-5]
]

test.each(frames)('%s · three batches outside the sightline, scaled down on mobile', (zone,fov,pitch)=>{
 const scene=new T.Scene(),kit=fieldRelics(scene)
 const camera=new T.PerspectiveCamera(fov,16/9,.05,520)
 camera.rotation.x=T.MathUtils.degToRad(pitch)
 camera.position.y=zone==='coast'?19.5:7
 camera.updateMatrixWorld()
 const p=new T.Vector3()
 let disposed=0,limit=20000
 for(const low of [false,true]){
  kit.update(zone,2,true,low,false)
  expect(scene.children).toHaveLength(1)
  const model=scene.children[0]
  expect(model.children).toHaveLength(3)
  let triangles=0,inward=1,visible=0
  model.updateMatrixWorld()
  for(const group of model.children){
   const geo=(group as T.Mesh).geometry
   geo.addEventListener('dispose',()=>disposed++)
   for(const attr of Object.values(geo.attributes))expect(attr.array.every(Number.isFinite)).toBe(true)
   triangles+=geo.index!.count/3
   const pos=geo.attributes.position
   for(let i=0;i<pos.count;i++){
    p.fromBufferAttribute(pos,i).applyMatrix4(group.matrixWorld).project(camera)
    inward=Math.min(inward,Math.abs(p.x))
    if(Math.abs(p.x)<.99&&Math.abs(p.y)<.9)visible++
   }
  }
  expect(visible).toBeGreaterThan(400)
  expect(inward).toBeGreaterThan(zone==='heaven'?.39:.52)
  expect(triangles).toBeLessThanOrEqual(limit)
  limit=triangles
  kit.update(zone,3,false,low,true)
  expect(model.visible).toBe(false)
  kit.update(zone,4,true,low,true)
  expect(model.visible).toBe(true)
  expect(scene.children[0]).toBe(model)
  expect(model.position.y).toBe(0)
 }
 kit.dispose()
 expect(disposed).toBe(6)
 expect(scene.children).toHaveLength(0)
})

test('switching regions releases the previous meshes and freezes lights in reduced motion',()=>{
 const scene=new T.Scene(),kit=fieldRelics(scene)
 kit.update('heaven',1,true,false,false)
 const temple=scene.children[0]
 expect(temple.position.y).not.toBe(0)
 kit.update('coast',3,true,false,true)
 expect(temple.parent).toBeNull()
 const tower=scene.children[0],lamp=tower.getObjectByName('energy') as T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>
 const frozen=lamp.material.color.clone()
 kit.update('coast',24,true,false,true)
 expect(lamp.material.color).toEqual(frozen)
 kit.dispose()
})
