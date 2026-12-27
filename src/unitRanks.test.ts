import * as T from 'three'
import {expect,test} from 'vitest'
import {Game,type Enemy} from './game'
import {enemyModel} from './models'
import {unitRanks,usesRanks} from './unitRanks'
import {pose,Departures} from './actors'

function guards(){
 const g=new Game()
 g.start('abyss')
 g.wave=4
 g.next()
 g.update(8)
 return g.enemies.filter(usesRanks)
}
function rig(e:Enemy){
 const model=enemyModel(e.id)
 model.userData.enemy=e
 pose(model,e,false)
 model.updateMatrixWorld()
 return model
}
test('abyss ranks preserve the position of each articulated part and the hit surface',()=>{
 const scene=new T.Scene(),ranks=unitRanks(scene)
 const units=guards()
 expect(units.some(e=>e.id==='dread_guard')).toBe(true)
 expect(units.some(e=>e.id==='dread_rider')).toBe(true)
 const rigs=units.map(e=>rig(e))
 // Reflected and unreflected joints use opposite front-face winding. Check
 // both draws against world space, including the reflection on the batch.
 const expected=new Map<string,T.Matrix4[]>()
 const key=(o:T.Mesh)=>o.geometry.uuid+':'+Math.sign(o.matrixWorld.determinant())
 for(const [i,m] of rigs.entries()){
  ranks.add(m,units[i])
  m.traverseVisible(node=>{
   if(!(node instanceof T.Mesh))return
   if(!expected.has(key(node)))expected.set(key(node),[])
   expected.get(key(node))!.push(node.matrixWorld.clone())
  })
 }
 scene.updateMatrixWorld()
 expect(scene.children.length).toBe(expected.size)
 expect(scene.children.length).toBeLessThan([...expected.values()].flat().length)
 for(const item of scene.children){
  const batch=item as T.InstancedMesh
  const list=expected.get(key(batch))!
  expect(batch.count).toBe(list.length)
  expect(batch.instanceColor).toBeNull()
  const mat=new T.Matrix4()
  list.forEach((world,i)=>{
   batch.getMatrixAt(i,mat)
   expect(mat.determinant()).toBeGreaterThan(0)
   mat.premultiply(batch.matrixWorld)
   mat.elements.forEach((n,j)=>expect(n).toBeCloseTo(world.elements[j],4))
  })
 }
 const eye=new T.Vector3(0,7,0)
 for(const m of rigs){
  const target=m.localToWorld(new T.Vector3(0,1.7,0))
  const ray=new T.Raycaster(eye,target.sub(eye).normalize())
  const hits=ray.intersectObjects(rigs)
  const drawn=ray.intersectObjects(scene.children)
  expect(hits.length).toBeGreaterThan(0)
  expect(drawn[0].distance).toBeCloseTo(hits[0].distance,3)
 }
 ranks.clear()
 expect(scene.children.every(n=>!n.visible&&!(n as T.InstancedMesh).count)).toBe(true)
 ranks.dispose()
 expect(scene.children).toHaveLength(0)
})

test('a killed guard leaves its rank and falls once, bosses and wards stay independent',()=>{
 const e=guards().find(t=>t.id==='dread_guard')!
 const m=rig(e),scene=new T.Scene(),ranks=unitRanks(scene)
 const retired:T.Group[]=[]
 const deaths=new Departures(model=>{retired.push(model);model.removeFromParent()})
 for(const id of ['abyss_ward','blood_marshal','demon_emperor'])expect(usesRanks({...e,id})).toBe(false)
 ranks.add(m,e)
 const count=scene.children.length
 for(let i=0;i<40;i++){
  ranks.clear()
  pose(m,{...e,age:e.age+i/20},false)
  m.updateMatrixWorld()
  ranks.add(m,e)
 }
 expect(scene.children.length).toBe(count)
 ranks.clear()
 e.hp=0
 scene.add(m)
 deaths.retire(m,e.uid,0,true)
 deaths.update(.3,false)
 expect(scene.children.filter(o=>o.visible)).toEqual([m])
 deaths.update(1,false)
 expect(retired).toHaveLength(1)
 expect(scene.children.some(o=>o.visible)).toBe(false)
 ranks.dispose()
})
