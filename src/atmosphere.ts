import * as T from 'three'
import type {Enemy} from './game'
import {shipYaw} from './bay'
import {arrowTip} from './models'
import {createMagic} from './magic'
import {createPyro} from './pyro'
import type {createPost} from './post'

const cyan=0x23dcff,gold=0xff9425
export function createEffects(post:ReturnType<typeof createPost>){
 const magic=createMagic(post.root,post.depth),pyro=createPyro(post.root,post.depth)
 const size=384,axis=new T.Vector3(0,1,0),delta=new T.Vector3(),obj=new T.Object3D()
 const a=new T.Vector3(),b=new T.Vector3(),velocity=new T.Vector3(),color=new T.Color()
 const batch=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false
 }),size)
 batch.frustumCulled=false;batch.count=0;batch.renderOrder=5
 batch.instanceMatrix.setUsage(T.DynamicDrawUsage);batch.setColorAt(0,color)
 batch.instanceColor!.setUsage(T.DynamicDrawUsage);post.root.add(batch)
 const pool=Array.from({length:size},()=>({a:new T.Vector3(),b:new T.Vector3(),v:new T.Vector3(),age:1,life:0,width:0,tint:0}))
 let cursor=0
 function stroke(start:T.Vector3,end:T.Vector3,width:number,tint:number,life:number){
  const s=pool[cursor++%size]
  s.a.copy(start);s.b.copy(end);s.v.set(0,0,0)
  s.age=0;s.life=life;s.width=width;s.tint=tint
  return s
 }
 function sparks(p:T.Vector3,amber:boolean,scale:number){
  for(let i=0;i<13;i++){
   const angle=i*2.4
   velocity.set(Math.sin(angle)*4,1+i%7,Math.cos(angle)*5).multiplyScalar(scale)
   b.copy(p).addScaledVector(velocity,.082)
   stroke(p,b,.061*scale,amber||i%4===0?gold:cyan,.21+(i%6)*.043).v.copy(velocity)
  }
 }
 // The bolt tips and muzzle use each weapon's local geometry units.
 function muzzle(gun:T.Group,i:number,out:T.Vector3){
  if(i===0)out.set(0,-131,-1109)
  else if(i===1)out.set(0,-.295,-1.13)
  else out.copy(arrowTip)
  return gun.localToWorld(out)
 }
 function fire(start:T.Vector3,end:T.Vector3,i:number){
  const amber=i===2,heavy=i===1,life=heavy?.18:amber?.21:.12
  const width=heavy?.115:amber?.046:.027
  stroke(start,end,width,amber?gold:cyan,life)
  stroke(start,end,width*.41,0xfff9e8,life*.74)
  // Two twisting gold filaments wind along the longbow's line of fire.
  if(amber)for(const side of [-1,1]){
   a.copy(start)
   for(let n=1;n<=24;n++){
    const t=n/24,r=.17*side*Math.sin(Math.PI*t)
    b.lerpVectors(start,end,t)
    b.x+=r*Math.cos(t*13);b.y+=r*Math.sin(t*13)
    stroke(a,b,.026,0xffc442,life+.04);a.copy(b)
   }
  }
  if(heavy)sparks(start,false,.13)
 }
 function trail(start:T.Vector3,end:T.Vector3){
  stroke(start,end,.175,0x168aff,.154)
  stroke(start,end,.081,0x68fdff,.094)
 }
 function death(e:Enemy){
  a.set(e.x,e.y,e.z)
  if(e.frozen)magic.thaw(a)
  if(e.def.isBoss){
   a.y+=7.6
   post.pulse(a,1.8,.08)
  }else if(e.def.lane==='land'){
   a.y+=1;pyro.explode(a,'land')
  }else if(e.id==='light_warship'||e.id==='transport_ship'){
   a.y+=1.4;pyro.explode(a,'ship',shipYaw(e))
   post.pulse(a,1.5,.064)
  }else pyro.explode(a,'water')
 }
 function cast(e:Enemy,ice:boolean){
  a.set(e.x,e.y,e.z)
  magic.cast(a,ice,e.def.lane==='sea',!!e.def.isBoss)
  if(!ice){
   post.pulse(a,.72,.128)
   if(!e.hp)death(e)
  }
 }
 function hit(e:Enemy,point:T.Vector3,index:number,weak:boolean){
  if(weak){
   pyro.explode(point,'critical');post.pulse(point,1.35,.045)
  }else if(index===1&&e.hp){
   pyro.explode(point,'cannon');post.pulse(point,1,.05)
  }else sparks(point,index===2,index===2?1.4:1)
  if(!e.hp)death(e)
 }
 const from=new T.Vector3(),to=new T.Vector3()
 function location(out:T.Vector3,e:Enemy){
  return out.set(e.x,e.y+(e.def.isBoss?7:e.def.lane==='land'?1.3:e.id==='sea_drake'?1.6:3),e.z)
 }
 function blessing(kind:'split'|'chain'|'burn',source:Enemy,target:Enemy,origin:T.Vector3){
  location(to,target)
  if(kind==='chain'){
   location(from,source)
   a.copy(from)
   for(let j=1;j<=11;j++){
    b.lerpVectors(from,to,j/11)
    if(j<11){
     b.y+=Math.sin(j*5.2+target.uid)*.51
     b.x+=Math.cos(j*8.4)*.29
    }
    stroke(a,b,.23,0xa853ff,.36)
    stroke(a,b,.09,0xffeeff,.27)
    a.copy(b)
   }
  }else if(kind==='split'){
   stroke(origin,to,.055,0x20ffd4,.23)
   stroke(origin,to,.022,0xedffff,.15)
  }else{
   for(let j=0;j<12;j++){
    a.copy(to);a.x+=.58*Math.sin(j*2);a.z+=.46*Math.cos(j*2)
    b.copy(a);b.y+=.52+j%3*.26
    stroke(a,b,.15,j%2?0xff3604:gold,.36).v.set(0,3+j%4,0)
   }
  }
  if(kind!=='burn')sparks(to,false,.72)
  if(!target.hp)death(target)
 }
 function update(dt:number,clear:boolean){
  magic.update(dt,clear);pyro.update(dt,clear)
  if(clear)cursor=0
  let n=0
  for(const s of pool){
   if(clear)s.life=0
   if(s.age>=s.life)continue
   const t=s.age+=dt
   if(t>=s.life)continue
   const k=1-t/s.life
   delta.subVectors(s.b,s.a)
   obj.position.lerpVectors(s.a,s.b,.5).addScaledVector(s.v,t)
   if(s.v.y)obj.position.y-=9.5*t*t
   const w=s.width*Math.sqrt(k)
   obj.scale.set(w,delta.length()*.5,w)
   obj.quaternion.setFromUnitVectors(axis,delta.normalize())
   obj.updateMatrix();batch.setMatrixAt(n,obj.matrix)
   batch.setColorAt(n++,color.setHex(s.tint).multiplyScalar(2.36*k))
  }
  batch.count=n;batch.visible=n>0
  if(n){batch.instanceMatrix.needsUpdate=true;batch.instanceColor!.needsUpdate=true}
 }
 function dispose(){
  pyro.dispose();magic.dispose();batch.removeFromParent()
  batch.geometry.dispose();batch.material.dispose();batch.dispose()
 }
 function splash(point:T.Vector3){pyro.explode(point,'water')}
 return {cast,hit,fire,blessing,muzzle,trail,splash,update,dispose}
}
