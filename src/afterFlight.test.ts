import {expect,test} from 'vitest'
import * as T from 'three'
import {aftermath} from './aftermath'
import {duration,unlock,victoryFlight} from './afterFlight'
import {junk} from './junk'
import {marine} from './marines'
import {unitRanks} from './unitRanks'
import {Game} from './game'

const regions=['coast','mountain','grove','heaven','abyss'] as const
test('all five victory routes are distinct, continuous and stationary in reduced motion',()=>{
 expect([duration,unlock]).toEqual([8,3])
 const starts=new Set<string>()
 for(const id of regions){
  const flight=victoryFlight(id)
  for(const aspect of [16/9,390/844]){
   const camera=new T.PerspectiveCamera(48,aspect,.05,550)
   flight(0,camera,false)
   starts.add(camera.position.toArray().join())
   const first=camera.position.clone()
   for(let i=1;i<=duration*30;i++){
    const prev=camera.position.clone(),rot=camera.quaternion.clone()
    flight(i/30,camera,false)
    expect(camera.position.distanceTo(prev)).toBeLessThan(.58)
    expect(rot.angleTo(camera.quaternion)).toBeLessThan(.06)
    expect(camera.position.y).toBeGreaterThan(4)
    expect(camera.projectionMatrix.elements.every(Number.isFinite)).toBe(true)
   }
   expect(camera.position.distanceTo(first)).toBeGreaterThan(30)
   flight(0,camera,true)
   const view=camera.matrixWorld.clone()
   flight(7.98,camera,true)
   expect(camera.matrixWorld.equals(view)).toBe(true)
  }
 }
 expect(starts.size).toBe(5)
})

test('low quality cuts aftermath geometry and disposes each previous route on replay',()=>{
 const scene=new T.Scene(),film=aftermath(scene)
 for(const id of regions){
  const budget=[false,true].map(low=>{
   film.begin(id,[],id==='coast',low)
   expect(scene.children).toHaveLength(1)
   let objects=0,disposed=0,vertices=0
   scene.traverse(node=>{
    if(!(node instanceof T.Mesh||node instanceof T.Points))return
    objects++
    node.geometry.addEventListener('dispose',()=>{disposed++})
    vertices+=(node.geometry.index?.count??node.geometry.attributes.position.count)*(node instanceof T.InstancedMesh?node.count:1)
   })
   film.end()
   expect(disposed).toBe(objects)
   expect(scene.children).toHaveLength(0)
   return vertices
  })
  expect(budget[1]).toBeLessThan(budget[0])
 }
 film.dispose()
})

test('lighter ships preserve hull and ramp contacts and reduce draw count',()=>{
 for(const carrier of [true,false]){
  const stats=[false,true].map(low=>{
   const ship=junk(carrier,carrier,low)
   let triangles=0,meshes=0
   ship.traverse(n=>{
    if(n instanceof T.Mesh){meshes++;triangles+=(n.geometry.index?.count??n.geometry.attributes.position.count)/3}
   })
   ship.updateMatrixWorld()
   const hit=new T.Raycaster(new T.Vector3(0,1.25,10),new T.Vector3(0,0,-1)).intersectObject(ship)[0]
   expect(hit).toBeDefined()
   return {triangles,meshes,depth:hit.distance,ramp:ship.getObjectByName('gangway')?.matrixWorld}
  })
  expect(stats[1].triangles).toBeLessThan(.78*stats[0].triangles)
  expect(stats[1].meshes).toBeLessThan(stats[0].meshes)
  expect(Math.abs(stats[1].depth-stats[0].depth)).toBeLessThan(.1)
  expect(stats[1].ramp).toEqual(stats[0].ramp)
 }
})

test('a full beach shares a single boot draw without losing limbs',()=>{
 const g=new Game(),scene=new T.Scene(),ranks=unitRanks(scene)
 g.startPass('coast');g.next();g.update(16)
 const rig=marine(false),bow=marine(true)
 const boot=(rig.getObjectByName('legL')!.children[0] as T.Mesh).geometry
 const e=g.enemies.find(t=>t.beach)!
 for(let i=0;i<48;i++)ranks.add(i%2?rig:bow,e)
 const batch=scene.children.find(n=>(n as T.Mesh).geometry===boot) as T.InstancedMesh
 expect(batch.count).toBe(96)
 expect(batch.instanceMatrix.count).toBeGreaterThanOrEqual(batch.count)
 ranks.dispose()
})
