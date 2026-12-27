import * as T from 'three'
import type {Game} from './game'
import type {SummonId} from './command'
import {guardianKit,dragon,tiger,phoenix,turtle,immortal} from './guardianModels'

const actors={dragon,tiger,phoenix,turtle,immortal}
const light={dragon:0x4affda,tiger:0xf9f5c5,phoenix:0xff9733,turtle:0x55caff,immortal:0x87ffff}
const sockets:Record<SummonId,[number,number,number]>={
 dragon:[2.5,.27,.15],tiger:[2.26,-.43,.41],phoenix:[1.96,.78,.12],
 turtle:[2.48,.06,.21],immortal:[1.4,.763,.24]
}
const tau=Math.PI*2,smooth=T.MathUtils.smoothstep
const {sin,cos}=Math

export function guardianFx(scene:T.Scene,camera:T.PerspectiveCamera){
 const group=new T.Group(),rig=new T.Object3D()
 group.name='Celestial guardian'
 group.visible=false
 scene.add(group)
 const k=guardianKit(group),start=new T.Vector3(),end=new T.Vector3()
 const side=new T.Vector3(),up=new T.Vector3(),delta=new T.Vector3()
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
 const ivory=0xfff7cb
 function ray(x:T.Vector3,y:T.Vector3,r:number,color:number){
  k.flare(color,x.x,x.y,x.z,y.x,y.y,y.z,r)
 }
 function path(point:T.Vector3,u:number,h:number=0,v:number=0){
  return point.lerpVectors(start,end,u).addScaledVector(side,h).addScaledVector(up,v)
 }

 // Contact is immediate in the simulation. Draw the source-to-impact trace
 // on that frame, then retract it towards the hit and shed moving fragments.
 function attack(id:SummonId,age:number,low:boolean){
  const tint=light[id]
  const u=Math.min(1,age/.48),weight=1-smooth(u,.14,1)
  const dist=Math.max(1,start.distanceTo(end))
  const w=Math.min(.129,.034+dist*.0014)*weight
  const impact=Math.min(2.4,.44+dist*.025)
  side.setFromMatrixColumn(camera.matrixWorld,0)
  up.setFromMatrixColumn(camera.matrixWorld,1)
  k.space.identity()
  const tail=smooth(u,.186,.85)
  if(id==='dragon'){
   const n=low?8:15
   path(a,tail)
   for(let i=1;i<=n;i++){
    const f=i/n,t=tail+(1-tail)*f,j=sin(f*Math.PI)*weight
    path(b,t,j*.38*sin(i*74+age*13),j*(.9+.52*sin(i*24+age*11)))
    k.line(tint,a.x,a.y,a.z,b.x,b.y,b.z,w*.76)
    ray(a,b,w*1.16,ivory)
    if(i%3===0)ray(a,path(c,t,-j*.83,j*1.37),w*.66,tint)
    a.copy(b)
   }
  }else if(id==='tiger'){
   for(let i=-1;i<=1;i++){
    const gap=impact*.37*i
    ray(path(a,tail,gap*.37),path(b,1,gap),w,0x9de8ff)
    ray(path(a,1,gap-impact*.67,impact*.84),path(b,1,gap+impact*.68,-impact*.84),w*1.91,ivory)
   }
  }else if(id==='phoenix'){
   for(let i=-2;i<=2;i++){
    const mid=tail+.55*(1-tail)
    path(a,tail)
    path(b,mid,i*weight*.49,weight*(1+.39*cos(i)))
    path(c,1,i*impact*.16,0)
    ray(a,b,w*1.93,0xff5112);ray(b,c,w*2.3,tint)
    ray(b,path(a,.86+tail*.14,i*weight*.12),w,ivory)
   }
  }else if(id==='immortal'){
   for(let i=-1;i<=1;i++){
    path(a,tail,-.27*i,1.13*i)
    path(b,1,i*impact*.33,.04*i)
    delta.subVectors(b,a).normalize()
    if(delta.lengthSq()===0)continue
    c.copy(b).addScaledVector(delta,-Math.min(2.45,a.distanceTo(b)))
    ray(a,c,w*.83,0x57deff)
    ray(c,b,w*1.39,ivory)
    a.copy(c).addScaledVector(up,-.31*weight)
    b.copy(c).addScaledVector(up,.31*weight)
    ray(a,b,w*1.14,0xffad35)
   }
  }else{
   for(let i=0;i<3;i++){
    const angle=i*tau/3+u*tau,h=cos(angle),v=sin(angle)
    ray(path(a,tail,.31*h,.31*v),path(b,1,h*.11,v*.11),w*1.49,tint)
   }
  }
  for(let i=0;i<(low?8:16);i++){
   const angle=i*2.4+u*.41
   const r=(.17+u*(1+i%4*.28))*impact
   const h=r*cos(angle),v=r*sin(angle)
   ray(path(a,1,h*.48,v*.48),path(b,1,h,v),w*1.01,i%2?tint:ivory)
  }
 }

 return {
  update(g:Game,clear:boolean,reduced:boolean,low:boolean){
   const s=g.command.active
   group.visible=!!s&&g.unified&&!clear&&(g.state==='combat'||g.state==='paused')
   if(!group.visible||!s)return
   k.begin()
   const id=s.id,t=reduced?.11:s.age,energy=light[id]
   const release=reduced?0:1-smooth(s.pulse,.055,.49)
   const entry=reduced?1:smooth(t,0,.43)*smooth(s.duration-t,0,.48)
   const charge=reduced?0:s.pulse===99?smooth(t,.09,.65):smooth(s.pulse,1.02,1.45)
   const lunge=release*(id==='tiger'?.16:.052)-.034*charge
   // A flanking air lane. Project into the current frustum so the summon
   // remains visible above defenders, at both coastal and ground eye height.
   const depth=8.4+lunge*8+1.42*(1-entry)
   const half=depth*Math.tan(camera.fov*Math.PI/360)
   const scale=half*Math.min(.146,camera.aspect*.112)*(.14+.86*entry)
   const hover=reduced?0:.028*sin(t*2.12)
   rig.position.set((-.557+lunge)*half*camera.aspect,(.216+hover-.064*(1-entry))*half,-depth)
   rig.rotation.set(.114,.18+release*.32,.041*(reduced?0:sin(t*2))-.15*release,'YXZ')
   rig.scale.setScalar(scale)
   rig.updateMatrix()
   k.space.multiplyMatrices(camera.matrixWorld,rig.matrix)
   actors[id](k,t,release,low)

   // Six linked edge plates distinguish the defensive summon while its
   // serpent and swimming limbs remain visible inside the barrier.
   if(id==='turtle'){
    for(let i=0;i<6;i++){
     const f=i*tau/6+.055*sin(t)
     const h=2.28*cos(f),v=1.87*sin(f)
     k.line(energy,h,v,-1.44,2.28*cos(f+tau/6),1.87*sin(f+tau/6),-1.44,.022)
     k.flare(ivory,.91*h,.91*v,-1.42,1.09*h,1.09*v,-1.42,.119)
    }
   }
   if(!reduced){
    for(let i=0;i<(low?9:18);i++){
     const f=i*2.4+t*.67,x=2.61*cos(f),z=1.49*sin(f)
     const u=(t*.69+i*.382)%1,y=2.83*u-1.43
     const w=(.044+.065*(1-entry))*sin(u*Math.PI)
     k.flare(i%3?energy:ivory,x,y,z,x-.138,y+.136,z,w)
    }
    const p=sockets[id]
    for(let i=0;i<6&&charge+release>0;i++){
     const f=i*tau/6+t*3.4,r=.56-.37*charge-.22*release
     k.flare(energy,p[0],p[1],p[2],p[0]+r*cos(f),p[1]+r*sin(f),p[2]+.1,.092*(charge+release))
    }
    if(s.pulse<.48){
     start.fromArray(p).applyMatrix4(k.space)
     end.set(s.x,s.y,s.z)
     if(delta.copy(end).applyMatrix4(camera.matrixWorldInverse).z<-.1)attack(id,s.pulse,low)
    }
   }
   k.end()
  },
  dispose(){group.removeFromParent();k.dispose()}
 }
}
