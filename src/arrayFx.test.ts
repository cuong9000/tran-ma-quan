import {expect,test} from 'vitest'
import * as T from 'three'
import {Game} from './game'
import {defenceFx} from './defenceFx'
import {arrayFx} from './arrayFx'
import type {DefencePost} from './arrayFx'
import {flightTime} from './garrison'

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

test('mixed wards share one seal with the correct signs on both sides, including low quality',()=>{
 const post=pipeline(),g=new Game(),fx=arrayFx(new T.Scene(),post)
 g.startPass('grove');g.next()
 g.garrison.sites=[
  {kind:'ward',art:'blades',level:1},
  {kind:'tower',art:'thunder',level:1},
  {kind:'ward',art:'lotus',level:2},
  {kind:'ward',art:'ward',level:2}
 ]
 g.command.fieldAge=5
 fx.update(g,true,false,true)
 const [disc,spires]=post.root.children[0].children as T.Mesh<T.BufferGeometry,T.ShaderMaterial>[]
 const {forms}=disc.material.uniforms
 expect(forms.value.toArray()).toEqual([1,1,2,0])
 expect(spires.visible).toBe(true)
 expect(spires.material.uniforms.forms).toBe(forms)
 g.garrison.sites[1]={kind:'ward',art:'ward',level:1}
 fx.update(g,true,true,false)
 expect(forms.value.toArray()).toEqual([1,0,2,0])
 fx.dispose()
})

test('four independent emplacements plus a sentry keep five distinct muzzle origins when switching detail',()=>{
 const scene=new T.Scene(),g=new Game(),fx=defenceFx(scene,new T.PerspectiveCamera())
 g.startPass('mountain');g.next()
 g.garrison.sites=Array.from({length:4},()=>({kind:'tower',level:1,art:'arrow'}))
 const shots=g.garrison.volleys=Array.from({length:5},(_,i)=>({
  age:0,x:i*3-6,y:1,z:-25,side:i<2||i===4?-1:1,tower:i!==4,damage:i===4?9:18,
  site:i===4?undefined:i,art:'arrow' as const
 }))
 fx.update(g,false,false,true)
 const bolts=scene.getObjectByName('garrison-bolts') as T.InstancedMesh
 const compact=scene.getObjectByName('compact-watchtowers') as T.SkinnedMesh
 const initial=compact.geometry
 const tip=(i:number)=>{
  const matrix=new T.Matrix4()
  bolts.getMatrixAt(i,matrix)
  return new T.Vector3(0,.51/1.57,0).applyMatrix4(matrix)
 }
 const origins=shots.map((_,i)=>{
  const site=scene.getObjectByName(i===4?'wall-sentry':'defence-site-'+i)!
  const gun=i===4?site:site.children.find(o=>o.name==='spirit-arrow-1')!
  const muzzle=gun.getObjectByName(i===4?'muzzle':'tower-muzzle')!.getWorldPosition(new T.Vector3())
  expect(tip(i).distanceTo(muzzle)).toBeLessThan(.00001)
  return muzzle
 })
 expect(bolts.count).toBe(5)
 for(let i=1;i<4;i++)expect(origins[i].x).toBeGreaterThan(origins[i-1].x+2)
 expect(origins[4].distanceTo(origins[0])).toBeGreaterThan(1.5)
 for(const shot of shots){shot.age=.2;shot.x+=1}
 g.run.seconds=.2
 fx.update(g,false,false,false)
 shots.forEach((v,i)=>{
  const expected=origins[i].clone().lerp(new T.Vector3(v.x,v.y,v.z),v.age/flightTime)
  expect(tip(i).distanceTo(expected)).toBeLessThan(.00001)
 })
 fx.update(g,false,false,true)
 expect(compact.geometry).toBe(initial)
 const older=compact.geometry
 g.garrison.sites[2]={kind:'tower',art:'thunder',level:2}
 fx.update(g,false,false,true)
 expect(compact.geometry).toBe(older)
 expect(scene.getObjectByName('defence-site-2')!.getObjectByName('spirit-thunder-2')).toBeDefined()
 const stable=compact.geometry
 fx.update(g,false,false,true)
 expect(compact.geometry).toBe(stable)
 fx.dispose()
 expect(scene.children).toHaveLength(0)
})

