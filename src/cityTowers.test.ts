import * as T from 'three'
import {expect,test} from 'vitest'
import {cityTower} from './cityTowers'

// Check the rendered mesh dimensions, excluding additive billboards.
function bounds(root:T.Group){
 const p=new T.Vector3()
 let radius=0,height=0,meshes=0,triangles=0
 root.updateMatrixWorld(true)
 root.traverseVisible(m=>{
  if(!(m instanceof T.Mesh)||m instanceof T.InstancedMesh)return
  meshes++
  const g=m.geometry.attributes.position
  triangles+=m.geometry.index.count/3
  for(let i=0;i<g.count;i++){
   p.fromBufferAttribute(g,i).applyMatrix4(m.matrixWorld)
   radius=Math.max(radius,Math.hypot(p.x,p.z))
   height=Math.max(height,p.y)
  }
 })
 return {radius,height,meshes,triangles}
}

test.each(['mana','haste'] as const)('%s progresses from paved foundation to a landmark within its lot',key=>{
 let previous=0
 for(let n=0;n<4;n++){
  const model=cityTower(key,n)
  model.pose(1.25,.47,-1,false)
  const box=bounds(model.root)
  expect(box.radius).toBeLessThanOrEqual(3.65)
  expect(box.height).toBeLessThanOrEqual(7.4)
  expect(box.height).toBeGreaterThan(previous)
  if(!n)expect(box.height).toBeLessThan(1.15)
  if(n===3)expect(box.height).toBeGreaterThan(key==='mana'?6.7:4.6)
  expect(box.meshes).toBeLessThanOrEqual(10)
  expect(box.triangles).toBeLessThan(44000)
  previous=box.height
  model.pose(7,-1,.44,false)
  model.pose(12,-1,-1,true)
  const transforms=()=>{
   model.root.updateMatrixWorld(true)
   return model.root.children.flatMap(g=>g.matrix.toArray())
  }
  const still=transforms()
  model.pose(27,.42,-1,true)
  expect(transforms()).toEqual(still)
  expect(still.every(Number.isFinite)).toBe(true)
  model.pose(27,.42,-1,false)
  if(n)expect(transforms()).not.toEqual(still)
  model.dispose()
  expect(model.root.children).toHaveLength(0)
 }
})