import * as T from 'three'
import {expect,test} from 'vitest'
import {spiritTower,towerHeight,towerSlot} from './spiritTower'
import {realms} from './defensePlan'
import {towers} from './command'
import {english} from './i18n'
import {Game} from './game'
import {defenceFx} from './defenceFx'
import {buildingScale,wingScale} from './rampart'

test.each(['arrow','thunder','flame','ice'] as const)('%s · all ranks preserve the octagon and crown proportions',art=>{
 let size:T.Vector3|undefined
 const counts=new Set<number>()
 for(const rank of [1,2,3]){
  const asset=spiritTower(art,rank),h=towerHeight(rank)
  const [base,weapon]=asset.root.children
  const dims=new T.Box3().setFromObject(base,true).getSize(new T.Vector3())
  const bounds=new T.Box3().setFromObject(weapon,true)
  expect(dims.y).toBeCloseTo(.4*h,4)
  expect(bounds.min.y).toBeCloseTo(.4*h,4)
  expect(bounds.max.y).toBeCloseTo(h,4)
  // Only the grounded octagon and steps define the pad. Eaves flare
  // farther out at each rank and should not change the buildable area.
  const footprint=new T.Box3(),v=new T.Vector3()
  base.traverse(n=>{
   if(!(n instanceof T.Mesh))return
   const positions=n.geometry.attributes.position
   for(let i=0;i<positions.count;i++)if(positions.getY(i)<.46)
    footprint.expandByPoint(v.fromBufferAttribute(positions,i).applyMatrix4(n.matrixWorld))
  })
  const width=footprint.getSize(new T.Vector3())
  if(size){expect(width.x).toBe(size.x);expect(width.z).toBe(size.z)}
  size=width
  let triangles=0
  asset.root.traverse(n=>{
   if(!(n instanceof T.Mesh))return
   const geo=n.geometry as T.BufferGeometry
   for(const a of Object.values(geo.attributes))expect(a.array.every(Number.isFinite)).toBe(true)
   triangles+=(geo.index?.count??geo.attributes.position.count)/3
  })
  expect(triangles).toBeLessThan(20000)
  counts.add(triangles)
  expect(asset.root.getObjectByName('watch-guard')).toBeUndefined()
  for(const age of [1.88,.02,.23,1]){
   asset.update(1+age,false,false,age,-.39)
   expect(asset.muzzle.getWorldPosition(new T.Vector3()).toArray().every(Number.isFinite)).toBe(true)
  }
  const texts=[realms[rank-1],towers[art].skills[rank-1]]
  for(const str of texts)expect(english(str)).not.toBe(str)
  asset.dispose()
 }
 expect(counts.size).toBe(3)
})

test('preview swaps keep one model, dispose the old crown and reuse a stable model',()=>{
 const parent=new T.Group(),slot=towerSlot(parent)
 const first=slot.show('ice',2)
 expect(slot.show('ice',2)===first).toBe(true)
 let disposed=0
 first.root.traverse(o=>{if(o instanceof T.Mesh)o.geometry.addEventListener('dispose',()=>disposed++)})
 slot.show('flame',3)
 expect(disposed).toBeGreaterThan(2)
 expect(parent.children).toHaveLength(1)
 slot.clear()
 expect(parent.children).toHaveLength(0)
})

test('two rails launch from separate sockets and keep their paths under a detail switch',()=>{
 const scene=new T.Scene(),g=new Game(),fx=defenceFx(scene,new T.PerspectiveCamera())
 g.startPass('grove');g.next()
 g.garrison.sites[0]={kind:'tower',level:2,art:'arrow'}
 g.garrison.volleys=[-1,1].map(rail=>({rail,level:2,age:0,x:0,y:1,z:-28,side:-1,tower:true,damage:18,site:0,art:'arrow'}))
 fx.update(g,false,false)
 const bolts=scene.getObjectByName('garrison-bolts') as T.InstancedMesh
 const head=(i:number)=>{
  const m=new T.Matrix4()
  bolts.getMatrixAt(i,m)
  return new T.Vector3(0,.51/1.57,0).applyMatrix4(m)
 }
 expect(bolts.count).toBe(2)
 const dist=head(0).distanceTo(head(1))
 expect(dist).toBeCloseTo(.47*1.15*buildingScale*wingScale('grove'),4)
 for(const v of g.garrison.volleys)v.age=.2
 fx.update(g,false,false,true)
 expect(head(0).distanceTo(head(1))).toBeCloseTo(dist*.5,4)
 const arrows=scene.getObjectByName('shot-arrow') as T.InstancedMesh
 expect(arrows.count).toBe(2)
 for(let i=0;i<2;i++){
  const m=new T.Matrix4()
  arrows.getMatrixAt(i,m)
  expect(new T.Vector3().setFromMatrixPosition(m).distanceTo(head(i))).toBeLessThan(1e-5)
 }
 fx.dispose()
})

test('chain, field, slow, area and piercing contacts stay finite in both render paths',()=>{
 const scene=new T.Scene(),g=new Game(),fx=defenceFx(scene,new T.PerspectiveCamera())
 g.startPass('coast');g.next()
 const center={x:0,y:2,z:-30}
 const splashes=Array.from({length:4},(_,i)=>({x:i*2+1,y:4,z:-26}))
 g.command.towerImpacts=(['thunder','thunder','ice','arrow'] as const).map((art,i)=>({...center,age:.23,level:i?3:2,art,radius:9,splashes}))
 g.garrison.fires.push({...center,age:.25,radius:9,duration:2})
 const target=g.enemies.find(e=>!e.hidden)!
 target.slowed=1;target.towerBurn=1
 const mesh=scene.getObjectByName('garrison-bolts') as T.InstancedMesh
 for(const low of [false,true])for(const reduced of [false,true]){
  fx.update(g,false,reduced,low)
  expect(mesh.count).toBeGreaterThan(0)
  for(const b of mesh.parent!.children as T.InstancedMesh[]){
   expect(b.count).toBeLessThan(b.instanceMatrix.count)
   expect(b.instanceMatrix.array.every(Number.isFinite)).toBe(true)
  }
 }
 fx.dispose()
})
