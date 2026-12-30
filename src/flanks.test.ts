import {expect,test} from 'vitest'
import * as T from 'three'
import {Game} from './game'
import {defenceFx} from './defenceFx'
import {fortressFx} from './fortressFx'
import {gateTerrace,terraceLayout} from './gateTerrace'
import {flightTime} from './garrison'
import {padCenters,padRise,buildingScale,rampartPosition,wingScale} from './rampart'
import type {Site} from './garrison'

const zones=['coast','mountain','grove','heaven','abyss'] as const
const mixed:Site[]=[
 {kind:'tower',art:'thunder',level:1},
 {kind:'ward',art:'lotus',level:2},
 {kind:'ward',art:'blades',level:1},
 {kind:'tower',art:'flame',level:2}
]

test.each(zones)('%s · both views have the same order, level, spacing and plinth height',zone=>{
 const g=new Game(),scene=new T.Scene(),cam=new T.PerspectiveCamera(62,16/9,.05,550)
 const defence=defenceFx(scene,cam)
 g.startPass(zone);g.next()
 cam.position.y=zone==='coast'?19.5:7
 const unit=wingScale(zone)
 const bases=scene.getObjectByName('fortification-bases') as T.InstancedMesh
 defence.update(g,false,false)
 expect(bases.visible).toBe(false)
 g.garrison.sites=mixed.map(s=>({...s}))
 for(const low of [true,false]){
  defence.update(g,false,false,low)
  expect(bases.visible).toBe(true)
  expect(bases.count).toBe(4)
  const points=mixed.map(({kind,art,level},i)=>{
   const station=scene.getObjectByName('defence-site-'+i)!
   const rig=station.getObjectByName((kind==='tower'?'spirit-':'formation-')+art+'-'+level)!
   const target=rampartPosition(zone,i)
   const p=rig.getWorldPosition(new T.Vector3())
   const matrix=new T.Matrix4()
   bases.getMatrixAt(i,matrix)
   expect(new T.Vector3(0,padRise,0).applyMatrix4(matrix).distanceTo(p)).toBeLessThan(.00001)
   expect(new T.Vector3(target.x,target.y,target.z).distanceTo(p)).toBeLessThan(.00001)
   expect(rig.getWorldScale(new T.Vector3()).y).toBeCloseTo(unit*buildingScale)
   return p
  })
  for(const i of [0,2]){
   expect(points[i].y).toBe(points[i+1].y)
   expect(points[i].distanceTo(points[i+1])/unit).toBeCloseTo(padCenters[i+1]-padCenters[i])
   for(const aspect of [16/9,844/390,390/844]){
    cam.aspect=aspect
    cam.fov=aspect<1?96:62
    cam.rotation.set(-.14,T.MathUtils.degToRad(i===0?84:-84),0,'YXZ')
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    const x=points.slice(i,i+2).map(v=>v.clone().project(cam).x)
    expect(x[0]).toBeLessThan(x[1]-.15)
    expect(x.every(n=>Math.abs(n)<1)).toBe(true)
   }
  }
 }
 defence.update(g,true,false)
 expect(bases.visible).toBe(false)
 defence.dispose()
 expect(scene.children).toHaveLength(0)
})

test.each(zones)('%s · raised player landing and both stairways meet the wings without an open joint',zone=>{
 const {top,deck,half,steps,rise,run,toe}=terraceLayout(zone)
 expect(top).toBeCloseTo((zone==='coast'?19.5:7)-1.58)
 expect(top).toBeGreaterThan(rampartPosition(zone,1).y)
 expect(toe).toBeLessThan(rampartPosition(zone,2).x)
 expect(rise/run).toBeLessThan(1.58/(half+run))
 for(const low of [true,false]){
  const blocks:{x:number,y:number,w:number}[]=[]
  gateTerrace(zone,(x,y,z,w,h,d)=>{
   if(Math.abs(z)<d*.5)blocks.push({x,y:y+h*.5,w})
  },low)
  const height=(x:number)=>Math.max(...blocks.filter(b=>Math.abs(b.x-x)<=b.w/2).map(b=>b.y))
  expect(height(0)).toBeCloseTo(top)
  for(const sign of [-1,1]){
   for(let i=0;i<steps;i++)expect(height(sign*(half+(i+.5)*run))).toBeCloseTo(top-i*rise,1)
   const x=Math.abs(rampartPosition(zone,2).x)
   for(let d=0;d<=x;d+=.04)expect(height(sign*d)).toBeGreaterThanOrEqual(deck-.03)
  }
 }
})

