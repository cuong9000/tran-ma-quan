import * as T from 'three'
import {describe,expect,it} from 'vitest'
import {trainingStation} from './trainingStations'

describe('training workshop stations',()=>{
 for(const branch of ['repair','mana','haste'] as const){
  it(branch+' shows the purchased rank only, animates the preview separately and respects reduced motion',()=>{
   const {root,pose,dispose}=trainingStation(branch)
   const feature=root.getObjectByName({repair:'hammer',mana:'spirit crystal',haste:'orbit-0'}[branch])!
   const burst=root.getObjectByName('ascension') as T.InstancedMesh
   const ranks=()=>[1,2,3].filter(i=>root.getObjectByName('rank-'+i)?.visible)
   expect(ranks()).toEqual([])
   pose(1,1,-1,-1,false)
   const idle=feature.quaternion.clone()
   pose(1,1,.431,-1,false)
   expect(feature.quaternion.equals(idle)).toBe(false)
   expect(ranks()).toEqual([1])
   expect(burst.visible).toBe(false)
   pose(2,2,-1,.42,false)
   expect(ranks()).toEqual([1,2])
   expect(burst.visible).toBe(true)
   expect(burst.instanceMatrix.array.every(Number.isFinite)).toBe(true)
   pose(3,3,.21,-1,true)
   const still=feature.quaternion.clone()
   pose(4,3,-1,.32,true)
   expect(ranks()).toEqual([1,2,3])
   expect(burst.visible).toBe(false)
   expect(feature.quaternion.equals(still)).toBe(true)
   let draws=0
   const box=new T.Box3()
   root.updateMatrixWorld(true)
   root.traverseVisible(o=>{
    if(!(o instanceof T.Mesh))return
    expect(o.geometry.attributes.position.array.every(Number.isFinite)).toBe(true)
    if(!(o instanceof T.InstancedMesh))box.expandByObject(o,true)
    draws++
   })
   expect(draws).toBeLessThan(22)
   expect(box.min.y).toBeGreaterThanOrEqual(0)
   expect(box.max.y).toBeLessThan(4.56)
   expect(Math.max(...box.max.toArray().filter((_,i)=>i!==1),-box.min.x,-box.min.z)).toBeLessThan(2.7)
   dispose()
   expect(root.children.length).toBe(0)
  })
 }
})
