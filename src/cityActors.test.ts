import {expect,test} from 'vitest'
import * as T from 'three'
import {cityActors} from './cityActors'
import {plots} from './cityCourt'
import {disposeBastionScene} from './bastionWorld'

test('inhabitants stay small, batched and clear of the guardian hall on complete patrols',()=>{
 const {root,update}=cityActors()
 const scene=new T.Scene(),environment=new T.Texture()
 scene.add(root)
 update(.5,false,3,false)
 let draws=0,triangles=0,actors=0,released=0
 const citizens:T.SkinnedMesh[]=[]
 root.traverseVisible(m=>{
  if(!(m instanceof T.Mesh))return
  draws++
  triangles+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3
  if(!(m instanceof T.SkinnedMesh))return
  actors++
  m.skeleton.computeBoneTexture()
  m.skeleton.boneTexture!.addEventListener('dispose',()=>released++)
  citizens.push(m)
 })
 expect(actors).toBe(7)
 expect(draws).toBe(8)
 expect(triangles).toBeLessThanOrEqual(20000)
 for(let i=0;i<240;i++){
  update(i*.262,false,2,false)
  root.updateMatrixWorld(true)
  for(const mesh of citizens){
   const {x,z}=mesh.position
   if(Math.abs(x)<2.58&&z< -3.84)throw new Error(mesh.name+' entered the guardian hall')
   if(mesh.skeleton.bones.some(b=>!b.matrixWorld.elements.every(Number.isFinite)))throw new Error(mesh.name+' invalid pose')
  }
 }
 disposeBastionScene(scene,environment)
 environment.dispose()
 expect(released).toBe(actors)
})

test('smith appears after construction and both hands follow the rotating hammer shaft',()=>{
 const {root,update}=cityActors()
 const smith=root.getObjectByName('smith') as T.SkinnedMesh
 expect(smith.visible).toBe(false)
 update(2.6,false,1,true)
 expect(smith.visible).toBe(false)
 for(const angle of [0,-.5,-1.093]){
  update(48,false,1,false,angle)
  expect(smith.visible).toBe(true)
  root.updateMatrixWorld(true)
  const arms=smith.skeleton.bones.filter(b=>b.name==='Grip')
  expect(arms).toHaveLength(2)
  for(const [i,bone] of arms.entries()){
   const hand=bone.localToWorld(new T.Vector3(0,.25,0))
   const r=i===0?.136:-.019
   expect(hand.x).toBeCloseTo(plots.repair[0]-.646-r*Math.cos(angle),5)
   expect(hand.y).toBeCloseTo(1.34-r*Math.sin(angle),5)
   expect(hand.z).toBeCloseTo(plots.repair[2]+1.483,5)
  }
 }
 update(48,false,0,false)
 expect(smith.visible).toBe(false)
})

test('reduced motion freezes patrols, cargo, limbs and smith',()=>{
 const {root,update}=cityActors()
 const pose=(t:number,quiet:boolean)=>{
  update(t,quiet,2,false,-Math.abs(Math.cos(t)))
  root.updateMatrixWorld(true)
  const matrices:number[]=[]
  root.traverseVisible(n=>matrices.push(...n.matrixWorld.elements))
  return matrices
 }
 expect(pose(.33,false)).not.toEqual(pose(.5,false))
 expect(pose(.33,true)).toEqual(pose(74,true))
})
