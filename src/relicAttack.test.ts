import {expect,test} from 'vitest'
import * as T from 'three'
import {attackRelic} from './relicAttack'
import {cards} from './progression'

for(const id of [0,1,2]){
 test(cards[id].name+' stays within its card at every phase and resets in reduced motion',()=>{
  const relic=attackRelic(id)
  const {root}=relic
  expect(root.name).toBe(cards[id].name)
  let draws=0,triangles=0
  root.traverse(o=>{
   if(!(o instanceof T.Mesh))return
   draws++
   const geo=o.geometry as T.BufferGeometry
   triangles+=(geo.index?.count??geo.attributes.position.count)/3
   for(const attr of Object.values(geo.attributes))expect(attr.array.every(Number.isFinite)).toBe(true)
  })
  expect(draws).toBeLessThanOrEqual(14)
  expect(triangles).toBeLessThan(18000)
  const pose=(time:number,pulse:number)=>{
   relic.update(time,pulse)
   root.updateMatrixWorld(true)
   const bounds=new T.Box3().setFromObject(root,true)
   const size=bounds.getSize(new T.Vector3())
   expect(Math.max(size.x,size.y)).toBeGreaterThan(1.8)
   const extents=bounds.min.negate().max(bounds.max)
   expect(extents.x).toBeLessThanOrEqual(1)
   expect(extents.y).toBeLessThanOrEqual(1)
   expect(extents.z).toBeLessThanOrEqual(.65)
   const values:number[]=[]
   root.traverse(m=>values.push(...m.matrixWorld.elements))
   return values
  }
  const still=pose(0,0)
  for(let i=1;i<=32;i++)expect(pose(.243*i,i%2)).not.toEqual(still)
  expect(pose(0,0)).toEqual(still)
 })
}
