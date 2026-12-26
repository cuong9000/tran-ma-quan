import * as T from 'three'
import {chargeSeconds,muzzleHeight,muzzleReach,shellPoint} from './broadside'
import type {Enemy} from './game'
import {beachEye,bowLift,bowRest,bowAim,arrowFlight,aimingFromShore} from './shore'

// One batch for both escort bows, tapered fire tails and archer shots.
// Sample only the attack clock, so freeze and camp pauses need no VFX timer.
export function broadsideFx(root:T.Group){
 const geo=new T.OctahedronGeometry(1)
 const mat=new T.MeshBasicMaterial({toneMapped:false,depthWrite:false,transparent:true,opacity:.92})
 const batch=new T.InstancedMesh(geo,mat,256)
 batch.frustumCulled=false
 batch.name='broadside'
 batch.visible=false
 batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
 const rgb=new T.Color(),m=new T.Object3D()
 batch.setColorAt(0,rgb)
 batch.instanceColor!.setUsage(T.DynamicDrawUsage)
 root.add(batch)
 const p=new T.Vector3(),q=new T.Vector3(),r=new T.Vector3()
 const dir=new T.Vector3(),axis=new T.Vector3(0,0,1),spark=new T.Vector3()
 const hot=0xffe582,fire=0xff5411,ash=0x99222a,tip=0xfff8cd
 let count=0
 function segment(a:T.Vector3,b:T.Vector3,width:number,color:number,glow=1){
  const length=dir.subVectors(b,a).length()
  if(length<.001||width<.001||count>=batch.instanceMatrix.count)return
  m.position.lerpVectors(a,b,.5)
  m.quaternion.setFromUnitVectors(axis,dir.multiplyScalar(1/length))
  m.scale.set(width,width,length*.64)
  m.updateMatrix()
  batch.setMatrixAt(count,m.matrix)
  batch.setColorAt(count++,rgb.setHex(color).multiplyScalar(glow))
 }

 function charge(e:Enemy,simple:boolean){
  const since=e.age-(e.lastSurge??-1)
  const firing=since<.3
  if(!e.critical&&!firing)return
  const k=firing?1-since/.3:1-T.MathUtils.clamp(e.attack/chargeSeconds,0,1)
  const size=firing?2.6*k:.46+k*.85
  const height=e.y+muzzleHeight,z=e.z+muzzleReach
  p.set(e.x,height,z-.33)
  q.set(e.x,height+.13,z+.72)
  segment(p,q,size,fire,1.8)
  if(simple)return
  p.set(e.x,height,z+.52)
  for(let i=0;i<8;i++){
   const angle=i*Math.PI/4+.28*k
   const scale=(i%2?.72:1)*(firing?1.7*size:2.9-1.3*k)
   const dx=Math.cos(angle)*scale,dy=Math.sin(angle)*scale
   q.set(e.x+dx,height+dy,p.z+.5)
   r.set(e.x+dx*.28,height+dy*.28,p.z)
   segment(q,r,.06+.13*k,i%2?fire:hot,1.7)
  }
 }

 function tail(e:Enemy,simple:boolean){
  p.set(e.x,e.y,e.z)
  for(let j=1;j<=(simple?5:18);j++){
   const age=e.age-j*.046
   if(age<0)break
   shellPoint(e.launch!,age,q)
   const k=1-j/19
   segment(p,q,1.15*k,j>13?ash:fire,1.62)
   if(!simple){
    const a=j*2.4+e.age*6
    r.set(q.x+Math.cos(a)*1.66*k,q.y+Math.sin(a)*1.66*k,q.z-.75)
    segment(p,r,.39*k,j<10?hot:fire,2)
    if(j%2){
     r.y+=Math.sin(a*3)*1.22
     r.x+=Math.cos(a*3)*1.74
     spark.set(r.x+e.track*.24,r.y+.17,r.z-.22)
     segment(r,spark,.132*k,tip,2.25)
    }
   }
   p.copy(q)
  }
 }

 function bow(e:Enemy,simple:boolean){
  // The shot is channelled by the archer until contact. Killing or
  // freezing the shooter stops it at exactly the same instant.
  const yaw=e.heading??0
  const t=Math.max(0,1-e.attack/arrowFlight)
  const lift=t>0||simple?1:bowLift(e.attack)
  const dx=T.MathUtils.lerp(bowRest[0],bowAim[0],lift),dz=T.MathUtils.lerp(bowRest[2],bowAim[2],lift)
  const x=e.x+dx*Math.cos(yaw)+dz*Math.sin(yaw)
  const y=e.y+T.MathUtils.lerp(bowRest[1],bowAim[1],lift),z=e.z-dx*Math.sin(yaw)+dz*Math.cos(yaw)
  const ex=e.x*.21,ey=beachEye-5,ez=-6
  p.set(x+(ex-x)*t,y+(ey-y)*t+10*t*(1-t),z+(ez-z)*t)
  dir.set(ex-x,ey-y+10*(1-2*t),ez-z).normalize()
  q.copy(p).addScaledVector(dir,-(t>0?2.6:.76))
  r.copy(p).addScaledVector(dir,.48)
  segment(p,r,.15,tip,2)
  segment(p,q,.084,hot,1.55)
  if(!simple&&t>0){
   r.lerpVectors(p,q,1.7)
   segment(q,r,.055,fire)
  }
 }

 return {
  get count(){return count},
  update(enabled:boolean,army:Enemy[],simple:boolean){
   count=0
   if(enabled)for(const e of army){
    if(e.hidden||e.reserve||e.frozen)continue
    if(e.id==='naval_shell')tail(e,simple)
    else if(e.id==='light_warship')charge(e,simple)
    else if(aimingFromShore(e))bow(e,simple)
   }
   batch.count=count
   batch.visible=count>0
   if(count)batch.instanceMatrix.needsUpdate=batch.instanceColor!.needsUpdate=true
  },
  dispose(){batch.removeFromParent();batch.dispose();geo.dispose();mat.dispose()}
 }
}
