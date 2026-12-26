import {expect,test} from 'vitest'
import {Box3,Mesh,MeshStandardMaterial,Raycaster,Vector3} from 'three'
import {enemyModel} from './models'
import {pose} from './actors'
import {Game} from './game'
import {dress,scales} from './spiritSurface'
import {spiritFrame} from './spiritFx'
import {flyingBlades} from './spiritSeal'

test('charge loops independently and neither transient can cross atlas rows into another effect',()=>{
 expect(spiritFrame('charge',0)).toBe(0)
 expect(spiritFrame('charge',1.6)).toBe(0)
 for(const t of [-.01,0,.26,.66,1,1.59,1.6,99]){
  const charge=spiritFrame('charge',t),cut=spiritFrame('cut',t),burst=spiritFrame('release',t)
  expect(charge).toBeGreaterThanOrEqual(0)
  expect(charge).toBeLessThan(24)
  expect(cut).toBeGreaterThanOrEqual(24)
  expect(cut).toBeLessThan(40)
  expect(burst).toBeGreaterThanOrEqual(40)
  expect(burst).toBeLessThan(64)
 }
})

test('ornamental sword vertices form a raised spine and retain their tint',()=>{
 const g=flyingBlades()
 const {position,color}=g.attributes
 expect(position.count).toBe(color.count)
 expect(position.count%3).toBe(0)
 g.computeBoundingBox()
 expect(g.boundingBox!.max.z).toBeGreaterThan(g.boundingBox!.min.z)
 g.dispose()
})

test('Hắc Vệ retains an emissive mask in the shared opaque armour batch',()=>{
 const guards=[0,1].map(()=>dress(enemyModel('dread_guard'),'dread_guard'))
 const body=guards[0].getObjectByName('body') as Mesh
 expect(body.material).toBe(scales)
 expect(body.material).toBeInstanceOf(MeshStandardMaterial)
 const c=body.geometry.getAttribute('color')
 expect(c.itemSize).toBe(4)
 expect(new Set(Array.from({length:c.count},(_,i)=>c.getW(i)))).toEqual(new Set([0,1]))
 expect((guards[1].getObjectByName('body') as Mesh).geometry).toBe(body.geometry)
})

test('the new material pass preserves the golden core and the aiming ray throughout the slam',()=>{
 const game=new Game()
 game.start('abyss')
 game.wave=10
 game.next()
 game.update(8)
 const e=game.enemies[0]
 for(const ward of [...game.enemies])if(ward.id==='abyss_ward')while(ward.hp)game.hit(ward,1,false)
 const model=dress(enemyModel(e.id),e.id)
 const weak=model.getObjectByName('weak') as Mesh
 const eye=new Vector3(0,7,0)
 for(let frame=0;frame<14;frame++){
  pose(model,e,false)
  model.updateMatrixWorld()
  expect(weak.visible).toBe(true)
  const to=new Box3().setFromObject(weak).getCenter(new Vector3()).sub(eye).normalize()
  const first=new Raycaster(eye,to).intersectObject(model,true).find(o=>o.object.visible)
  expect(first?.object).toBe(weak)
  game.update(.2)
 }
})
