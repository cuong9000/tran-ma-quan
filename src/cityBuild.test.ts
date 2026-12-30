import {expect,test} from 'vitest'
import * as T from 'three'
import {building,cityOutline} from './cityBuild'
import {plots} from './cityCourt'

test.each(['repair','power'] as const)('%s advances through four distinct stages in its assigned lot',key=>{
 const texture=new T.Texture()
 let triangles=0
 for(const rank of [0,1,2,3]){
  const site=building(key,rank,texture)
  expect(site.root.position.toArray()).toEqual(plots[key])
  const bounds=new T.Box3(),point=new T.Vector3()
  site.pose(2,.49,-1,false)
  site.root.updateMatrixWorld()
  let count=0
  site.root.traverseVisible(node=>{
   if(!(node instanceof T.Mesh))return
   const g=node.geometry
   const position=g.attributes.position
   count+=(g.index?.count??position.count)/3
   for(let i=0;i<position.count;i++)bounds.expandByPoint(
    point.fromBufferAttribute(position,i).applyMatrix4(node.matrixWorld).sub(site.root.position))
  })
  expect(count).toBeGreaterThan(triangles)
  triangles=count
  expect(bounds.min.x).toBeGreaterThan(-4.4)
  expect(bounds.max.x).toBeLessThan(4.4)
  expect(bounds.min.z).toBeGreaterThan(-3)
  expect(bounds.max.z).toBeLessThan(3)
  expect(bounds.max.y).toBeLessThan(rank?4.57:1.2)
  if(rank)expect(bounds.max.y).toBeGreaterThan(2.6)
  const transforms=()=>{
   site.root.updateMatrixWorld(true)
   return site.root.children.flatMap(node=>node.matrix.toArray())
  }
  site.pose(2,.58,-1,true)
  const still=transforms()
  expect(still.every(Number.isFinite)).toBe(true)
  site.pose(35,-1,.17,true)
  expect(transforms()).toEqual(still)
  site.dispose()
  expect(site.root.children).toHaveLength(0)
 }
 texture.dispose()
})

test.each(['repair','power','mana','haste'] as const)('%s preview is removable and casts no new shadows',key=>{
 const texture=new T.Texture(),scene=new T.Scene()
 const site=building(key,1,texture),preview=building(key,2,texture,true)
 const outline=cityOutline([preview.root])
 scene.add(site.root,preview.root,outline.root)
 outline.pose(.42,false)
 const position=outline.root.geometry.attributes.position
 expect(position.count).toBeGreaterThan(20)
 expect(position.array.every(Number.isFinite)).toBe(true)
 const casts=(root:T.Group)=>root.getObjectsByProperty('castShadow',true).length
 expect(casts(preview.root)).toBe(0)
 const original=casts(site.root)
 expect(original).toBeGreaterThan(0)
 site.pose(.7,-1,.27,false)
 site.reveal(.27)
 expect(casts(site.root)).toBe(0)
 site.reveal(.88)
 expect(casts(site.root)).toBe(original)
 outline.dispose()
 preview.root.removeFromParent()
 preview.dispose()
 expect(scene.children).toEqual([site.root])
 site.dispose()
 texture.dispose()
})
