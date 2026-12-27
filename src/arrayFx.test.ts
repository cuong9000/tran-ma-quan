import {expect,test} from 'vitest'
import * as T from 'three'
import {Game} from './game'
import {defenceFx} from './defenceFx'
import {arrayFx} from './arrayFx'
import type {DefencePost} from './arrayFx'

function pipeline():DefencePost{
 return {root:new T.Group(),depth:{
  uDepth:{value:null},uScreen:{value:new T.Vector2(1280,720)},
  uNear:{value:.05},uFar:{value:550},uHasDepth:{value:0}
 }}
}

test('seal uses shared post-pass depth, stays on the correct surface and stops when hidden',()=>{
 const scene=new T.Scene(),post=pipeline()
 const effects=arrayFx(scene,post),g=new Game()
 g.startPass('coast');g.next()
 effects.update(g,true,false,false)
 expect(post.root.children[0].visible).toBe(false)
 g.garrison.ward=1
 g.command.formation='lotus'
 g.command.fieldAge=13.9
 effects.update(g,true,false,false)
 const group=post.root.children[0]
 expect(scene.children).toHaveLength(0)
 expect(group.visible).toBe(true)
 expect(group.children).toHaveLength(2)
 const ground=group.children[0] as T.Mesh<T.BufferGeometry,T.ShaderMaterial>
 const u=ground.material.uniforms
 expect(u.uDepth).toBe(post.depth.uDepth)
 expect(u.site.value.w).toBe(1)
 expect(u.type.value).toBe(2)
 expect(u.beat.value.y).toBeGreaterThan(.99)
 g.command.fieldAge=.01
 effects.update(g,true,false,false)
 expect(u.beat.value.z).toBe(1)
 effects.update(g,true,true,false)
 expect(u.beat.value.y+u.beat.value.z).toBe(0)
 g.startPass('heaven');g.next()
 g.garrison.ward=1
 effects.update(g,true,false,false)
 expect(u.site.value.y).toBeGreaterThan(5)
 expect(u.site.value.w).toBe(0)
 effects.update(g,false,false,false)
 expect(group.visible).toBe(false)
 effects.dispose()
 expect(post.root.children).toHaveLength(0)
})

test('all elemental tower models, forked trails, impacts and a raid fit the six shared batches',()=>{
 const scene=new T.Scene(),post=pipeline()
 const camera=new T.PerspectiveCamera(62,16/9,.05,550)
 const fx=defenceFx(scene,camera,post),g=new Game()
 g.startPass('coast');g.wave=7;g.next();g.update(3)
 expect(g.breach.target?.kind).toBe('ram')
 g.garrison.ward=1
 g.garrison.tower=2
 g.garrison.volleys=[{x:0,y:1,z:-15,age:.17,tower:true,damage:36,side:1}]
 g.command.towerImpact={x:0,y:1,z:-23,age:.17}
 camera.position.y=19.5
 camera.rotation.x=-.55
 camera.updateMatrixWorld()
 const groups=scene.children[0].children as T.InstancedMesh[]
 expect(groups).toHaveLength(6)
 const signatures=new Set<string>()
 for(const key of ['arrow','flame','thunder','ice'] as const){
  g.command.towerType=key
  for(const reduced of [false,true])for(const low of [false,true]){
   fx.update(g,false,reduced,low)
   for(const batch of groups){
    expect(batch.count).toBeLessThanOrEqual(batch.instanceMatrix.count)
    expect(batch.instanceMatrix.array.every(Number.isFinite)).toBe(true)
   }
   if(!reduced&&!low)signatures.add(groups.map(b=>b.count).join(','))
  }
 }
 expect(signatures.size).toBe(4)
 g.pause()
 fx.update(g,false,false)
 const frozen=groups[0].instanceMatrix.array.slice()
 g.update(4)
 fx.update(g,false,false)
 expect(groups[0].instanceMatrix.array).toEqual(frozen)
 fx.update(g,true,false)
 expect(scene.children[0].visible).toBe(false)
 expect(post.root.children[0].visible).toBe(false)
 fx.dispose()
 expect(post.root.children).toHaveLength(0)
 expect(scene.children).toHaveLength(0)
})
