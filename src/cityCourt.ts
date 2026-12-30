import * as T from 'three'
import {gateCitadel,Surface} from './gateCitadel'
import {GateBatch,dice,weatherStone} from './gateLand'
import {pineBough} from './bastionWorld'
import {trainingGate} from './trainingGate'
import type {Branch} from './training'

export const plots:Record<Branch,[number,number,number]>={
 walls:[0,0,11.75],repair:[-6.17,0,4.77],power:[6.17,0,4.77],
 mana:[-6.17,0,-5.62],haste:[6.17,0,-5.62]
}
const {sin,cos,PI}=Math
const sides=[-1,1],gold=0xfabc62,bronze=0x975828,slate=0x68677a,cream=0xb8a792
type Point=[number,number,number]

function courtyardTrees(){
 const timber=new Surface(),leaves=new GateBatch(),r=dice(96)
 const card=new T.PlaneGeometry(1,1),q=new T.Quaternion()
 for(const s of sides)for(const [x,z,h] of [[11.29,-8.68,3.45],[11.62,-3,2.3],[11.79,7.67,2.9],[4.43,-10.64,2.65]]){
  const base=x*s,pt=(u:number,y:number,v:number):Point=>[base+u*s,y*h,z+v]
  timber.rod(pt(0,0,0),pt(.22,.34,.12),.184,0x493226,.125,7)
  timber.rod(pt(.22,.34,.12),pt(-.13,.73,0),.132,0x4b3121,.087,7)
  for(let k=0;k<6;k++){
   const a=k*2.4+.2,d=(6-k)*.158,u=cos(a)*d,v=sin(a)*d,t=.52+k*.092
   timber.rod(pt(.125-.06*k,t-.231,.08),pt(u,t-.07,v),.095,0x44271d,.042)
   for(let i=0;i<13;i++){
    const b=i*2.4,dist=.18*Math.sqrt(i),p=pt(u+sin(b)*dist,t+r()*.06-dist*.09,v+cos(b)*dist)
    q.setFromEuler(new T.Euler(-r()*1.3,r()*PI,r()*.31,'YXZ'))
    leaves.put(card,i%2?0x76904c:0x446445,...p,1.24,.83,1,q,1.38+r()*.85)
   }
  }
 }
 card.dispose()
 const group=new T.Group()
 const canopy=leaves.mesh(new T.MeshLambertMaterial({map:pineBough(),vertexColors:true,side:T.DoubleSide,alphaTest:.37}))
 canopy.castShadow=true
 group.add(timber.mesh('Windswept pines',new T.MeshStandardMaterial({vertexColors:true})),canopy)
 return group
}