test('tower projectiles follow the firing socket and moving target, then return all batches to idle',()=>{
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(),fx=defenceFx(scene,cam),g=new Game()
 const mesh=(name:string)=>scene.getObjectByName(name) as T.InstancedMesh
 const arts=['arrow','thunder','ice','flame'] as const
 g.startPass('mountain');g.next()
 g.garrison.sites=arts.map(art=>({kind:'tower',art,level:3}))
 g.garrison.volleys=arts.map((art,site)=>({age:0,x:site-2,y:2,z:-37,site,art,side:site<2?-1:1,tower:true,damage:54}))
 fx.update(g,false,false)
 const origins=arts.map((_,i)=>scene.getObjectByName('defence-site-'+i)!.getObjectByName('tower-muzzle')!.getWorldPosition(new T.Vector3()))
 const matrix=new T.Matrix4()
 for(const age of [.09,.19,.31]){
  cam.rotation.y+=.7
  g.run.seconds=age
  for(const v of g.garrison.volleys){v.age=age;v.x+=1}
  for(const low of [true,false]){
   fx.update(g,false,false,low)
   expect(mesh('plinth-sigils').count).toBe(4)
   expect(mesh('casting-shards').count).toBeGreaterThan(0)
   expect(mesh('shot-thunder').count).toBeGreaterThan(10)
   for(const [i,art] of arts.entries()){
    if(art==='thunder')continue
    const v=g.garrison.volleys[i]
    expect(mesh('shot-'+art).count).toBe(1)
    mesh('shot-'+art).getMatrixAt(0,matrix)
    const lead=new T.Vector3().setFromMatrixPosition(matrix)
    const target=new T.Vector3(v.x,v.y,v.z)
    expect(lead.distanceTo(origins[i].clone().lerp(target,age/flightTime))).toBeLessThan(.00001)
   }
  }
  fx.update(g,false,true)
  for(const name of ['plinth-sigils','casting-glints','casting-shards','shot-sparks'])expect(mesh(name).visible).toBe(false)
  for(const art of arts)expect(mesh('shot-'+art).visible).toBe(true)
 }
 g.garrison.volleys.length=0
 g.run.seconds+=1
 fx.update(g,false,false)
 scene.traverse(o=>{if(/^(shot-|plinth-sigils|casting-)/.test(o.name))expect(o.visible).toBe(false)})
 fx.dispose()
 expect(scene.children).toHaveLength(0)
})

test('the extended wall and its gate walks stay within the draw buffer even after a rebuild',()=>{
 const scene=new T.Scene(),wall=fortressFx(scene),g=new Game()
 const blocks=scene.children[0] as T.InstancedMesh
 for(const zone of zones)for(const low of [false,true]){
  g.startPass(zone);g.next()
  wall.update(g,.1,false,false,low)
  const lookout=wall.masonry
  g.garrison.sites[2]=mixed[2]
  wall.update(g,.1,false,false,low)
  const complete=wall.masonry
  expect(complete).not.toBe(lookout)
  expect(complete).toBeLessThanOrEqual(blocks.instanceMatrix.count)
  expect(complete).toBeLessThanOrEqual(blocks.geometry.attributes.patina.count)
  expect(blocks.instanceMatrix.array.every(Number.isFinite)).toBe(true)
  g.hp=g.maxHp*.2
  wall.update(g,.12,false,false,low)
  expect(wall.masonry).toBeLessThan(complete)
  expect(wall.chips).toBeGreaterThan(0)
  g.hp=g.maxHp
  wall.update(g,.12,false,false,low)
  expect(wall.masonry).toBe(complete)
  g.garrison.sites.fill(null)
  wall.update(g,.1,false,false,low)
  expect(wall.masonry).toBe(lookout)
 }
 wall.dispose()
})

test('shield and blade sectors keep independent pulses in a mixed formation',()=>{
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(),fx=defenceFx(scene,cam),g=new Game()
 g.startPass('coast');g.next()
 g.garrison.sites=[{kind:'ward',art:'ward',level:3},{kind:'ward',art:'blades',level:3},null,null]
 const disc=scene.getObjectByName('defensive-array')!.children[0] as T.Mesh<T.BufferGeometry,T.ShaderMaterial>
 const u=disc.material.uniforms
 g.command.formation='blades'
 g.command.fieldAge=7
 g.garrison.shieldAge=.01
 fx.update(g,false,false)
 expect(u.forms.value.toArray()).toEqual([0,1,-1,-1])
 expect(u.beat.value.z).toBe(0)
 expect(u.alternate.value.z).toBe(1)
 fx.update(g,false,true)
 expect(u.alternate.value.z).toBe(0)
 fx.dispose()
})

test('a shield refill and a lotus heal illuminate only their own plinths',()=>{
 const scene=new T.Scene(),fx=defenceFx(scene,new T.PerspectiveCamera()),g=new Game()
 g.startPass('coast');g.next()
 const d=g.garrison
 d.sites=[{kind:'ward',art:'ward',level:3},null,null,{kind:'ward',art:'lotus',level:2}]
 d.depart()
 const sigils=scene.getObjectByName('plinth-sigils') as T.InstancedMesh
 const glints=scene.getObjectByName('casting-glints') as T.InstancedMesh
 const matrix=new T.Matrix4()
 const check=(site:number)=>{
  fx.update(g,false,false)
  expect(sigils.count).toBe(1)
  expect(glints.count).toBe(1)
  sigils.getMatrixAt(0,matrix)
  expect(matrix.elements[12]).toBeCloseTo(rampartPosition('coast',site).x)
  fx.update(g,false,true)
  expect(sigils.visible||glints.visible).toBe(false)
 }
 g.hp-=40
 const noop=()=>{}
 g.command.update(g,.01,noop)
 g.command.update(g,.2,noop)
 expect(g.hp).toBe(g.maxHp-16)
 check(3)
 g.command.update(g,3,noop)
 d.absorb(15)
 d.update(g,13.95,noop)
 fx.update(g,false,false)
 expect(sigils.count).toBe(0)
 d.update(g,.05,noop)
 d.update(g,.2,noop)
 expect(d.shield).toBe(d.maxShield)
 check(0)
 fx.dispose()
})
