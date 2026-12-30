import * as T from 'three'
import type {Game} from './game'
import {boltGoal} from './repeater'
import {bowTip,nock} from './models'

const smooth=T.MathUtils.smoothstep
const axis=new T.Vector3(0,1,0)

// Build two moving chords. Only the nocking point changes each frame.
// Crossbow dimensions are millimetres, bow dimensions are metres.
function stringRig(model:T.Group, repeating:boolean){
 const rod=new T.CylinderGeometry(1,1,1,8)
 const fiber=new T.MeshStandardMaterial({
  color:repeating?0xe4b676:0xe3bcff,
  emissive:repeating?0x43290c:0x9242f1,metalness:.2,roughness:.42
 })
 const ends=[-1,1].map(s=>{
  const tip=repeating?new T.Vector3(s*521,-218,-687):bowTip(s)
  const line=new T.Mesh(rod,fiber)
  model.add(line)
  return {tip,line}
 })
 const latch=model.getObjectByName('latch')
 const bolt=model.getObjectByName('bolt')!
 const pivot=new T.Vector3(),direction=new T.Vector3()
 return (travel:number,boltShift:number,feed:number,visible:boolean)=>{
  const depth=travel*(repeating?358:.205)
  if(latch)latch.position.z=-depth
  if(repeating)pivot.set(0,-137,-309-depth)
  else pivot.set(nock.x,nock.y,nock.z-depth)
  const r=repeating?4.2:.0026
  for(const {tip,line} of ends){
   direction.subVectors(pivot,tip)
   line.scale.set(r,direction.length(),r)
   line.position.lerpVectors(pivot,tip,.5)
   line.quaternion.setFromUnitVectors(axis,direction.normalize())
  }
  bolt.visible=visible
  bolt.position.set(0,-feed*(repeating?68:.083),-boltShift*(repeating?1000:1))
 }
}

export function weaponMotion(guns:T.Group[]){
 const cross=stringRig(guns[0],true),long=stringRig(guns[2],false)
 const inlay=guns[0].getObjectByName('jade') as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
 const jade=inlay.material.emissive.clone(),active=new T.Color(0xff961e)
 const glow=guns[1].getObjectByName('energy') as T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>
 const cannonColor=glow.material.clone()
 glow.material=cannonColor
 const resting=[-.029,-.066,-.05]
 return (g:Game,reduced:boolean)=>{
  const i=g.weapon,weapon=guns[i],spec=g.stats(i)
  const loading=g.reloadLeft>0
  const reload=loading?1-g.reloadLeft/spec.reloadSeconds:1
  const t=g.fireWait>0?(i===0?(1-g.fireWait/g.fireInterval)*.2:g.fireInterval-g.fireWait)+.013:5
  if(i===0){
   inlay.material.emissive.copy(jade)
   if(g.rapidLeft)inlay.material.emissive.lerp(active,.86)
   else if(g.boltCharge)inlay.material.emissive.multiplyScalar(1+2*g.boltCharge/boltGoal)
  }
  const kick=reduced?0:Math.sin(Math.min(1,t/(i===1?.39:.18))*Math.PI)*Math.exp(-t*(i===1?6:12))
  const lean=reduced?0:smooth(reload,0,.24)*(1-smooth(reload,.65,1))
  const rise=i===1?.105:.049
  weapon.position.set(lean*.055,resting[i]-.067*lean,rise*kick)
  if(g.campaign!=='coast'||g.unified){
   weapon.position.z-=i===0?.38:.24
   weapon.position.y-=i===0?.18:.06
   if(g.beach)weapon.position.y-=i===0?.055:.032
   if((g.grove||g.heaven||g.abyss)&&i===2){
    weapon.position.x-=.28
    weapon.position.y-=.12
   }
  }
  weapon.rotation.set(kick*(i===1?.087:.042)-lean*.035,lean*.067,lean*(i===2?-.27:.23))
  if(i===1){
   const power=reduced?1:loading?smooth(reload,.2,1):smooth(t,.05,1.15)
   cannonColor.color.setScalar(.17+power*1.15)
   return
  }
  const rig=i===0?cross:long
  if(reduced){
   rig(0,0,0,!loading)
   return
  }
  // Release, return, then raise a fresh arrow as the slot becomes ready.
  const release=smooth(t,0,.036)
  const returnPhase=loading?smooth(reload,.52,.92):smooth(t,.05,.157)
  const feed=loading?smooth(reload,.69,.97):smooth(t,.126,.196)
  const departing=t<.058
  const travel=release*(1-returnPhase)
  const shift=departing?.43*release+2.1*smooth(t,.026,.058):i===2?.205*travel:0
  rig(travel,shift,departing?0:1-feed,departing||feed>0)
 }
}