function paths(granite:T.Texture){
 const stone=new Surface(),trim=new Surface(),r=dice(311)
 const root=new T.Group()
 stone.block(0,-4.58,-.81,26.1,9.01,21.84,0x36323d)
 // Stagger individual flagstones, including the slightly lighter main avenues.
 for(let row=0;row<27;row++){
  const z=(row-13)*.8-.6
  for(let col=-12;col<=12;col++){
   const x=(col+row%2*.5)*1.086
   if(Math.abs(x)>12.82)continue
   const road=Math.abs(x)<1.38||Math.abs(z+.6)<1.07
   stone.block(x,-.063,z,1.074,.126,.789,road?cream:0x897d74,.77+.29*r())
  }
 }
 for(const s of sides){
  trim.block(s*1.37,.016,-.7,.052,.022,20.94,bronze)
  trim.block(0,.017,-.6+s*1.24,25,.019,.055,bronze)
  for(let i=0;i<21;i++){
   const z=i*1.03-10.75
   stone.block(12.88*s,-.46,z,.73,1.95,1.015,slate,.82+r()*.25)
   stone.block(12.88*s,.53,z,.84,.17,1.014,cream)
   stone.block(12.88*s,.89,z,.72,.59,.62,slate)
   stone.block(12.88*s,1.206,z,.76,.09,.68,cream)
   for(let j=0;j<8;j++)stone.block(s*12.98,-1.86-j*.835,z,.55,.817,1.013,slate,.47+r()*.39)
  }
 }
 for(let i=-12;i<=12;i++){
  const x=i*1.036
  stone.block(x,-.51,-11.35,1.02,2.05,.78,slate)
  stone.block(x,.53,-11.35,1.02,.17,.82,cream)
  stone.block(x,.88,-11.35,.64,.58,.69,slate)
  stone.block(x,1.21,-11.35,.69,.11,.76,cream)
 }
 // Dress the edges of the four yards with broken rock, moss tufts and flowers.
 for(const s of sides)for(let i=0;i<128;i++){
  const along=i<82,x=s*(along?10.52+r()*1.83:1.94+r()*8.5)
  const z=along?r()*19.35-10.35:-10.35+r()*.93
  if(Math.abs(z+.6)<1.27||Math.abs(x)>11.55&&Math.abs(z-8.83)<.65)continue
  const h=.103+.236*r()
  const color=i%4?0x567032:0x748342
  stone.block(x,h*.092,z,.21+.28*r(),h*.48,.316,i%4?color:slate)
  for(let j=0;j<7;j++){
   const a=j*2.4,d=r()*.32,dx=cos(a)*d,dz=sin(a)*d
   const top:Point=[x+dx,h*(1.31+r()*.55)-.39*d,z+dz]
   stone.quad([x-.066,.04,z+dz],[x+.066,.04,z+dz],top,top,color,.76+r()*.63)
   if(j===3&&i%5===0)stone.block(...top,.11,.078,.115,i%2?0xffc8ae:0xf8daaa)
  }
 }
 // Octagonal compass rose flush with the crossing of the two streets.
 const pt=(a:number,d:number,y:number):Point=>[cos(a)*d,y,sin(a)*d-.6]
 for(let i=0;i<32;i++){
  const a=i*PI/16,b=a+PI/16
  trim.quad(pt(b,1.58,.035),pt(a,1.58,.035),pt(a,0,.035),pt(b,0,.035),0x303039)
  for(const d of [1.34,1.51])trim.rod(pt(a,d,.051),pt(b,d,.051),.034,gold)
  trim.rod(pt(a,1.36,.05),pt(a,1.5,.05),.013,bronze)
  if(i%4===0)for(const s of sides){
   const e=pt(a+s*PI/8,.33,.07)
   trim.quad(pt(a,0,.13),e,pt(a,i%8?1:1.31,.07),pt(a,0,.13),s>0?gold:bronze)
  }
 }
 const pavement=stone.mesh('Inner court masonry',new T.MeshStandardMaterial({vertexColors:true}))
 weatherStone(pavement,granite,2.75)
 pavement.material.roughness=.62
 pavement.material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 paving;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n paving=position;')
  shader.fragmentShader='varying vec3 paving;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 floorPt=vec2(abs(paving.x),paving.z);
   float side=min(12.61-floorPt.x,min(floorPt.y+11.1,10.1-floorPt.y));
   float rear=length(floorPt-vec2(6.17,-5.62))-3.15;
   float front=length(max(abs(floorPt-vec2(6.17,4.77))-vec2(3.95,2.52),0.));
   outgoingLight*=mix(.46,1.,smoothstep(.0,.84,min(min(rear,front),side)));
   float grass=texture2D(map,paving.xz*.31).g+.67*texture2D(map,paving.zx*1.16).r;
   float path=min(floorPt.x-1.21,abs(floorPt.y+.6)-1.18);
   float fade=smoothstep(.0,.21,path)*(1.-smoothstep(.04,1.33,min(min(front,rear),side)+path*.083));
   outgoingLight*=mix(vec3(1.),vec3(.51,.76,.38),fade*smoothstep(.46,.91,grass));
   float lamp=min(length(floorPt-vec2(11.97,-.32)),length(floorPt-vec2(1.66,-10.36)));
   outgoingLight+=vec3(.42,.155,.017)*exp(-1.42*lamp);
   #include <opaque_fragment>`)
 }
 pavement.receiveShadow=true
 root.add(pavement,trim.mesh('Compass and brass inlay',new T.MeshStandardMaterial({
  vertexColors:true,metalness:.57,roughness:.38,side:T.DoubleSide
 })),courtyardTrees())
 return root
}

function porter(color:number){
 const root=new T.Group(),body=new Surface()
 const mat=new T.MeshStandardMaterial({vertexColors:true})
 for(const s of sides){
  body.rod([.11*s,.63,0],[.16*s,.43,.062],.061,color,.044)
  body.rod([.16*s,.43,.062],[.1*s,.42,.16],.054,color,.044)
 }
 body.rod([0,.25,0],[0,.66,0],.166,color,.13,8)
 body.rod([0,.42,0],[0,.476,0],.153,0x44281d,.16)
 body.rod([0,.64,0],[0,.81,0],.094,0xc7855f,.093,7)
 body.rod([0,.781,0],[0,.932,0],.257,0xdaa758,.012,12)
 body.block(0,.547,-.171,.254,.352,.112,0x98562e)
 body.block(0,.585,-.178,.255,.033,.119,0xf1c370)
 root.add(body.mesh('Merchant',mat))
 const feet=sides.map(s=>{
  const leg=new Surface()
  leg.block(0,-.143,0,.08,.278,.112,0x281f25)
  leg.block(0,-.262,.039,.083,.057,.157,0x151829)
  const obj=leg.mesh('Walk',mat)
  obj.position.set(s*.066,.29,0)
  root.add(obj)
  return obj
 })
 return {root,walk(t:number,index:number){
  const a=t*.14+index*1.87,d=sin(a)*(index===1?9.3:3.56)
  if(index===1)root.position.set(d,0,-.6)
  else root.position.set(index===0?-.4:.47,0,d+(index===0?-5.54:4.42))
  root.rotation.y=(index===1?PI/2:0)+Math.atan2(.052,cos(a))
  feet[0].rotation.x=sin(11*d)*.49
  feet[1].rotation.x=-feet[0].rotation.x
 }}
}

