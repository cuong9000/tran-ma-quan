import {expect,it,vi} from 'vitest'
import type {Mesh,MeshStandardMaterial,PlaneGeometry} from 'three'
import {watchtower} from './watchtower'

it('adds raised glazed tile seams in the workshop only',()=>{
 const battle=watchtower(-1),preview=watchtower(-1,true)
 for(const t of [battle,preview])t.update('coast',3,'thunder',0,0,true,false)
 const count=(t:typeof battle)=>t.parts.reduce((n,m)=>n+m.geometry.index!.count/3,0)
 expect(count(preview)).toBeGreaterThan(count(battle))
 expect(count(preview)).toBeLessThan(23000)
 battle.dispose()
 preview.dispose()
})

it('keeps the four batches independent and reuses all geometry while the flag waves',()=>{
 const west=watchtower(-1),east=watchtower(1)
 const scene=west.root.children as Mesh[]
 const other=east.root.children as Mesh[]
 for(const tower of [west,east])tower.update('coast',1,'ice',0,1,false,false)
 expect(scene).toHaveLength(4)
 const buffers=scene.map(m=>m.geometry)
 const flag=buffers[3].attributes.position
 const rest=flag.array.slice()
 west.update('coast',1,'ice',0,2,false,false)
 scene.forEach((m,i)=>{
  expect(m.material).not.toBe(other[i].material)
  expect(m.geometry).toBe(buffers[i])
 })
 expect(flag.array).not.toEqual(rest)
 west.update('coast',1,'ice',0,3,true,false)
 const reduced=flag.array.slice()
 west.update('coast',1,'ice',0,4,true,false)
 expect(flag.array).toEqual(reduced)
 const release=vi.fn()
 buffers[0].addEventListener('dispose',release)
 west.root.visible=false
 west.update('coast',1,'ice',3,5,true,false)
 expect(release).toHaveBeenCalledTimes(1)
 expect(west.root.visible).toBe(false)
 expect(scene[0].geometry.index!.count).toBeLessThan(buffers[0].index!.count)
 west.dispose()
 east.dispose()
})

it('changes detail per upgrade and bounds the mesh budget at both detail settings',()=>{
 const tower=watchtower(1)
 for(const low of [false,true]){
  const counts=new Set<number>()
  for(let level=0;level<=3;level++){
   tower.update('coast',level,'arrow',0,0,true,low)
   const meshes=tower.root.children as Mesh[]
   const triangles=meshes.reduce((n,m)=>n+m.geometry.index!.count/3,0)
   expect(triangles).toBeLessThan(low?5000:15000)
   counts.add(triangles)
  }
  expect(counts.size).toBe(4)
 }
 const flags=new Set<number>()
 for(const zone of ['coast','mountain','grove','heaven','abyss'] as const){
  tower.update(zone,0,'arrow',0,0,false,true)
  const flag=tower.root.children[3] as Mesh<PlaneGeometry,MeshStandardMaterial>
  flags.add(flag.material.color.getHex())
 }
 expect(flags.size).toBe(5)
 tower.dispose()
})
