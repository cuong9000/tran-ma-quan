import * as T from 'three'
import {expect,test} from 'vitest'
import {pose} from './actors'
import {awaken,counter,ritualTime} from './ascension'
import {fronts} from './assault'
import {adornBoss,animateBoss} from './bossRegalia'
import type {Campaign} from './campaigns'
import {Game} from './game'
import {enemyModel} from './models'

const zones=Object.keys(fronts) as Campaign[]
function fixture(zone:Campaign){
 const game=new Game()
 game.start(zone)
 game.wave=10
 game.next()
 const e=game.enemies.find(enemy=>enemy.id===fronts[zone].boss)!
 const m=enemyModel(e.id)
 adornBoss(m,e.id)
 return {m,e}
}
function details(m:T.Group){
 const meshes:T.Mesh[]=[]
 m.traverseVisible(part=>{
  if(part instanceof T.Mesh&&part.userData.bossDetail)meshes.push(part)
 })
 return meshes
}

test.each(zones)('%s detail shares baked geometry and stays within both rendering budgets on reuse',zone=>{
 const {m,e}=fixture(zone)
 const parts=details(m),other=details(fixture(zone).m)
 expect(parts.length).toBeGreaterThan(2)
 expect(parts.length).toBeLessThanOrEqual(6)
 expect(other).toHaveLength(parts.length)
 let triangles=0
 for(const [i,mesh] of parts.entries()){
  const g=mesh.geometry
  expect(other[i]).not.toBe(mesh)
  expect(other[i].parent).not.toBe(mesh.parent)
  expect(other[i].geometry).toBe(g)
  expect(other[i].material).toBe(mesh.material)
  triangles+=(g.index?.count??g.attributes.position.count)/3
  for(const attribute of ['position','normal','color'])
   expect(g.attributes[attribute].array.every(Number.isFinite)).toBe(true)
 }
 expect(triangles).toBeLessThanOrEqual(7000)
 animateBoss(m,e,false,true)
 const low=details(m)
 expect(low.length).toBeGreaterThan(0)
 expect(low.length).toBeLessThanOrEqual(2)
 adornBoss(m,e.id)
 animateBoss(m,e,false,false)
 expect(details(m).map(o=>o.uuid)).toEqual(parts.map(o=>o.uuid))
})

test.each(zones)('%s leaves the weak point exposed through a strike, ritual, interruption and release',zone=>{
 const {m,e}=fixture(zone)
 const eye=new T.Vector3(0,7,0),core=m.getObjectByName('weak')!
 e.age=10;e.x=0;e.z=-37;e.weak=true
 function sample(reduced=false,low=false){
  pose(m,e,reduced)
  animateBoss(m,e,reduced,low)
  m.updateMatrixWorld()
  const aim=new T.Box3().setFromObject(core).getCenter(new T.Vector3())
  const ray=new T.Raycaster(eye,aim.sub(eye).normalize())
  const hit=ray.intersectObject(m,true).find(h=>h.object.visible)!
  expect(hit.object).toBe(core)
  // Ignore the explicit no-hit filter. A decorative surface may sit behind
  // the core but must never obscure it from the player's viewpoint.
  ray.far=hit.distance
  const hits:T.Intersection[]=[]
  const parts=details(m)
  for(const part of parts){
   T.Mesh.prototype.raycast.call(part,ray,hits)
   expect(part.matrixWorld.elements.every(Number.isFinite)).toBe(true)
  }
  expect(hits.map(h=>h.object.name)).toEqual([])
  return parts.map(part=>part.parent!.quaternion.toArray())
 }
 const idle=sample(),still=sample(true)
 e.attack=.32;e.critical=true
 expect(sample()).not.toEqual(idle)
 e.critical=false;e.attack=5
 for(const phase of [1,2]){
  e.phase=phase
  expect(awaken(e,0)).toBe('begin')
  const dt=ritualTime(phase)*.9
  e.age+=dt
  // Hold the idle sway clock fixed to isolate the ritual motion.
  const begin=sample()
  awaken(e,dt)
  const charging=sample()
  expect(charging).not.toEqual(begin)
  expect(sample(true)).toEqual(still)
  sample(false,true)
  expect(sample()).toEqual(charging)
  if(phase===1)expect(counter(e,3)).toBe(true)
  else expect(awaken(e,ritualTime(phase)-dt)).toBe('release')
  expect(sample()).not.toEqual(charging)
  expect(sample(true)).toEqual(still)
 }
})