// Geometry shared with the firing line stays in the original local gate coordinates.
export function cityCourt(scene:T.Scene,wall:T.Group,granite:T.Texture){
 const gate=trainingGate(),upper=gateCitadel(true,1).root
 upper.scale.set(.73,.86,.71)
 upper.position.y=3.48
 upper.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=o.receiveShadow=true})
 const wings=[new Surface(),new Surface(),new Surface()]
 for(const s of sides){
  for(const x of [6.64,10.45,14.3,18.2]){
   const u=x*s
   wings[0].block(u,-2.88,4.29,.49,5.37,.46,0x49312c)
   for(const y of [-.58,-2.77,-5.19]){
    wings[0].block(u,y,4.4,.72,.29,.36,bronze)
    wings[0].rod([u,y,4.58],[u,y,4.72],.116,gold,.033)
   }
   wings[1].block(u,-.15,4.32,1.03,.35,.66,0xc1a27e)
   wings[2].block(u,-1.62,4.56,.69,1.53,.11,0x123e53)
   // Red silk, gilt hems and split tails on the outboard posts.
   if(x===14.3||x===6.64){
    const pt=(d:number,y:number):Point=>[u+d,y,4.67+.09*cos(5*d)]
    wings[2].rod(pt(-.59,-2.92),pt(.59,-2.92),.056,gold)
    for(let j=0;j<6;j++){
     const a=(j-3)*.146,b=a+.146
     const hem=(d:number)=>-4.56+.61*Math.abs(d)
     wings[2].quad(pt(a,-2.94),pt(b,-2.94),pt(b,hem(b)),pt(a,hem(a)),0x9f171e,.89+.16*sin(j))
     wings[2].rod(pt(a,hem(a)),pt(b,hem(b)),.03,gold)
    }
    for(const d of sides){
     wings[2].rod(pt(.268*d,-3.57),pt(0,-3.16),.03,gold)
     wings[2].rod(pt(.268*d,-3.57),pt(0,-4.05),.03,gold)
    }
   }
   for(const a of sides)for(const d of sides){
    wings[2].rod([u+d*.347,-1.62,4.65],[u,-1.62+a*.69,4.65],.042,gold)
    wings[2].rod([u,-1.62+a*.41,4.64],[u,-1.62,4.64],.001,0x5afaf0,.194,6)
   }
  }
  for(const y of [-.45,-2.84,-5.16])wings[1].block(12.64*s,y,4.29,14.64,.143,.21,bronze)
  wings[2].block(s*12.61,.22,4.08,14.68,.084,.15,gold)
  for(let i=0;i<11;i++){
   const pt=(k:number):Point=>[s*2.55*cos(k*PI/22),-2.68+2.55*sin(k*PI/22),4.53]
   wings[2].rod(pt(i),pt(i+1),.104,gold)
  }
 }
 wings[2].rod([0,.39,4.57],[0,.39,4.73],.556,gold,.423,12)
 wings[2].rod([0,.39,4.73],[0,.39,4.95],.39,0x18dbd1,.098,10)
 const brass=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.35,metalness:.34})
 const additions=wings.map((surface,i)=>surface.mesh('Bastion course '+(i+1),brass))
 wall.add(gate.root,upper,...additions)
 const people=[0x9a3623,0x307683,0x4d4769].map(porter)
 scene.add(paths(granite),...people.map(p=>p.root))
 return {
  preview(rank:number){
   const items:T.Object3D[]=[gate.root.children[rank],additions[rank-1]]
   if(rank===2)items.push(upper)
   return items
  },
  pose(t:number,rank:number,demo:number,success:number,quiet:boolean){
   const f=success<0||quiet?1:T.MathUtils.smoothstep(success,0,.56)
   gate.pose(t,rank,demo,success,quiet)
   for(let i=0;i<3;i++){
    additions[i].visible=rank>i
    additions[i].scale.y=rank===i+1?.06+.94*f:1
    gate.root.children[i+1].scale.x=rank===i+1?.04+.96*f:1
   }
   upper.visible=rank>=2
   upper.scale.y=.86*(rank===2?.04+.96*f:1)
   people.forEach((p,i)=>p.walk(t,i))
  }
 }
}
