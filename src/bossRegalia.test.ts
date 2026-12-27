import * as T from 'three'
import {expect,test} from 'vitest'
import {Game} from './game'
import {fronts} from './assault'
import type {Campaign} from './campaigns'
import {enemyModel} from './models'
import {pose} from './actors'
import {adornBoss,animateBoss} from './bossRegalia'

const campaigns=Object.keys(fronts) as Campaign[]
const fit=(id:string)=>{
 const model=enemyModel(id)
 adornBoss(model,id)
 return model
}
function ornaments(model:T.Group){
 const result:T.Mesh[]=[]
 model.traverse(n=>{if(n instanceof T.Mesh&&n.userData.ornament)result.push(n)})
 return result
}

test.each(campaigns)('%s final boss shares one extra geometry between both joints and pooled models',zone=>{
 const {boss}=fronts[zone],m=fit(boss)
 adornBoss(m,boss)
 const parts=ornaments(m)
 expect(parts).toHaveLength(2)
 const [a,b]=parts
 expect(a.scale.x).toBe(-b.scale.x)
 expect(b.geometry).toBe(a.geometry)
 expect(b.material).toBe(a.material)
 expect(ornaments(fit(boss))[0].geometry).toBe(a.geometry)
 expect(a.geometry.index!.count*2/3).toBeLessThan(4500)
 const {normal,color,position}=a.geometry.attributes
 expect(position.count).toBe(color.count)
 for(const data of [normal,color,position])expect(data.array.every(Number.isFinite)).toBe(true)
 expect(m.getObjectByName('weak')).toBeDefined()
})

test.each(campaigns)('%s retains a clear core through wind-up, impact and recovery, with a still reduced pose',zone=>{
 const game=new Game()
 game.start(zone)
 game.wave=10
 game.next()
 const e=game.enemies.find(enemy=>enemy.id===fronts[zone].boss)!
 const m=fit(e.id),parts=ornaments(m)
 const eye=new T.Vector3(0,7,0)
 const core=m.getObjectByName('weak')!
 e.x=0;e.z=-37;e.weak=true
 function sample(reduced=false){
  pose(m,e,reduced)
  animateBoss(m,e,reduced)
  m.updateMatrixWorld()
  const aim=new T.Box3().setFromObject(core).getCenter(new T.Vector3())
  const ray=new T.Raycaster(eye,aim.sub(eye).normalize())
  expect(ray.intersectObject(m,true).filter(h=>h.object.visible)[0].object).toBe(core)
  // Check the actual silhouette, even with the decorative hit filter bypassed.
  for(const part of parts){
   const hits:T.Intersection[]=[]
   T.Mesh.prototype.raycast.call(part,ray,hits)
   expect(hits).toHaveLength(0)
   expect(part.matrixWorld.elements.every(Number.isFinite)).toBe(true)
  }
  return parts.map(part=>part.rotation.toArray())
 }
 e.age=10;e.attack=.42;e.critical=true
 const charged=sample(),still=sample(true)
 expect(charged).not.toEqual(still)
 expect(sample()).toEqual(charged)
 e.critical=false;e.attack=5;e.lastSurge=e.age
 const release=sample()
 expect(release).not.toEqual(charged)
 e.age+=1
 expect(sample()).not.toEqual(release)
 expect(sample(true)).toEqual(still)
})

test('other units and mini-bosses do not allocate final-boss ornaments',()=>{
 for(const id of ['siege_ram','bull_demon','blood_marshal','shade','cloud_fox']){
  expect(ornaments(fit(id))).toHaveLength(0)
 }
})
