import * as T from 'three'
import {expect,test} from 'vitest'
import {Game,type Enemy} from './game'
import {unitRanks,usesRanks} from './unitRanks'
import {enemyModel} from './models'
import {pose} from './actors'
import {campaigns,finalWave} from './pass'
import {campaignPressure} from './balance.json'
import {regionalWave} from './regionalAssault'
import {creature} from './campaigns'

function start(id:'abyss'|'mountain'|'heaven',wave:number=finalWave){
 const g=new Game()
 g.startPass(id)
 g.wave=wave
 g.kills=campaigns[id].totals[wave-1]
 g.next(300)
 return g
}

test('mountain heavy units share batches without changing the muzzle ray or the lit core',()=>{
 const g=start('mountain')
 g.update(9)
 const heavies=g.enemies.filter(e=>['bull_demon','catapult','cavalry'].includes(e.id))
 expect(new Set(heavies.map(e=>e.id)).size).toBe(3)
 const scene=new T.Scene(),units=unitRanks(scene)
 for(const e of heavies){
  expect(usesRanks(e)).toBe(true)
  units.clear()
  const m=enemyModel(creature(e))
  pose(m,e,false)
  m.updateMatrixWorld()
  units.add(m,e)
  scene.updateMatrixWorld()
  const original:T.Mesh[]=[]
  m.traverseVisible(obj=>{if(obj instanceof T.Mesh)original.push(obj)})
  const target=original.find(o=>o.name==='weak')??original[0]
  const pos=new T.Box3().setFromObject(target).getCenter(new T.Vector3())
  const origin=new T.Vector3(0,7,0),ray=new T.Raycaster(origin,pos.sub(origin).normalize())
  const live=ray.intersectObjects(original,false),shown=ray.intersectObjects(scene.children.filter(b=>b.visible))
  expect(live.length).toBeGreaterThan(0)
  expect(shown.length,creature(e)).toBeGreaterThan(0)
  expect(shown[0].distance).toBeCloseTo(live[0].distance,3)
 }
 units.dispose()
})

test('culling tracks the camera, retains offscreen shadow casters and drops them on low quality',()=>{
 const scene=new T.Scene(),units=unitRanks(scene)
 const camera=new T.PerspectiveCamera(45,1,.1,80)
 const m=new T.Group(),part=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial())
 m.add(part)
 m.position.set(3,0,-3)
 m.updateMatrixWorld()
 const e={id:'blood_hawk'} as Enemy
 const light=new T.DirectionalLight()
 light.position.set(0,12,0)
 const active=(withShadow:boolean)=>{
  camera.updateMatrixWorld()
  units.clear(camera,withShadow?light:undefined)
  units.add(m,e)
  return scene.children.some(n=>n.visible)
 }
 expect(active(false)).toBe(false)
 expect(active(true)).toBe(false)
 part.castShadow=true
 expect(active(true)).toBe(true)
 expect(active(false)).toBe(false)
 camera.lookAt(m.position)
 expect(active(false)).toBe(true)
 camera.lookAt(0,0,-1)
 expect(active(false)).toBe(false)
 units.dispose()
 part.geometry.dispose()
 part.material.dispose()
 light.dispose()
})

test('breaking both wards rewards focused shots until the emperor summons replacements',()=>{
 const g=start('abyss')
 const boss=g.enemies.find(e=>e.id==='demon_emperor')!
 const normal=Math.round(g.stats(0).damage*(1-boss.def.armor))
 const shielded=g.hit(boss,0,false)
 const wards=g.enemies.filter(e=>e.id==='abyss_ward')
 expect(wards).toHaveLength(2)
 for(const ward of wards){
  for(let i=0;ward.hp>0&&i<10;i++)g.hit(ward,2,false)
  expect(ward.hp).toBe(0)
 }
 expect(boss.seals).toBe(0)
 expect(g.hit(boss,0,false)).toBe(Math.round(normal*(1+campaignPressure.abyss.exposedBonus)))
 boss.hp=Math.floor(boss.maxHp*.64)
 g.update(8)
 expect(boss.seals).toBe(2)
 expect(g.hit(boss,0,false)).toBe(shielded)
})

test('late packets pair flying escorts with ground troops and preserve the opening waves',()=>{
 for(const zone of ['grove','abyss'] as const){
  const squads=regionalWave(zone,finalWave).packets
  expect(squads.filter(pack=>pack.includes('blood_hawk')).length).toBeGreaterThan(0)
  expect(squads.every(pack=>pack.length<=3&&new Set(pack).size===pack.length)).toBe(true)
 }
 expect(regionalWave('heaven',3).packets.some(pack=>pack.includes('sword_circle'))).toBe(false)
 const g=start('heaven',4)
 const fox=g.enemies.find(e=>e.id==='cloud_fox')!
 expect(fox.maxHp).toBe(Math.ceil(fox.def.hp*campaignPressure.heaven.foxHealth))
})