test('first construction clears unbuilt lookouts but leaves the free sentries in place',()=>{
 const scene=new T.Scene(),g=new Game(),fx=defenceFx(scene,new T.PerspectiveCamera())
 g.startPass('heaven');g.next()
 const visible=(name:string)=>{
  let count=0
  scene.traverseVisible(node=>{if(node.name===name)count++})
  return count
 }
 fx.update(g,false,false)
 expect(visible('Lầu gỗ')).toBe(2)
 g.garrison.sites[2]={kind:'ward',art:'lotus',level:1}
 fx.update(g,false,false)
 expect(visible('Lầu gỗ')).toBe(0)
 expect(visible('watch-guard')).toBe(2)
 g.garrison.sites[0]={kind:'tower',art:'ice',level:2}
 fx.update(g,false,false)
 expect(visible('Lầu gỗ')).toBe(0)
 expect(visible('watch-guard')).toBe(2)
 expect(visible('spirit-ice-2')).toBe(1)
 fx.dispose()
 expect(scene.children).toHaveLength(0)
})

test('inside pads clear the forward reticle and ultrawide view in every pass',()=>{
 const scene=new T.Scene(),g=new Game(),camera=new T.PerspectiveCamera(62,32/9,.05,550)
 const fx=defenceFx(scene,camera)
 for(const zone of ['coast','mountain','grove','heaven','abyss'] as const){
  g.startPass(zone);g.next()
  g.garrison.sites=[null,{kind:'tower',level:3,art:'flame'},{kind:'ward',level:3,art:'lotus'},null]
  fx.update(g,false,false)
  camera.position.y=zone==='coast'?19.5:7
  camera.rotation.x=T.MathUtils.degToRad(zone==='coast'?-31.5:zone==='heaven'?10:-5)
  camera.updateMatrixWorld()
  const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  scene.updateMatrixWorld()
  for(const i of [1,2]){
   const pad=scene.getObjectByName('defence-site-'+i)!
   const bounds=new T.Box3().setFromObject(pad,true)
   expect(frustum.intersectsBox(bounds),zone+' site '+i).toBe(false)
  }
 }
 fx.dispose()
})

test('four simultaneous elemental volleys and impacts use their own art and stay within instance limits',()=>{
 const scene=new T.Scene(),g=new Game(),fx=defenceFx(scene,new T.PerspectiveCamera())
 g.startPass('coast');g.wave=7;g.next();g.update(3)
 const colours={thunder:0xaf6bff,flame:0xff5619,ice:0x4dcdff}
 const bolts=scene.getObjectByName('garrison-bolts') as T.InstancedMesh
 const groups=bolts.parent!.children as T.InstancedMesh[]
 for(const mixed of [true,false]){
  const arts=mixed?['thunder','flame','ice','thunder'] as const:['thunder','thunder','thunder','thunder'] as const
  g.garrison.sites=arts.map(art=>({kind:'tower',art,level:1}))
  g.garrison.volleys=arts.map((art,site)=>({art,site,tower:true,age:.12,damage:18,side:site<2?-1:1,x:3*site-6,y:1,z:-20}))
  g.command.towerImpacts=arts.map((art,i)=>({x:i,y:2,z:-45,art,age:.23}))
  fx.update(g,false,false,false)
  const coloursUsed=new Set<number>(),c=new T.Color()
  for(let i=0;i<bolts.count;i++){
   bolts.getColorAt(i,c)
   coloursUsed.add(c.getHex())
  }
  for(const art of arts)expect(coloursUsed.has(colours[art])).toBe(true)
  for(const batch of groups)expect(batch.count).toBeLessThanOrEqual(batch.instanceMatrix.count)
  if(!mixed)expect(groups[5].count).toBeGreaterThan(128)
 }
 fx.dispose()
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
