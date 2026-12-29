import * as T from 'three'
import {expect,test} from 'vitest'
import {Game} from './game'
import {defenceFx} from './defenceFx'
import {flightTime} from './garrison'
import {ramparts} from './rampart'
import type {Campaign} from './campaigns'

const views:[Campaign,number,number][]=[
 ['coast',62,-31.5],['mountain',49,0],['grove',51,-4.6],['heaven',55,10],['abyss',52,-5]
]
test.each(views)('%s · both towers are outside the forward view, turning reveals only the matching flank',(zone,fov,pitch)=>{
 const g=new Game(),scene=new T.Scene(),camera=new T.PerspectiveCamera(fov,16/9,.05,550)
 g.startPass(zone);g.next()
 camera.position.y=zone==='coast'?19.5:7
 const fx=defenceFx(scene,camera)
 for(const level of [0,3]){
  g.garrison.tower=level
  fx.update(g,false,false)
  const boxes=scene.getObjectByName('watchtowers')!.children.filter(o=>o instanceof T.Group)
   .map(o=>new T.Box3().setFromObject(o,true))
  for(const aspect of [390/844,4/3,16/9,844/390,21/9,32/9]){
   camera.aspect=aspect
   camera.fov=Math.max(fov,Math.min(96,2*Math.atan((zone==='coast'?.76:.636)/aspect)*180/Math.PI))
   camera.updateProjectionMatrix()
   const view=(yaw:number,angle:number)=>{
    camera.rotation.set(T.MathUtils.degToRad(angle),T.MathUtils.degToRad(yaw),0,'YXZ')
    camera.updateMatrixWorld()
    const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    return boxes.map(b=>frustum.intersectsBox(b))
   }
   expect(view(0,pitch),String(aspect)).toEqual([false,false])
   expect(view(0,0),String(aspect)).toEqual([false,false])
   const sidePitch=zone==='coast'?-18:-5
   expect(view(72,sidePitch)).toEqual([true,false])
   expect(view(-72,sidePitch)).toEqual([false,true])
  }
 }
 fx.dispose()
})

test.each(Object.keys(ramparts) as Campaign[])('%s · turning, recoil and zoom never move the tower or an airborne arrow’s origin',zone=>{
 const g=new Game()
 g.startPass(zone);g.next()
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,16/9)
 const fx=defenceFx(scene,camera)
 g.garrison.tower=1
 const shot={age:0,x:4,y:2,z:-42,side:1,tower:true,damage:18}
 g.garrison.volleys=[shot]
 const stations=scene.getObjectByName('watchtowers')!
 const projectile=scene.getObjectByName('garrison-bolts') as T.InstancedMesh
 fx.update(g,false,false)
 const {x,y,z}=ramparts[zone]
 const muzzle=stations.children[1].getObjectByName('muzzle')!
 const origin=muzzle.getWorldPosition(new T.Vector3())
 const pivot=new T.Vector3(x,y+1.08,z)
 expect(origin.clone().sub(pivot).normalize().distanceTo(new T.Vector3(shot.x,shot.y,shot.z).sub(pivot).normalize())).toBeLessThan(1e-6)
 for(const t of [.042,.12,.32]){
  camera.rotation.set(t,-t*4,0,'YXZ')
  camera.fov=29
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  shot.age=t
  shot.x+=2
  g.run.seconds=t
  fx.update(g,false,false)
  expect(muzzle.getWorldPosition(new T.Vector3()).distanceTo(origin)).toBeGreaterThan(.001)
  expect(stations.children.filter(n=>n instanceof T.Group).map(n=>n.position.toArray())).toEqual([[-x,y,z],[x,y,z]])
  expect(projectile.count).toBe(1)
  const m=new T.Matrix4()
  projectile.getMatrixAt(0,m)
  const dest=new T.Vector3(shot.x,shot.y,shot.z)
  // The shaft scales up as it leaves the muzzle. Undo its local offset
  // before comparing its leading point to the combat simulation.
  const expected=origin.clone().lerp(dest,t/flightTime)
  const lead=new T.Vector3(0,.51/1.57,0).applyMatrix4(m)
  expect(lead.distanceTo(expected)).toBeLessThan(1e-5)
 }
 fx.update(g,true,false)
 expect(stations.visible).toBe(false)
 fx.dispose()
 expect(scene.children).toHaveLength(0)
})

