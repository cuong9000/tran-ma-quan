import * as T from 'three'
import {expect,test} from 'vitest'
import {fortressFx,fortressStage} from './fortressFx'
import type {Enemy,Game} from './game'

function setup(){
 const camera=new T.PerspectiveCamera(58,16/9,.05,550)
 camera.position.y=7
 camera.rotation.x=-.15
 const scene=new T.Scene()
 scene.add(camera)
 camera.updateMatrixWorld()
 const root=new T.Group()
 const fx=fortressFx(scene,{root,depth:{
  uScreen:{value:new T.Vector2(1280,720)},uHasDepth:{value:0},
  uNear:{value:camera.near},uFar:{value:camera.far},uDepth:{value:null}
 }})
 const game={state:'combat',campaign:'grove',unified:true,hp:1000,maxHp:1000} as Game
 const frame=(t=0,reduced=false,low=false)=>fx.update(game,t,false,reduced,low)
 const meshes=[...camera.children,...root.children,...scene.children].filter(o=>o instanceof T.InstancedMesh)
 const e={x:1,y:1,z:-20,id:'thorn_imp',uid:7} as Enemy
 return {camera,scene,fx,root,game,frame,meshes,e}
}

test('masonry reacts to relative health, repairs and increased wall strength',()=>{
 const {fx,frame,game,root}=setup()
 expect([1450,1087.5,725,362.5,0].map(h=>fortressStage(h,1450))).toEqual([0,1,2,3,4])
 frame()
 const whole=fx.masonry
 game.hp=750;frame(.16)
 expect(fx.stage).toBe(1)
 expect(fx.chips).toBeGreaterThan(0)
 game.hp=500;frame(.78)
 expect(root.children[0].visible).toBe(true)
 expect(fx.masonry).toBeLessThan(whole)
 game.hp=250;frame(.71)
 const burning=fx.masonry
 game.hp=0;frame(.95)
 expect(fx.stage).toBe(4)
 expect(fx.masonry).toBeLessThan(burning)
 game.hp=900;frame()
 expect(fx.masonry).toBe(whole)
 expect(fx.chips).toBe(0)
 expect(root.children[0].visible).toBe(false)
 fx.dispose()
})

test.each([false,true])('saturated hits are bounded, deterministic when paused and return pooled objects, low=%s',low=>{
 const {fx,frame,game,root,camera,scene,meshes,e}=setup()
 frame()
 game.hp=25
 for(let i=0;i<50;i++)fx.impact(e,'storm',1)
 frame(.12,false,low)
 expect(fx.bursts).toBe(10)
 expect(fx.chips).toBeLessThanOrEqual(low?65:224)
 expect(fx.chips).toBeGreaterThan(0)
 expect(meshes).toHaveLength(3)
 const before=meshes.map(m=>m.instanceMatrix.array.slice())
 game.state='paused'
 e.x+=72
 frame(.56,false,low)
 meshes.forEach((m,i)=>{
  expect(m.count).toBeGreaterThan(0)
  expect(m.count).toBeLessThanOrEqual(m.instanceMatrix.count)
  expect(m.instanceMatrix.array.every(Number.isFinite)).toBe(true)
  expect(m.instanceMatrix.array).toEqual(before[i])
 })
 game.state='combat'
 frame(1,false,low)
 expect(fx.bursts).toBe(0)
 fx.impact(e,'boss',1)
 frame(.1,true,low)
 expect(fx.chips).toBe(0)
 expect(fx.bursts).toBe(0)
 expect(fx.stage).toBe(3)
 expect(root.children[0].visible).toBe(false)
 game.state='victory'
 frame()
 expect(meshes.every(m=>!m.visible)).toBe(true)
 fx.dispose()
 expect(camera.children).toHaveLength(0)
 expect(root.children).toHaveLength(0)
 expect(scene.children).toEqual([camera])
})

test('stone courses stay in world space across turns and zoom, leaving the gate clear',()=>{
 const {camera,fx,frame,scene}=setup()
 frame()
 const mesh=scene.children.find(o=>o instanceof T.InstancedMesh) as T.InstancedMesh
 expect(camera.children).toHaveLength(0)
 expect(mesh.count).toBeLessThanOrEqual(mesh.instanceMatrix.count)
 const matrix=new T.Matrix4(),v=new T.Vector3(),before=mesh.instanceMatrix.array.slice()
 let closest=1
 for(let i=0;i<mesh.count;i++){
  mesh.getMatrixAt(i,matrix)
  const p=mesh.geometry.attributes.position
  for(let j=0;j<p.count;j++){
   v.fromBufferAttribute(p,j).applyMatrix4(matrix).project(camera)
   if(v.z<1&&v.z>0&&Math.abs(v.y)<1)closest=Math.min(closest,Math.abs(v.x))
  }
 }
 expect(closest).toBe(1)
 for(const aspect of [390/844,16/9,844/390])for(const fov of [29,58,96]){
  camera.aspect=aspect
  camera.fov=fov
  camera.rotation.y+=.25
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  frame(.2)
  expect(mesh.instanceMatrix.array).toEqual(before)
  expect(mesh.matrixWorld.equals(new T.Matrix4())).toBe(true)
 }
 fx.dispose()
})
