import {expect,test} from 'vitest'
import * as T from 'three'
import {Game} from './game'
import type {Campaign} from './campaigns'
import {bandSize,companies,sidestepTell,Warband} from './warband'
import {warbandModels} from './warbandModels'

function battle(id:Campaign,wave=3){
 const g=new Game()
 g.startPass(id)
 g.wave=wave
 g.next(300)
 return g
}

test.each(Object.keys(companies) as Campaign[])('%s keeps objective IDs and only equips active frontliners',id=>{
 const g=battle(id)
 const roles=new Set<string>(),sides=new Set<number>()
 for(let tick=0;tick<44;tick++){
  g.update(.5)
  const band=g.enemies.filter(e=>e.warband)
  expect(band.length).toBeLessThanOrEqual(bandSize)
  expect(band.filter(e=>e.warband!.role==='chief').length).toBeLessThanOrEqual(1)
  for(const e of band){
   const w=e.warband!
   expect(e.id).toBe(companies[id].body)
   expect(e.def.name).toBe(companies[id][w.role])
   expect(!!(e.def.isBoss||e.miniBoss||e.arrival||e.reserve||e.launch||e.hidden)).toBe(false)
   roles.add(w.role)
   sides.add(w.side)
  }
 }
 expect(roles).toEqual(new Set(['blade','guard','chief']))
 expect(sides).toEqual(new Set([-1,1]))
})

// Stationary path samples isolate lateral motion from the regional curves.
function formation(){
 const g=battle('grove')
 g.update(10)
 const original=g.enemies.find(e=>e.id==='thorn_imp'&&!e.warband)!
 g.warband=new Warband()
 g.enemies=Array.from({length:8},(_,i)=>({
  ...original,uid:i+1,x:i%2?4:-4,y:0,z:-40-i,hp:999,maxHp:999,
  arrival:undefined,reserve:undefined,hidden:false
 }))
 function move(dt:number){
  g.warband.beforeMove(g)
  g.warband.update(g,dt)
 }
 move(.1)
 move(1)
 move(.1)
 return {g,move,original}
}
test('wings converge without accumulating offsets, sidesteps allow the triggering hit and freeze suspends them',()=>{
 const {g,move}=formation()
 const e=g.enemies.find(e=>e.warband?.role==='blade')!,w=e.warband!
 const x=e.x,hp=e.hp
 expect(Math.abs(x)).toBeGreaterThan(4)
 g.hit(e,0,false)
 expect(e.hp).toBeLessThan(hp)
 expect(e.x).toBe(x)
 move(sidestepTell-.02)
 expect(e.x).toBe(x)
 e.frozen=1
 move(.5)
 expect(e.x).toBe(x)
 e.frozen=0
 move(.5)
 expect(Math.abs(e.x)).toBeGreaterThan(Math.abs(x)+2)
 for(let i=0;i<80;i++)move(.1)
 expect(e.x).toBeCloseTo(x)
 e.z=-12
 move(1)
 expect(Math.abs(e.x)).toBeCloseTo(4)
})
test('the warning precedes armor, freezing the captain stops protection and death lasts the wave',()=>{
 const {g,move,original}=formation()
 const chief=g.enemies.find(e=>e.warband?.role==='chief')!
 const e=g.enemies.find(e=>e.warband?.role==='blade')!
 const base=original.def.armor
 expect(chief.maxHp).toBe(e.maxHp*2)
 expect(chief.hp).toBe(chief.maxHp)
 move(.5)
 expect(g.warband.warning).toContain('Băng')
 expect(e.def.armor).toBe(base)
 move(1.5)
 expect(e.def.armor).toBeGreaterThan(base)
 expect(original.def.armor).toBe(base)
 chief.frozen=1
 move(.05)
 expect(e.def.armor).toBe(base)
 g.enemies.splice(g.enemies.indexOf(chief),1)
 move(.1)
 expect(g.enemies.some(e=>e.warband?.role==='chief')).toBe(false)
 g.wave++
 move(.1)
 expect(g.enemies.some(e=>e.warband?.role==='chief')).toBe(true)
})
test('three bounded instanced batches clear and dispose independently of the actors',()=>{
 const {g}=formation(),scene=new T.Scene(),actor=new T.Group()
 const chief=g.enemies.find(e=>e.warband?.role==='chief')!
 actor.position.set(11,8,-18)
 actor.updateMatrixWorld()
 const models=warbandModels(scene,new Map([[chief.uid,actor]]))
 const batches=scene.children as T.InstancedMesh[]
 expect(batches).toHaveLength(3)
 for(const low of [false,true]){
  models.update(g,false,low,low)
  expect(batches.every(m=>m.isInstancedMesh&&m.visible&&m.count>0)).toBe(true)
  expect(batches.reduce((n,m)=>n+m.count,0)).toBe(g.enemies.filter(e=>e.warband).length)
  expect(batches.every(m=>m.instanceMatrix.array.every(Number.isFinite))).toBe(true)
  const matrix=new T.Matrix4()
  batches.find(m=>m.name==='warband-chief')!.getMatrixAt(0,matrix)
  expect(matrix.elements[12]).toBe(actor.position.x)
  expect(matrix.elements[14]).toBe(actor.position.z)
 }
 models.update(g,true,false,false)
 expect(batches.every(m=>!m.visible&&!m.count)).toBe(true)
 models.dispose()
 expect(scene.children).toHaveLength(0)
})
