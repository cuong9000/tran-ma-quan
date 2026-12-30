import {test,expect} from 'vitest'
import * as T from 'three'
import {passScenery} from './passScenery'
import {stages,type Campaign} from './campaigns'

test('each pass has one active landmark batch with clean region changes and static quiet mode',()=>{
 const kit=passScenery(),geometryKeys=new Set<string>()
 let disposals=0,oldMeshes=0
 for(const zone of Object.keys(stages) as Campaign[]){
  kit.update(.522,false,zone)
  expect(kit.root.children).toHaveLength(1)
  expect(disposals).toBe(oldMeshes)
  const current=kit.root.children[0]
  const signature:number[]=[]
  let triangles=0
  current.traverse(o=>{
   if(!(o instanceof T.Mesh||o instanceof T.Points))return
   const g=o.geometry
   g.addEventListener('dispose',()=>disposals++)
   oldMeshes++
   if(o instanceof T.Mesh){
    const n=(g.index?.count??g.attributes.position.count)/3
    signature.push(n)
    triangles+=n
   }
   expect(g.attributes.position.array.every(Number.isFinite)).toBe(true)
   if(o.name!=='Pass drift'){
    const pos=g.attributes.position
    let clearance=Infinity
    for(let i=0;i<pos.count;i++){
     const x=Math.abs(pos.getX(i)),z=pos.getZ(i)
     if(z> -10.6)clearance=Math.min(clearance,x)
    }
    expect(clearance).toBeGreaterThan(10.15)
   }
  })
  expect(triangles).toBeLessThan(20000)
  expect(current.children.length).toBeLessThanOrEqual(5)
  geometryKeys.add(signature.join())
  const motes=current.getObjectByName('Pass drift') as T.Points<T.BufferGeometry,T.ShaderMaterial>
  expect(motes.material.uniforms.passTime.value).toBe(.522)
  kit.update(19,true,zone)
  expect(motes.material.uniforms.passTime.value).toBe(0)
  expect(kit.root.children[0]).toBe(current)
 }
 expect(geometryKeys.size).toBe(5)
})
