import * as T from 'three'
import type {Enemy} from './game'
import type {Sheet} from './meteorFx'
import {shipYaw} from './campaigns'
import {waterLevel} from './shore'
import {sandTracks} from './sandTracks'

const {sin,cos,exp}=Math
const smooth=T.MathUtils.smoothstep
const lifetime=7,capacity=12,boards=10

// Splintered ends, a charred underside and two edges catching the sun.
function timber(){
 const geo=new T.BoxGeometry(1,1,1,1,1,4)
 const pos=geo.getAttribute('position'),rgb=new T.Color()
 const colors=new Float32Array(pos.count*3)
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
  // Fractures at the burnt end bite more deeply across the grain.
  const end=x+Math.sign(x)*(x<0?.107:.038)*(sin(18*z+3*x)-1)
  pos.setX(i,end)
  rgb.setHex(y<0?0x421e18:z===.5?0xffcf84:0xd48545)
  rgb.multiplyScalar((x<0?.39:1)*(.91+.19*sin(z*18))).toArray(colors,i*3)
 }
 geo.setAttribute('color',new T.BufferAttribute(colors,3))
 return geo
}

// A fixed pool stores positions, never Enemy references. Smoke, flames and
// spray join the existing depth-faded particle batch. Use the ship's light
// batch for glints on the waves beneath the gunwale and smouldering wood.
export function shipwreckFx(root:T.Group,sheet:Sheet,light?:Sheet){
 const pool=Array.from({length:capacity},()=>({x:0,z:0,yaw:0,key:0,age:lifetime}))
 const batch=new T.InstancedMesh(timber(),new T.MeshBasicMaterial({vertexColors:true}),capacity*boards)
 batch.name='driftwood'
 batch.frustumCulled=batch.visible=false
 batch.count=0
 batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
 root.add(batch)
 const tracks=sandTracks(root)
 const obj=new T.Object3D()
 let cursor=0
 function sink(e:Enemy){
  const w=pool[cursor]
  cursor=(cursor+1)%capacity
  w.x=e.x;w.z=e.z;w.yaw=shipYaw(e);w.key=e.uid;w.age=0
 }
 function clear(){
  tracks.clear()
  cursor=batch.count=0
  for(const w of pool)w.age=lifetime
  batch.visible=false
 }
 function burning(e:Enemy,time:number,low:boolean,storm:number){
  if(e.hp<=0||e.hp*2>e.maxHp||e.frozen||e.reserve||e.hidden)return
  const angle=shipYaw(e),side=e.uid%2?1:-1
  // Keep the boarding line and the escorts' forward muzzle unobstructed.
  const x=e.x+2.58*side*cos(angle)+1.35*sin(angle)
  const z=e.z-2.58*side*sin(angle)+1.35*cos(angle)
  const y=e.y+2.1
  const scale=1.24-.94*e.hp/e.maxHp
  if(!low&&light){
   const px=x+side*1.36*cos(angle),pz=z-side*1.36*sin(angle)
   const flicker=.7+.13*sin(9*time+e.uid)+.14*cos(17*time+e.uid)
   light(px,waterLevel(px,pz,time,storm)+.11,pz,1.55*scale,2.61*scale,angle,5,time,e.uid,.7*scale*flicker)
   for(let i=0;i<3;i++){
    const a=(time*.94+i*.34+e.uid*.19)%1
    const size=.11+.095*sin(a*Math.PI)
    light(x+side*(.25*sin(i*9)+a*a),y+(.47+2.91*a)*scale,z+.31*i-a*.8,size,size*1.84,.22,4,a,e.uid+i,.91*sin(a*Math.PI))
   }
  }
  for(let i=0;i<(low?3:6);i++){
   const u=(time*.61+i*.37+e.uid*.19)%1
   const w=scale*(.6+1.36*u)
   const curl=side*(.36*sin(i*7+u*6)+.68+1.7*u*u)
   sheet(x+u*curl,y+.65+u*3.93,z-u*(.5+1.36*storm),w,w*1.12,u*.5,0,u,e.uid+i,.76*(1-smooth(u,.31,1))*smooth(u,0,.19))
  }
  for(let i=0;i<(low?1:3);i++){
   const h=scale*(1.47+.36*sin(11*time+i*8))
   sheet(x+.33*i*side,y+h*.46,z+.23*i,.62*scale,h,-.17*side,1,time,e.uid+i,.93)
  }
 }
 function splash(x:number,z:number,t:number,key:number){
  if(t>=.54)return
  const u=t/.54,reach=.17+1.08*u,h=.18+4*u*(1-u)
  for(let i=-1;i<=1;i++)
   sheet(x+reach*i,.15+h*.28,z+.24,.29+.23*u,h*(i?.72:.47),-i*.56,3,t,key+i,1-smooth(u,.32,1))
 }
 function update(dt:number,army:Enemy[],time:number,storm:number,low:boolean){
  tracks.update(dt,army,low)
  batch.count=0
  for(const e of army){
   if(e.landing||e.id==='light_warship')burning(e,time,low,storm)
   const j=e.plunge
   if(j?.landed!==undefined)splash(j.x,j.z,e.age-j.landed,e.uid)
  }
  for(const w of pool){
   if(w.age>=lifetime)continue
   const t=w.age+=dt
   if(t<.12||t>=lifetime)continue
   const s=sin(w.yaw),c=cos(w.yaw)
   // The listing side hits the sea first. Foamy sheets peel away from
   // the gunwales in staggered rows, then collapse as the mast goes under.
   if(t<3.4)for(let i=0;i<(low?6:12);i++){
    const side=i%2?1:-1
    const offset=4.5-9*((i>>1)/(low?2:5))
    const u=t-.29-.11*(4.5-offset)-(side===(w.key%2?-1:1)?0:.25)
    if(u<0||u>1.68)continue
    const dx=side*(2.51+u*1.92),h=3.41*(1-exp(-7*u))*(1-smooth(u,.16,.99))
    const x=w.x+dx*c+offset*s,z=w.z-dx*s+offset*c
    const y=waterLevel(x,z,time,storm)
    sheet(x,y+.09+h*.35,z,1.26+u*.5,.49+h*.57,-side*.43,3,u,w.key+i,.92*(1-smooth(u,.38,1.68)))
   }
   for(let i=0;i<(low?6:boards);i++){
    const k=.5+.5*sin(i*7.46+w.key),u=t-.13-.36*k
    if(u<=0)continue
    const side=i%2?1:-1
    const across=side*(1.75+(2.15+1.93*k)*(1-exp(-2*u)))
    const fore=3.1*cos(i*2.44+w.key)+.36*u
    const x=w.x+across*c+fore*s+.16*u,z=w.z-across*s+fore*c
    const launch=.65+.31*k,air=Math.min(1,u/launch)
    const roll=air*Math.PI*(side*2)
    const yaw=w.yaw+2.7*k+side*.16*u
    const wave=waterLevel(x,z,time,storm)
    const tilt=waterLevel(x+.5*cos(yaw),z-.5*sin(yaw),time,storm)-wave
    const drop=smooth(t,5.1+.78*k,lifetime)
    const y=wave+.055+(.96+3.97*air)*(1-air)*2.1-drop*.87
    obj.position.set(x,y,z)
    obj.rotation.set(roll+.13*sin(u*4+i),yaw,tilt*1.61+sin(roll)*.58,'YXZ')
    const beam=i%4===0
    obj.scale.set(beam?2.35+1.55*k:1.1+1.79*k,beam?.29:.13+.07*k,beam?.29:.25+.23*k)
    obj.updateMatrix()
    batch.setMatrixAt(batch.count++,obj.matrix)
    const contact=u-launch
    if(beam&&contact>0&&contact<3.2){
     // A broken spar smoulders after re-entry. The fire gutters out,
     // leaving two low, wind-blown plumes of steam above its charred end.
     const tip=obj.scale.x*.34
     const px=x-tip*cos(yaw),pz=z+tip*sin(yaw)
     const py=waterLevel(px,pz,time,storm)+.16
     const heat=smooth(contact,.04,.36)*(1-smooth(contact,.54,1.64))
     const h=.45+.19*sin(17*u+w.key)
     if(heat>0)sheet(px,py+h*.39,pz,.36,h,-.24,1,u,w.key+i,heat*.83)
     if(!low){
      if(heat>0)light?.(px,py,pz,.85,1.26,yaw,5,u,w.key+i,heat*.39)
      for(let j=0;j<2;j++){
       const a=(contact*.89+j*.5+k)%1
       const alpha=smooth(contact,.24,.58)*(1-smooth(contact,1.6,3.2))*sin(Math.PI*a)
       sheet(px+.99*a,py+.28+1.3*a,pz-.35*a,.33+.68*a,.46+.82*a,.46*a,0,.45+a,w.key+i+j,alpha*.63)
      }
     }
    }
    if(contact>=0&&contact<.67)
     sheet(x,wave+.16,z,1.42,.23+.51*sin(contact*4.68),0,3,contact,w.key+i,1-smooth(contact,.24,.67))
   }
  }
  batch.visible=batch.count>0
  if(batch.visible)batch.instanceMatrix.needsUpdate=true
 }
 function dispose(){tracks.dispose();batch.removeFromParent();batch.dispose();batch.geometry.dispose();batch.material.dispose()}
 return {sink,update,clear,dispose,get count(){return batch.count}}
}
