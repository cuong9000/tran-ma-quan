import * as T from 'three'
import {expect,test} from 'vitest'
import {guardianFx} from './guardianFx'
import {createGuardian} from './guardianCombat'
import {summonsList} from './command'
import {Game} from './game'
import {beachEye} from './shore'

test.each(summonsList)('%s · summoning, impact, pausing and disposal share a bounded set of draws',id=>{
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(52,16/9,.05,550)
 const g=new Game(),fx=guardianFx(scene,cam)
 const batches:T.InstancedMesh[]=[]
 scene.traverse(o=>{if(o instanceof T.InstancedMesh)batches.push(o)})
 expect(batches).toHaveLength(7)
 const group=scene.children[0]
 const mantle=group.getObjectByName('guardian · mantle') as T.Mesh
 const glints=group.getObjectByName('guardian · glints') as T.Mesh
 const effects=scene.children.slice(1) as T.Mesh[]
 expect(effects).toHaveLength(2)
 let disposed=0
 const all=[...batches,mantle,glints,...effects]
 for(const m of all)m.geometry.addEventListener('dispose',()=>disposed++)
 const world=new T.Matrix4(),p=new T.Vector3()
 for(const zone of ['coast','heaven'] as const){
  g.startPass(zone)
  g.next()
  const active=g.command.active=createGuardian(id)
  active.x=4;active.y=2;active.z=-40
  cam.position.y=g.beach?beachEye:7
  cam.fov=g.beach?62:55
  cam.rotation.set(g.beach?-.55:.17,0,0)
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld()
  for(const reduced of [false,true]){
   for(const low of [true,false]){
    let previous=NaN
    for(const age of [.11,.45,.66,.82,1.08,1.91,3.62,9.9]){
     active.age=age
     active.pulse=age<.65?99:(age-.65)%1.45
     fx.update(g,false,reduced,low)
     expect(group.visible).toBe(true)
     let triangles=0
     for(const m of batches){
      expect(m.count).toBeLessThanOrEqual(m.instanceMatrix.count)
      expect(m.instanceMatrix.array.every(Number.isFinite)).toBe(true)
      triangles+=(m.geometry.index?.count??m.geometry.attributes.position.count)*m.count/3
     }
     triangles+=mantle.geometry.drawRange.count/3
     triangles+=glints.geometry.drawRange.count/3
     expect(glints.geometry.attributes.radiance.array.every(Number.isFinite)).toBe(true)
     expect(triangles).toBeLessThan(low?20000:32000)
     for(const m of effects)if(m.visible){
      expect(m.geometry.attributes.position.array.every(Number.isFinite)).toBe(true)
      expect(Math.min(m.geometry.drawRange.count,m.geometry.index!.count)/3).toBeLessThan(800)
     }
     const body=batches[0]
     if(mantle.visible)world.copy(mantle.matrix)
     else body.getMatrixAt(0,world)
     p.setFromMatrixPosition(world).project(cam)
     const flank=(id==='phoenix'||id==='immortal'?1:-1)*p.x
     expect(flank).toBeGreaterThan(.12)
     expect(flank).toBeLessThan(1.02)
     if(reduced&&Number.isFinite(previous))expect(p.x).toBe(previous)
     previous=p.x
    }
   }
  }
  g.pause()
  fx.update(g,false,false,false)
  expect(group.visible).toBe(true)
  g.command.active=undefined
  fx.update(g,false,false,false)
  expect(group.visible).toBe(false)
  expect(effects.some(m=>m.visible)).toBe(false)
 }
 fx.dispose()
 expect(scene.children).toHaveLength(0)
 expect(disposed).toBe(all.length)
})
