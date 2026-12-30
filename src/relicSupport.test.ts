import {expect,test} from 'vitest'
import * as T from 'three'
import {cards} from './progression'
import {supportRelic} from './relicSupport'

for(const id of [3,4,5])test(cards[id].name+' stays inside the frame through its cycle',()=>{
 const {root,update}=supportRelic(id)
 expect(root.name).toBe(cards[id].name)
 const meshes:T.Mesh<T.BufferGeometry,T.Material>[]=[]
 root.traverse(o=>{if(o instanceof T.Mesh)meshes.push(o)})
 const triangles=meshes.reduce((n,m)=>n+m.geometry.index!.count/3,0)
 expect(triangles).toBeLessThan(18000)
 expect(meshes.length).toBeLessThanOrEqual(14)
 for(const mesh of meshes){
  expect(mesh.geometry.attributes.normal.array.every(Number.isFinite)).toBe(true)
 }
 const pose=(t:number,pulse:number)=>{
  update(t,pulse)
  root.updateMatrixWorld(true)
  return meshes.flatMap(m=>m.matrixWorld.elements.slice())
 }
 const start=pose(0,0)
 expect(pose(.73,1)).not.toEqual(start)
 const limits=new T.Box3()
 for(let i=0;i<45;i++){
  pose(.292*i,i%2)
  limits.expandByObject(root,true)
 }
 const dims=limits.getSize(new T.Vector3())
 expect(Math.max(dims.x,dims.y)).toBeGreaterThan(1.8)
 for(const {x,y,z} of [limits.min,limits.max]){
  expect(Math.max(Math.abs(x),Math.abs(y))).toBeLessThanOrEqual(1)
  expect(Math.abs(z)).toBeLessThanOrEqual(.65)
 }
 expect(pose(0,0)).toEqual(start)
 for(const m of meshes)m.geometry.dispose()
 for(const mat of new Set(meshes.map(m=>m.material)))mat.dispose()
})