test.each([0,1,2,3])('level %i · the purchased tower fires from its site and the two sentries alternate',level=>{
 const g=new Game()
 g.startPass('mountain');g.next()
 const e=g.enemies.find(t=>!t.hidden)!
 e.x=0;e.z=-18
 const d=g.garrison
 d.tower=level
 const tower:number[]=[],normal:number[]=[],hits:number[]=[]
 for(let frame=0;frame<600;frame++){
  d.update(g,.01,(_,target,power)=>{
   expect(target).toBe(e)
   hits.push(power)
  })
  for(const shot of d.volleys)if(shot.age===.01)(shot.tower?tower:normal).push(shot.side)
 }
 expect(normal).toEqual([-1,1])
 const volley=level===2?[18,18]:level?[18*level]:[]
 expect(tower).toEqual(Array(3*volley.length).fill(-1))
 expect(hits).toEqual([...volley,9,...volley,9,...volley])
})

test('looking at a target cannot issue a new command or clear an expired focus',()=>{
 const g=new Game()
 g.startPass('grove');g.next()
 const enemy=g.enemies.find(e=>!e.hidden)!
 expect(g.command.issue(g,'focus',enemy)).toBe(true)
 enemy.hidden=true
 g.garrison.target(g,true)
 expect(g.command.order).toBe('focus')
 g.garrison.update(g,1,()=>{})
 expect(g.command.order).toBe('defend')
})

test('compact mode draws both crews once and preserves rig positions across upgrades and detail changes',()=>{
 const g=new Game(),scene=new T.Scene()
 g.startPass('coast');g.next()
 const fx=defenceFx(scene,new T.PerspectiveCamera())
 const stations=scene.getObjectByName('watchtowers')!
 const batch=stations.getObjectByName('compact-watchtowers') as T.SkinnedMesh
 for(const kind of ['arrow','flame','ice','thunder'] as const){
  g.garrison.tower=kind==='arrow'?0:3
  g.command.towerType=kind
  if(g.garrison.sites[0])g.garrison.sites[0].art=kind
  fx.update(g,false,false,true)
  scene.updateMatrixWorld(true)
  const {geometry,skeleton}=batch
  const draw:T.Object3D[]=[]
  stations.traverseVisible(node=>{if(node instanceof T.Mesh)draw.push(node)})
  expect(draw.filter(mesh=>mesh===batch)).toHaveLength(1)
  const model=stations.getObjectByName('spirit-'+kind+'-3')
  if(kind==='arrow'){
   expect(draw).toHaveLength(1)
  }else{
   expect(model).toBeDefined()
   expect(model!.getObjectByName('tower-muzzle')).toBeDefined()
   const solids:T.Object3D[]=[]
   model!.traverseVisible(mesh=>{if(mesh instanceof T.Mesh)solids.push(mesh)})
   expect(solids.length).toBeGreaterThan(2)
   expect(draw.length).toBe(solids.length+1)
  }
  expect(geometry.index!.count/3).toBeLessThan(8000)
  expect(Math.max(...geometry.index!.array)).toBeLessThan(geometry.attributes.position.count)
  expect(Math.max(...geometry.attributes.skinIndex.array)).toBeLessThan(skeleton.bones.length)
  const v=new T.Vector3(),bounds=new T.Box3()
  for(let i=0;i<geometry.index!.count;i+=9)bounds.expandByPoint(batch.getVertexPosition(geometry.index!.getX(i),v))
  expect(bounds.min.x).toBeLessThan(-10)
  expect(bounds.max.x).toBeGreaterThan(10)
  expect(bounds.max.z).toBeLessThan(ramparts.coast.z+3.5)
  expect(bounds.min.z).toBeGreaterThan(ramparts.coast.z-3.5)
  const anchor=stations.getObjectByName('muzzle')!
  const start=anchor.getWorldPosition(new T.Vector3())
  g.run.seconds+=.05
  fx.update(g,false,false,true)
  expect(batch.geometry).toBe(geometry)
  fx.update(g,false,false,false)
  expect(batch.visible).toBe(false)
  expect(anchor.getWorldPosition(new T.Vector3()).distanceTo(start)).toBeLessThan(1e-6)
 }
 fx.dispose()
 expect(scene.children).toHaveLength(0)
})
