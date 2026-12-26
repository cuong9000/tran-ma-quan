import {test,expect} from 'vitest'
import * as T from 'three'
import {createMagic} from './magic'
import {createPyro} from './pyro'
import {pose,DragonFall} from './actors'
import {heart} from './longvuong'
import {createTsunami} from './tsunami'
import {enemyModel} from './models'
import {Game} from './game'

function fixture(){
 const root=new T.Group(),depth={
  uDepth:{value:null},uScreen:{value:new T.Vector2(960,540)},
  uHasDepth:{value:0},uNear:{value:.05},uFar:{value:550}
 }
 const magic=createMagic(root,depth),pyro=createPyro(root,depth)
 return {root,pyro,magic,update(dt:number,clear=false){magic.update(dt,clear);pyro.update(dt,clear)}}
}
test('the chest gem stays the first ray hit while the head and arms move',()=>{
 const g=new Game()
 g.start();g.wave=10;g.next()
 const e=g.enemies.find(e=>e.def.isBoss)!
 const model=enemyModel(e.id),gem=model.getObjectByName('weak')! as T.Mesh<T.SphereGeometry,T.ShaderMaterial>
 const ray=new T.Raycaster()
 ray.ray.origin.set(0,7,0)
 for(const t of [2,3,.27,.32,1.52,18,2,5]){
  g.update(t);pose(model,e,false);model.updateMatrixWorld()
  expect(gem.material.uniforms.power.value).toBe(Number(e.weak))
  expect(gem.position.distanceTo(heart)).toBeLessThan(1e-5)
  ray.ray.direction.copy(heart).applyMatrix4(model.matrixWorld).sub(ray.ray.origin).normalize()
  expect(ray.intersectObject(model)[0]?.object.name).toBe('weak')
 }
})
test('the boss sinking sequence releases only its own mesh and survives pooled record reuse',()=>{
 const g=new Game()
 g.start();g.wave=10;g.next();g.update(6)
 const e=g.enemies[0],model=enemyModel(e.id),uid=e.uid
 const retired:T.Group[]=[],fall=new DragonFall(m=>retired.push(m))
 while(e.hp)g.hit(e,1,false)
 fall.begin(e)
 expect(fall.take(model,uid+1)).toBe(false)
 expect(fall.take(model,uid)).toBe(true)
 g.update(2)
 expect(fall.snapshot!.uid).toBe(uid)
 expect(g.state).toBe('combat')
 fall.update(1,false)
 const y=model.position.y
 fall.update(0,false)
 expect(model.position.y).toBe(y)
 fall.update(1.56,false)
 expect(retired).toEqual([model])
 expect(fall.snapshot).toBeUndefined()
})
test('freeze holds the tsunami and the warning until damage resolves, reduced effects hide it',()=>{
 const g=new Game()
 g.start();g.wave=10;g.next();g.update(6.5)
 const e=g.enemies[0],root=new T.Group()
 const fx=createTsunami(root,{uDepth:{value:null},uScreen:{value:new T.Vector2(800,600)},uNear:{value:.05},uFar:{value:550},uHasDepth:{value:0}})
 const wave=root.getObjectByName('Tsunami') as T.Mesh<T.BufferGeometry,T.ShaderMaterial>
 fx.update(e,0,false)
 const t=wave.material.uniforms.travel.value
 expect(wave.visible).toBe(true)
 g.skill(0);g.update(4)
 fx.update(e,0,false)
 expect(wave.material.uniforms.travel.value).toBe(t)
 expect(g.hp).toBe(1000)
 g.update(.51)
 expect(g.hp).toBe(895)
 fx.update(e,0,true)
 expect(root.children[0].visible).toBe(false)
 fx.dispose()
 expect(root.children).toHaveLength(0)
})
test('combat effects remain bounded under simultaneous casts, freeze, expire and release all objects',()=>{
 const {root,pyro,magic,update}=fixture()
 const point=new T.Vector3()
 for(let i=0;i<24;i++){
  point.set(i-12,i%2,-20-i)
  magic.cast(point,true,i%2===0,i===0)
  if(i<5)magic.cast(point,false,true,false)
  if(i<16)pyro.explode(point,'ship')
 }
 update(.16)
 function snapshot(){
  return root.children.map(child=>{
   const mesh=child as T.Mesh
   const g=mesh.geometry
   const data=Object.values(g.attributes).map(attr=>Array.from(attr.array))
   if(mesh instanceof T.InstancedMesh){
    expect(mesh.count).toBeLessThanOrEqual(mesh.instanceMatrix.count)
    data.push(Array.from(mesh.instanceMatrix.array))
   }
   if(g instanceof T.InstancedBufferGeometry){
    const streams=Object.values(g.attributes).filter(a=>a instanceof T.InstancedBufferAttribute)
    expect(streams.length).toBeGreaterThan(0)
    for(const attr of streams)expect(g.instanceCount).toBeLessThanOrEqual(attr.count*attr.meshPerAttribute)
   }
   for(const arr of data)expect(arr.every(Number.isFinite)).toBe(true)
   return data
  })
 }
 const frozen=snapshot()
 update(0)
 expect(snapshot()).toEqual(frozen)
 expect(root.children.filter(c=>c.visible).length).toBeGreaterThan(3)
 update(.34);snapshot()
 update(3.51)
 expect(root.children.every(c=>!c.visible)).toBe(true)
 pyro.explode(point,'critical');magic.cast(point,true,true,false)
 update(.19);update(0,true)
 expect(root.children.every(c=>!c.visible)).toBe(true)
 pyro.dispose();magic.dispose()
 expect(root.children).toHaveLength(0)
})
test('killing one frozen target melts only its ice before the four-second thaw',()=>{
 const {root,magic,update}=fixture()
 const one=new T.Vector3(-5,1,-32),two=new T.Vector3(9,0,-25)
 magic.cast(one,true,false,false);magic.cast(two,true,true,false)
 update(.65)
 const seal=root.children[0] as T.InstancedMesh
 expect(seal.count).toBe(2)
 magic.thaw(one)
 update(.46)
 expect(seal.count).toBe(1)
 update(2.9)
 expect(seal.count).toBe(0)
})
