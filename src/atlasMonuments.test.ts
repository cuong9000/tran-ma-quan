import * as T from 'three'
import {describe,expect,it} from 'vitest'
import {atlasMonument} from './atlasMonuments'

describe('P56 atlas landmarks',()=>{
 it.each([0,1,2,3,4])('site %i fits the plateau and draws in batches',index=>{
  const {root,update}=atlasMonument(index)
  const snapshot=()=>root.children.map(o=>[o.id,o.rotation.y,o.rotation.z,o.position.y,
   o instanceof T.Sprite?o.material.opacity:0])
  const initial=snapshot()
  update(0,1)
  expect(snapshot()).not.toEqual(initial)
  update(4,1)
  update(0,0)
  expect(snapshot()).toEqual(initial)
  let calls=0,triangles=0,radius=0,height=0
  const piles=new Set<string>()
  const pos=new T.Vector3()
  root.updateMatrixWorld()
  root.traverse(o=>{
   if(o instanceof T.Sprite){
    calls++
    o.material.map?.dispose()
    o.material.dispose()
   }
   if(!(o instanceof T.Mesh))return
   calls++
   const g=o.geometry
   triangles+=g.index.count/3
   const attribute=g.attributes.position
   for(let i=0;i<attribute.count;i++){
    pos.fromBufferAttribute(attribute,i).applyMatrix4(o.matrixWorld)
    radius=Math.max(radius,Math.hypot(pos.x,pos.z))
    height=Math.max(height,pos.y)
    // Every pier has four rows of two posts reaching below the harbour water.
    if(index===1&&Math.abs(pos.y+.72)<1e-5){
     const row=Math.round((pos.z-.601)/.392)
     const column=Math.sign(pos.x)*(Math.abs(pos.x)>1?2:1)
     piles.add(`${column},${row}`)
    }
   }
   g.dispose()
   o.material.dispose()
  })
  expect(calls).toBeGreaterThanOrEqual(3)
  expect(calls).toBeLessThanOrEqual(10)
  expect(triangles).toBeLessThanOrEqual(24000)
  expect(radius).toBeLessThanOrEqual(2.35)
  expect(height).toBeLessThanOrEqual(4.2)
  if(index===1)expect(piles.size).toBe(16)
 })
})
