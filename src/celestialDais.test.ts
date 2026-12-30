import {expect,test} from 'vitest'
import * as T from 'three'
import {celestialDais} from './celestialDais'

test('Thiên Cơ Đài keeps its footprint, animates in place, and shares its lighting with no other scene',()=>{
 const dais=celestialDais()
 const base=dais.scene.getObjectByName('Thiên Cơ Đài')!
 const lamp=dais.scene.children.find(o=>o instanceof T.PointLight) as T.PointLight
 const motes=dais.scene.children.find(o=>o instanceof T.InstancedMesh) as T.InstancedMesh
 const buffers=motes.instanceMatrix
 const initial=buffers.array.slice()
 const hues=new Set<number>()
 for(const region of ['coast','mountain','grove','heaven','abyss']){
  for(let weapon=0;weapon<3;weapon++){
   dais.pose(1.35,weapon,region,0)
   const extent=new T.Box3().setFromObject(base,true)
   expect(extent.min.x).toBeCloseTo(-.93,2)
   expect(extent.max.x).toBeCloseTo(.93,2)
   expect(extent.min.y).toBeGreaterThan(-.31)
   hues.add(lamp.color.getHex())
   expect(motes.instanceMatrix).toBe(buffers)
   expect(buffers.array.every(Number.isFinite)).toBe(true)
  }
 }
 expect(hues.size).toBe(15)
 expect(buffers.array).not.toEqual(initial)
 // Reduced motion uses a fixed zero time, even after inspecting other weapons.
 dais.pose(0,0,'coast',0)
 expect(buffers.array).toEqual(initial)
 const environment=new T.Texture()
 dais.scene.environment=environment
 let released=false
 environment.addEventListener('dispose',()=>{released=true})
 dais.dispose()
 expect(released).toBe(false)
 expect(dais.scene.children).toHaveLength(0)
 environment.dispose()
})
