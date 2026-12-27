import * as T from 'three'
import {expect,test} from 'vitest'
import {Game} from './game'
import {enemyModel} from './models'
import {pose} from './actors'
import {rider,gait} from './rider'
import {siege} from './balance.json'

function giant(){
 const game=new Game()
 game.start('mountain')
 game.wave=4
 game.next()
 const giant=game.enemies.find(e=>e.id==='bull_demon')!
 return {...giant,x:0,y:0,z:-siege.bullStop,age:10,critical:true}
}

test.each(['wolf','hellbeast'] as const)('%s jaws, poll and rider move independently while the supporting paw stays flat',mount=>{
 const m=rider(mount),jaw=m.getObjectByName('jaw')!,poll=m.getObjectByName('poll')!
 const back=m.getObjectByName('balance')!,paw=m.getObjectByName('paw')!
 const hz=mount==='wolf'?2.07:1.74
 gait(m,.03/hz,true)
 const pose=[jaw.rotation.x,poll.rotation.x,back.rotation.x]
 for(const phase of [.05,.17,.27]){
  gait(m,phase/hz,true)
  const origin=paw.localToWorld(new T.Vector3())
  const toe=paw.localToWorld(new T.Vector3(0,0,.43))
  expect(origin.y).toBeCloseTo(.113,4)
  expect(toe.y).toBeCloseTo(origin.y,6)
 }
 expect(jaw.rotation.x).not.toBeCloseTo(pose[0],3)
 expect(poll.rotation.x).not.toBeCloseTo(pose[1],3)
 expect(back.rotation.x).not.toBeCloseTo(pose[2],3)
 gait(m,0,false)
 expect([jaw.rotation.x,poll.rotation.x,back.rotation.x]).toEqual([0,0,0])
})

test('forelegs tuck at takeoff, reach for the shore and compress under the saddle on landing',()=>{
 const m=rider(),leg=m.getObjectByName('lower')!,seat=m.getObjectByName('balance')!
 const hoof=()=>leg.localToWorld(new T.Vector3(0,-.697,0))
 gait(m,1,true,4)
 const up=hoof(),lean=seat.rotation.x
 gait(m,1,true,-9)
 const down=hoof()
 expect(down.z).toBeGreaterThan(up.z)
 expect(down.y).toBeLessThan(up.y)
 expect(seat.rotation.x).toBeLessThan(lean)
 gait(m,1,true,undefined,.14)
 const loaded=seat.getWorldPosition(new T.Vector3()).y
 gait(m,1,true,undefined,.34)
 expect(seat.getWorldPosition(new T.Vector3()).y).toBeGreaterThan(loaded+.1)
})

test('giant holds the weak chest clear while raising the hammer, striking and recovering',()=>{
 const e=giant(),m=enemyModel(e.id),eye=new T.Vector3(0,7,0)
 const elbow=m.getObjectByName('arm1')!.getObjectByName('elbow')!
 const phase=(time:number,reduced=false)=>{
  e.age=10+time
  e.critical=time<0
  e.attack=-time
  e.lastSurge=time<0?undefined:10
  pose(m,e,reduced)
  m.updateMatrixWorld()
  const aim=m.localToWorld(new T.Vector3(0,5.72,2.9)).sub(eye).normalize()
  expect(new T.Raycaster(eye,aim).intersectObject(m,true)[0].object.name).toBe('weak')
  return new T.Box3().setFromObject(elbow,true).min.y
 }
 const rest=phase(-2.4),high=phase(-.6),low=phase(0),recovered=phase(.8)
 expect(high).toBeGreaterThan(rest+2)
 expect(low).toBeGreaterThan(-.04)
 expect(low).toBeLessThan(.09)
 expect(recovered).toBeCloseTo(rest)
 expect(phase(-.6,true)).toBeCloseTo(phase(0,true))
})

test.each(['wolf','hellbeast','bull_demon'])('%s poses share geometry and stay within a bounded number of instance batches',id=>{
 const first=enemyModel(id),other=enemyModel(id)
 const geometries=new Set<T.BufferGeometry>()
 let triangles=0
 first.traverse(o=>{
  if(!(o instanceof T.Mesh))return
  geometries.add(o.geometry)
  triangles+=(o.geometry.index??o.geometry.attributes.position).count/3
 })
 other.traverse(o=>{
  if(o instanceof T.Mesh)expect(geometries.has(o.geometry)).toBe(true)
 })
 expect(geometries.size).toBeLessThanOrEqual(id==='bull_demon'?11:9)
 expect(triangles).toBeLessThan(21000)
})
