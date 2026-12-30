import * as T from 'three'
import {expect,test} from 'vitest'
import {guardianFx} from './guardianFx'
import {createGuardian} from './guardianCombat'
import {summonsList,summons,recall,lifetime,windup} from './command'
import {guardianSpawn,passLens,passPitch} from './guardianFormation'
import {migrate,restore,snapshot} from './save'
import {commandPanel} from './commandPanel'
import {Game} from './game'
import {beachEye} from './shore'

const fronts=['coast','mountain','grove','heaven','abyss'] as const

test.each(summonsList)('%s · summoning, impact, pausing and disposal share a bounded set of draws',id=>{
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(52,16/9,.05,550)
 const g=new Game(),fx=guardianFx(scene,cam)
 const batches:T.InstancedMesh[]=[]
 scene.traverse(o=>{if(o instanceof T.InstancedMesh)batches.push(o)})
 expect(batches).toHaveLength(7)
 const group=scene.children[0]
 const mantle=group.getObjectByName('guardian · mantle') as T.Mesh
 const glints=group.getObjectByName('guardian · glints') as T.Mesh
 const effects=scene.children.slice(1) as T.Mesh[]
 expect(effects).toHaveLength(2)
 let disposed=0
 const all=[...batches,mantle,glints,...effects]
 for(const m of all)m.geometry.addEventListener('dispose',()=>disposed++)
 const world=new T.Matrix4(),p=new T.Vector3()
 for(const zone of fronts){
  g.startPass(zone)
  g.next()
  const active=g.command.active=createGuardian(id,0,zone)
  active.x=4;active.y=2;active.z=-40
  cam.position.y=g.beach?beachEye:7
  cam.fov=passLens[zone]
  cam.rotation.set(T.MathUtils.degToRad(passPitch[zone]),0,0)
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld()
  for(const reduced of [false,true]){
   for(const low of [true,false]){
    let previous=NaN
    for(const age of [.11,.45,.66,.82,1.08,1.91,3.62,9.9]){
     active.age=age
     active.pulse=age<.65?99:(age-.65)%1.45
     fx.update(g,false,reduced,low)
     expect(group.visible).toBe(true)
     let triangles=0
     for(const m of batches){
      expect(m.count).toBeLessThanOrEqual(m.instanceMatrix.count)
      expect(m.instanceMatrix.array.every(Number.isFinite)).toBe(true)
      triangles+=(m.geometry.index?.count??m.geometry.attributes.position.count)*m.count/3
     }
     triangles+=mantle.geometry.drawRange.count/3
     triangles+=glints.geometry.drawRange.count/3
     expect(glints.geometry.attributes.radiance.array.every(Number.isFinite)).toBe(true)
     expect(triangles).toBeLessThan(low?20000:32000)
     for(const m of effects)if(m.visible){
      expect(m.geometry.attributes.position.array.every(Number.isFinite)).toBe(true)
      expect(Math.min(m.geometry.drawRange.count,m.geometry.index!.count)/3).toBeLessThan(800)
     }
     const body=batches[0]
     if(mantle.visible)world.copy(mantle.matrix)
     else body.getMatrixAt(0,world)
     p.setFromMatrixPosition(world).project(cam)
     const flank=(id==='phoenix'||id==='immortal'?1:-1)*p.x
     expect(flank).toBeGreaterThan(.12)
     expect(flank).toBeLessThan(1.02)
     if(reduced&&Number.isFinite(previous))expect(p.x).toBe(previous)
     previous=p.x
    }
   }
  }
  g.pause()
  fx.update(g,false,false,false)
  expect(group.visible).toBe(true)
  g.command.active=undefined
  fx.update(g,false,false,false)
  expect(group.visible).toBe(false)
  expect(effects.some(m=>m.visible)).toBe(false)
 }
 fx.dispose()
 expect(scene.children).toHaveLength(0)
 expect(disposed).toBe(all.length)
})

test.each(summonsList)('%s · shore size, launch pose and patrol are stable at every gate',id=>{
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(62,16/9,.05,550)
 const g=new Game(),fx=guardianFx(scene,cam)
 const point=new T.Vector3(),ndc=new T.Vector3()
 for(const low of [false,true]){
  let reference=0
  for(const zone of fronts){
   g.startCampaign(zone,49);g.wave=4;g.kills=200;g.next()
   cam.position.y=g.beach?beachEye:7
   cam.fov=passLens[zone]
   cam.rotation.set(T.MathUtils.degToRad(passPitch[zone]),0,0)
   cam.updateProjectionMatrix();cam.updateMatrixWorld()
   expect(g.command.summon(g,id)).toBe(true)
   const s=g.command.active!
   expect(s.position).toEqual(guardianSpawn(zone,id,0))
   fx.update(g,false,true,low)
   point.setFromMatrixPosition(fx.transform)
   expect(point.distanceTo(new T.Vector3(s.position.x,s.position.y,s.position.z))).toBeLessThan(1e-9)
   ndc.copy(point).project(cam)
   const side=id==='phoenix'||id==='immortal'?1:-1
   expect(ndc.x*side).toBeGreaterThan(.16)
   expect(ndc.x*side).toBeLessThan(.54)
   expect(Math.abs(ndc.y)).toBeLessThan(.41)
   const h=fx.transform.getMaxScaleOnAxis()*cam.projectionMatrix.elements[5]/-point.applyMatrix4(cam.matrixWorldInverse).z
   if(g.beach)reference=h
   expect(Math.abs(h/reference-1)).toBeLessThan(.05)
   const fixed=fx.transform.clone()
   cam.rotation.y=1.23;cam.fov=29;cam.updateProjectionMatrix();cam.updateMatrixWorld()
   fx.update(g,false,true,low)
   fx.transform.elements.forEach((v,i)=>expect(v).toBeCloseTo(fixed.elements[i],9))
  }
 }
 fx.dispose()
})

for(const zone of fronts)test.each(summonsList)(zone+' · %s · call, fight, resume and recall with the same skills',id=>{
 const g=new Game()
 g.startCampaign(zone,49);g.wave=3;g.kills=200;g.next()
 g.update(g.beach?14:8)
 const c=g.command,before=c.souls(g)
 const ui=commandPanel(g)
 for(const key of summonsList)expect(ui).toContain('data-a="inspect-'+key+'"')
 expect(c.summon(g,id)).toBe(true)
 expect(c.souls(g)).toBe(before-summons[id].cost)
 expect(c.active?.duration).toBe(lifetime)
 expect(c.cooldown).toBe(recall)
 g.update(windup+.01)
 expect(c.active?.strikes).toBe(1)
 expect(c.active?.pulse).toBeLessThan(.02)
 g.state='intermission'
 const checkpoint=migrate(JSON.parse(JSON.stringify(snapshot(g,0))))!
 const copy=new Game()
 copy.start(zone);restore(copy,checkpoint)
 const next=copy.command
 expect(next.active?.position).toEqual(guardianSpawn(zone,id,next.active!.age))
 expect(next.active?.hp).toBe(c.active?.hp)
 expect(next.cooldown).toBeCloseTo(c.cooldown)
 copy.next()
 for(const order of ['attack','defend'] as const)expect(next.issue(copy,order)).toBe(true)
 expect(next.withdraw(copy)).toBe(true)
 expect(next.summon(copy,id)).toBe(false)
 expect(next.cooldown).toBeGreaterThan(0)
})
