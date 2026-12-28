import * as T from 'three'
import {expect,test} from 'vitest'
import {sentry} from './sentry'

test.each([-1,1])('watchman follows all three axes and the physical bolt guide recoils on side %s',side=>{
 const kit=sentry(side),{root,muzzle}=kit
 const scene=new T.Scene()
 scene.add(root)
 root.position.set(8*side,10,-12)
 const pivot=root.position.clone().add(new T.Vector3(0,1.08,0))
 const head=new T.Vector3()
 for(const xyz of [[0,0,-1],[-side,.53,.43],[0,1,0],[.37,-1,-.15]]){
  const aim=new T.Vector3(...xyz).normalize()
  const at=(age:number)=>{
   kit.update(1,'ice',aim,age,Infinity,2,false,false)
   return muzzle.getWorldPosition(head).sub(pivot)
  }
  expect(at(0).normalize().distanceTo(aim)).toBeLessThan(1e-6)
  const resting=at(Infinity).length()
  expect(at(.042).length()).toBeLessThan(resting-.09)
  expect(at(1).length()).toBeCloseTo(resting,5)
 }
 kit.dispose()
 expect(scene.children).toHaveLength(0)
})

test('watchman meshes use valid bindings, distinct elemental armatures and stable reduced motion',()=>{
 const kit=sentry(1),{root}=kit,aim=new T.Vector3(-.6,0,-.8)
 const mesh=root.getObjectByName('watch-guard') as T.SkinnedMesh
 const gem=root.getObjectByName('bow-seal') as T.Mesh
 const variants=new Set<T.BufferGeometry>()
 const snapshot=()=>{
  root.updateMatrixWorld(true)
  return mesh.skeleton.bones.flatMap(b=>b.matrixWorld.elements)
 }
 for(const kind of ['arrow','thunder','flame','ice'] as const){
  kit.update(2,kind,aim,.18,.08,2,false,false)
  const before=snapshot()
  expect(before.every(Number.isFinite)).toBe(true)
  expect(gem.visible).toBe(true)
  variants.add(gem.geometry)
  const full=mesh.geometry.drawRange.count
  kit.update(2,kind,aim,.18,.08,2,true,true)
  const still=snapshot()
  expect(still).not.toEqual(before)
  expect(mesh.geometry.drawRange.count).toBeLessThan(full)
  const charm=gem.geometry.index?.count ?? gem.geometry.attributes.position.count
  expect((mesh.geometry.drawRange.count+charm)/3).toBeLessThan(4000)
  kit.update(2,kind,aim,.92,Infinity,14,true,true)
  expect(snapshot()).toEqual(still)
 }
 expect(variants.size).toBe(4)
 kit.update(0,'arrow',aim,Infinity,Infinity,0,false,true)
 expect(gem.visible).toBe(false)
 root.updateMatrixWorld(true)
 const vertex=new T.Vector3()
 let radius=0
 for(let i=0;i<mesh.geometry.attributes.position.count;i++){
  mesh.getVertexPosition(i,vertex)
  radius=Math.max(radius,vertex.distanceTo(mesh.boundingSphere!.center))
 }
 expect(radius).toBeLessThan(mesh.boundingSphere!.radius)
 kit.dispose()
})
