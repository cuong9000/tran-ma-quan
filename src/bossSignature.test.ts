import * as T from 'three'
import {expect,test} from 'vitest'
import {Game} from './game'
import {fronts} from './assault'
import type {Campaign} from './campaigns'
import {awaken,counter,ritualTime,unleash} from './ascension'
import {bossSignature} from './bossSignature'

const zones=Object.keys(fronts) as Campaign[]
function setup(zone:Campaign){
 const game=new Game()
 game.start(zone)
 game.wave=10
 game.next()
 const boss=game.enemies.find(e=>e.id===fronts[zone].boss)!
 const scene=new T.Scene(),fx=bossSignature(scene)
 const root=scene.getObjectByName('boss-invocation')!
 const pieces=scene.getObjectByName('boss-talismans') as T.InstancedMesh
 const strokes=scene.getObjectByName('boss-strokes') as T.Mesh
 function draw(low=false,reduced=false){
  fx.update(boss,zone,reduced,low)
  const count=strokes.geometry.drawRange.count
  const index=strokes.geometry.getIndex()!
  expect(count).toBeLessThanOrEqual(index.count)
  expect(pieces.count).toBeLessThanOrEqual(pieces.instanceMatrix.count)
  expect(pieces.instanceMatrix.array.every(Number.isFinite)).toBe(true)
  expect(strokes.geometry.attributes.position.array.every(Number.isFinite)).toBe(true)
  expect(fx.triangles).toBeLessThan(3600)
  expect(new T.Raycaster().intersectObject(root,true)).toHaveLength(0)
  return fx.triangles
 }
 return {boss,fx,scene,root,strokes,pieces,draw}
}

test.each(zones)('%s warning, attack, interrupt, recovery and ending share two non-interactive draws',zone=>{
 const {fx,boss,root,draw,scene,strokes,pieces}=setup(zone)
 boss.critical=false
 expect(draw()).toBe(0)
 expect(root.visible).toBe(false)
 boss.critical=true
 boss.attack=.52
 expect(draw()).toBeGreaterThan(0)
 expect(fx.stage).toBe('warning')
 const data=strokes.geometry.attributes.position
 const poses=pieces.instanceMatrix
 boss.critical=false
 boss.lastSurge=boss.age
 expect(draw()).toBeGreaterThan(0)
 expect(fx.stage).toBe('release')
 boss.age+=1
 expect(draw()).toBe(0)
 boss.phase=1
 awaken(boss,0)
 awaken(boss,1)
 const full=draw()
 expect(fx.stage).toBe('ritual')
 expect(draw(true)).toBeLessThan(full)
 expect(strokes.geometry.attributes.position).toBe(data)
 expect(pieces.instanceMatrix).toBe(poses)
 expect(counter(boss,3)).toBe(true)
 expect(draw()).toBeGreaterThan(0)
 expect(fx.stage).toBe('break')
 expect(fx.pieces).toBe(0)
 expect(draw(false,true)).toBe(0)
 awaken(boss,1.2)
 expect(draw()).toBe(0)
 boss.phase=2
 awaken(boss,0)
 boss.hidden=true
 expect(draw()).toBe(0)
 boss.hidden=false
 expect(draw()).toBeGreaterThan(0)
 boss.hp=0
 expect(draw()).toBe(0)
 expect(root.visible).toBe(false)
 fx.update(undefined,zone,false,false)
 expect(fx.stage).toBe('quiet')
 fx.dispose()
 expect(scene.children).toHaveLength(0)
})

test.each(zones)('%s charge is stationary when frozen or reduced and follows the game clock otherwise',zone=>{
 const {boss,draw,strokes,pieces}=setup(zone)
 const snapshot=()=>[strokes.geometry.attributes.position.array.slice(),pieces.instanceMatrix.array.slice()]
 boss.phase=2
 awaken(boss,0)
 awaken(boss,1)
 draw()
 const initial=snapshot()
 boss.frozen=1
 awaken(boss,.5)
 draw()
 expect(snapshot()).toEqual(initial)
 boss.frozen=0
 boss.age+=.5
 awaken(boss,.5)
 draw()
 expect(snapshot()).not.toEqual(initial)
 draw(false,true)
 const still=snapshot()
 boss.age+=1
 awaken(boss,1)
 draw(false,true)
 expect(snapshot()).toEqual(still)
})

test.each(['mountain','coast','heaven'] as const)('%s telegraphs reach the real projectile sockets at both thresholds',zone=>{
 const {boss,draw,pieces,fx}=setup(zone)
 for(const phase of [1,2]){
  boss.phase=phase
  awaken(boss,0)
  awaken(boss,ritualTime(phase)-.00001)
  draw()
  const launched:(typeof boss)[]=[]
  const hp=boss.hp
  expect(awaken(boss,.001)).toBe('release')
  unleash(zone,boss,id=>{
   const shot={...boss,id,age:0}
   launched.push(shot)
   return shot
  })
  expect(fx.pieces).toBe(launched.length)
  for(const [i,shot] of launched.entries()){
   const m=new T.Matrix4()
   pieces.getMatrixAt(i,m)
   const pos=new T.Vector3().setFromMatrixPosition(m).add(boss)
   expect(pos.distanceTo(shot.launch!)).toBeLessThan(.0001)
  }
  expect(boss.hp).toBe(hp)
  draw()
  expect(fx.stage).toBe('release')
  expect(fx.pieces).toBe(0)
 }
})
