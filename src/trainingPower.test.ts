import {test,expect} from 'vitest'
import * as T from 'three'
import {trainingPower} from './trainingPower'

test('spell range progresses from lightning through fireball to flying swords and resets',()=>{
 const {root,pose,dispose}=trainingPower()
 const bolt=root.getObjectByName('Lightning stream')!
 const ball=root.getObjectByName('Fireball')!
 const blades=root.getObjectsByProperty('name','Spirit sword')
 const ring=root.getObjectByName('Ascension')!
 expect(blades).toHaveLength(3)
 pose(.5,0,.155,-1,false)
 expect(bolt.visible).toBe(true)
 expect(ring.visible).toBe(false)
 pose(1.66,0,.52,-1,false)
 expect(bolt.visible).toBe(false)
 expect(ball.position.x).toBeGreaterThan(.85)
 pose(2.44,0,.763,-1,false)
 expect(blades[1].position.y).toBeLessThan(2.5)
 pose(3.2,0,-1,-1,false)
 expect(blades.every(s=>s.position.y>2.95)).toBe(true)
 expect(ball.position.x).toBeLessThan(-1)
 pose(4,1,.12,.2,false)
 expect(ring.visible).toBe(true)
 expect(bolt.visible).toBe(false)
 pose(5,1,.1,.1,true)
 expect(bolt.visible||ring.visible).toBe(false)
 expect(root.getObjectByName('rank-1')!.visible).toBe(true)
 expect(root.getObjectByName('rank-2')!.visible).toBe(false)
 dispose()
 expect(root.children).toHaveLength(0)
})

test('spell range geometry remains on the terrace, with finite reusable buffers at every rank',()=>{
 const {root,pose,dispose}=trainingPower()
 const bounds=new T.Box3(),piece=new T.Box3()
 const buffers=new Set<T.BufferGeometry>()
 for(let i=0;i<=20;i++){
  pose(i*.16,Math.min(3,Math.floor(i/5)),i/20,-1,false)
  root.updateMatrixWorld(true)
  root.traverseVisible(o=>{
   if(!(o instanceof T.Mesh)||o instanceof T.InstancedMesh)return
   const g=o.geometry
   if(!g.boundingBox)g.computeBoundingBox()
   bounds.union(piece.copy(g.boundingBox).applyMatrix4(o.matrixWorld))
   buffers.add(g)
  })
 }
 expect(bounds.min.x).toBeGreaterThan(-3.1)
 expect(bounds.max.x).toBeLessThan(3.1)
 expect(bounds.min.z).toBeGreaterThan(-2.7)
 expect(bounds.max.z).toBeLessThan(2.7)
 expect(bounds.min.y).toBeGreaterThan(-.01)
 expect(bounds.max.y).toBeLessThan(3.96)
 expect(buffers.size).toBeLessThan(34)
 dispose()
})
