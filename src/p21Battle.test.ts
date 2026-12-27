import {expect,test} from 'vitest'
import * as T from 'three'
import {Game,type Enemy} from './game'
import {Departures,pose} from './actors'
import {relics} from './relics'
import {unitRanks,usesRanks} from './unitRanks'
import {enemyModel} from './models'
import {passGold} from './pass'
import {campaignRewards} from './balance.json'
import {type Campaign} from './campaigns'

function target(){
 const g=new Game()
 g.startPass('grove')
 g.next()
 g.update(17)
 return g.enemies.find(e=>!e.reserve&&e.id==='thorn_imp')!
}

test('a killed unit detaches before its record returns to the enemy pool',()=>{
 const events:number[]=[],g=new Game()
 g.onFallen=e=>{
  expect(e.hp).toBe(0)
  expect(g.enemies).toContain(e)
  events.push(e.uid)
 }
 g.startPass('grove')
 g.next()
 g.update(17)
 const e=g.enemies.find(t=>!t.reserve&&t.id==='thorn_imp')!
 const id=e.uid
 while(e.hp)g.hit(e,2,true)
 g.hit(e,2,true)
 expect(events.filter(uid=>uid===id)).toHaveLength(1)
 expect(g.enemies).not.toContain(e)
})

test('batched deaths settle without drift and are bounded independently of live units',()=>{
 const e=target()
 const pool:T.Group[]=[],deaths=new Departures(m=>pool.push(m))
 const ranks=unitRanks(new T.Scene())
 const rig=enemyModel(e.id)
 for(let uid=1;uid<=14;uid++){
  const mesh=rig.clone()
  mesh.userData.enemy={...e,uid,hp:0}
  deaths.retire(mesh,uid,0,true,true)
  mesh.userData.enemy.uid+=100
 }
 expect(pool).toHaveLength(2)
 const ids:number[]=[]
 const draw=(m:T.Group,t:Enemy)=>{ids.push(t.uid);ranks.add(m,t)}
 deaths.update(.42,false,draw)
 expect(ids.sort((a,b)=>a-b)).toEqual(Array.from({length:12},(_,i)=>i+1))
 let depth=0
 deaths.update(.42,false,m=>{depth=m.position.z})
 deaths.update(.42,false,m=>expect(m.position.z).toBe(depth))
 expect(depth).toBeLessThan(0)
 deaths.update(1,false,draw)
 expect(pool).toHaveLength(14)
 ranks.dispose()
})

test('debris lands, respects low quality, expires and clears for reduced motion',()=>{
 const scene=new T.Scene(),layer=relics(scene)
 const e=target()
 for(let i=0;i<30;i++)layer.hit({...e,x:i*2,z:-30,uid:i},'grove',2)
 expect(layer.count).toBe(24)
 const mesh=scene.children[0] as T.InstancedMesh
 layer.update(2,false,false)
 expect(mesh.visible).toBe(false)
 layer.update(4,false,false)
 expect(mesh.count).toBe(24*8)
 layer.update(4,true,false)
 expect(mesh.count).toBe(12*5)
 expect([...mesh.instanceMatrix.array].every(Number.isFinite)).toBe(true)
 layer.update(20,false,false)
 expect(layer.count).toBe(0)
 layer.hit({...e,z:-45},'coast',20)
 expect(layer.count).toBe(0)
 layer.hit({...e,z:-22},'coast',20)
 layer.update(21,false,true)
 expect(mesh.visible).toBe(false)
 expect(layer.count).toBe(0)
 layer.dispose()
 expect(scene.children).toHaveLength(0)
})

test.each(['grove','heaven'] as Campaign[])('%s formations share draws without changing live hit geometry',region=>{
 const g=new Game(),scene=new T.Scene(),ranks=unitRanks(scene)
 g.startPass(region);g.next();g.update(24)
 const models=g.enemies.filter(e=>!e.reserve&&usesRanks(e)).map(e=>{
  const m=enemyModel(e.id)
  pose(m,e,false);m.updateMatrixWorld()
  ranks.add(m,e)
  return m
 })
 expect(models.length).toBeGreaterThan(2)
 let count=0
 for(const m of models)m.traverseVisible(n=>{if(n instanceof T.Mesh)count++})
 expect(scene.children.length).toBeLessThan(count)
 expect(scene.children.reduce((s,n)=>s+(n as T.InstancedMesh).count,0)).toBe(count)
 const ray=new T.Raycaster(),eye=new T.Vector3(0,7,0)
 for(const m of models){
  const target=new T.Box3().setFromObject(m).getCenter(new T.Vector3())
  ray.set(eye,target.sub(eye).normalize())
  const drawn=ray.intersectObjects(scene.children)[0]
  const geometry:T.Mesh[]=[]
  for(const rig of models)rig.traverseVisible(o=>{if(o instanceof T.Mesh)geometry.push(o)})
  const expected=ray.intersectObjects(geometry,false)[0]
  if(expected)expect(drawn?.distance).toBeCloseTo(expected.distance,3)
  else expect(drawn).toBeUndefined()
 }
 ranks.dispose()
})

test.each(Object.keys(campaignRewards) as Campaign[])('%s combo gold shown is the actual payout',id=>{
 for(let n=0;n<=5;n++){
  expect(passGold(id,18,n)-passGold(id,18,0)).toBe(passGold(id,0,n))
  expect(passGold(id,0,n)).toBeLessThanOrEqual(n)
 }
})

test.each(['blood_hawk','storm_hawk'])('%s keeps wing and wrist winding after batching',id=>{
 const e={...target(),id},m=enemyModel(id)
 const scene=new T.Scene(),ranks=unitRanks(scene)
 m.position.set(3,5,-26)
 m.rotation.set(.31,.42,-.16)
 m.getObjectByName('wing-1')!.getObjectByName('wrist')!.rotation.z=.54
 m.updateMatrixWorld()
 ranks.add(m,e)
 scene.updateMatrixWorld()
 const instance=new T.Matrix4()
 expect(scene.children.some(n=>n.scale.x<0)).toBe(true)
 for(const o of scene.children){
  const batch=o as T.InstancedMesh
  for(let i=0;i<batch.count;i++){
   batch.getMatrixAt(i,instance)
   expect(instance.determinant()).toBeGreaterThan(0)
   instance.premultiply(batch.matrixWorld)
   let matched=false
   m.traverseVisible(part=>{
    if(part instanceof T.Mesh&&part.geometry===batch.geometry&&
     instance.elements.every((v,j)=>Math.abs(v-part.matrixWorld.elements[j])<1e-5))matched=true
   })
   expect(matched).toBe(true)
  }
 }
 ranks.dispose()
})
