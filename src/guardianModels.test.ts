import * as T from 'three'
import {expect,test} from 'vitest'
import {summonsList} from './command'
import * as models from './guardianModels'

test('Rotating through all five guardians reuses one valid surface across quality settings',()=>{
 const root=new T.Group(),kit=models.guardianKit(root)
 const body=root.getObjectByName('guardian · mantle') as T.Mesh
 const g=body.geometry,indices=g.index!.array
 const frame=new T.Matrix4()
 for(const id of summonsList){
  let detailed=0
  for(const low of [false,true])for(const time of [0,1.17,4.35,9.99]){
   kit.begin(time===0?0:1)
   frame.makeRotationY(time)
   kit.space.copy(frame)
   models[id](kit,time,Math.abs(Math.sin(time)),low)
   // Attack traces may switch to world space before the kit is flushed.
   kit.space.identity()
   kit.end()
   const light=root.getObjectByName('guardian · glints') as T.Mesh
   expect(light.visible).toBe(time!==0)
   expect(light.geometry.drawRange.count).toBeLessThanOrEqual(light.geometry.index!.count)
   if(light.visible)expect(light.matrix.equals(frame)).toBe(true)
   expect(body.matrix.equals(frame)).toBe(true)
   expect(body.visible).toBe(true)
   const count=g.drawRange.count
   expect(count).toBeGreaterThan(0)
   expect(count%3).toBe(0)
   expect(count).toBeLessThanOrEqual(indices.length)
   const used=Math.max(...indices.subarray(0,count))+1
   for(const attr of Object.values(g.attributes)){
    expect(used).toBeLessThanOrEqual(attr.count)
    expect(attr.array.subarray(0,used*attr.itemSize).every(Number.isFinite)).toBe(true)
   }
   const position=g.attributes.position.array.subarray(0,used*3)
   expect(Math.max(Math.max(...position),-Math.min(...position)),id+' at '+time).toBeLessThan(3.6)
   if(low)expect(count).toBeLessThan(detailed)
   else detailed=count
  }
 }
 kit.begin()
 kit.end()
 expect(body.visible).toBe(false)
 expect(root.getObjectByName('guardian · glints')!.visible).toBe(false)
 kit.dispose()
 expect(root.children).toHaveLength(0)
})
