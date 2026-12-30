import * as T from 'three'
import {Surface} from './gateCitadel'

export type Point=[number,number,number]
export type Animate=(time:number,demo:number,success:number,quiet:boolean)=>void
export const sides=[-1,1],{PI,cos,sin,abs}=Math,tau=2*PI
export const slate=0x67677a,steel=0x8992a2,iron=0x302d38,wood=0x592622,red=0x9d3522
export const gold=0xe7a145,bronze=0x995321,sun=0xffdb89,brick=0x9b5137,timber=0xae6942
export const indigo=0x332461,violet=0xb563ff,cyan=0x69f7ff,flame=0xff830a
export const sm=T.MathUtils.smoothstep
export const pulse=(x:number,a:number,b:number,c:number)=>sm(x,a,b)*(1-sm(x,b,c))

export function line(b:Surface,pts:Point[],w:number,c:number,end=w){
 for(let j=1;j<pts.length;j++)b.rod(pts[j-1],pts[j],w,c,j===pts.length-1?end:w)
}

export function ring(b:Surface,x:number,y:number,z:number,r:number,w:number,c:number,tilt=0,n=36){
 const p=(a:number):Point=>[x+r*cos(a),y+r*sin(a)*sin(tilt),z+r*sin(a)*cos(tilt)]
 for(let i=0;i<n;i++)b.rod(p(tau*i/n),p(tau*(i+1)/n),w,c,w,4)
}

export function gem(b:Surface,x:number,y:number,z:number,r:number,h:number,c:number){
 for(const s of sides)b.rod([x,y,z],[x,y+s*h,z],r,c,.001,6)
}

export function disc(b:Surface,x:number,y:number,z:number,r:number,c:number,vertical=false){
 const pt=(i:number):Point=>[x+r*cos(i*tau/24),y+(vertical?r*sin(i*tau/24):0),z+(vertical?0:r*sin(i*tau/24))]
 for(let i=0;i<24;i+=2)b.quad([x,y,z],pt(i),pt(i+1),pt(i+2),c)
}

// Fixed architecture is batched by finish. Moving parts keep individual
// pivots and share the same materials, including the hand-lit glass.
export function craft(){
 const root=new T.Group()
 const solid=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.58,metalness:.21})
 const trim=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.31,metalness:.57})
 const light=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false})
 const masonry=new Surface(),brass=new Surface(),lit=new Surface()
 let glow:T.DataTexture|undefined
 const veils:T.SpriteMaterial[]=[]
 function attach(geo:Surface,name:string,mat:T.Material,parent:T.Group=root){
  const mesh=geo.mesh(name,mat)
  if(!mesh.geometry.attributes.position.count){mesh.geometry.dispose();return}
  mesh.castShadow=mat!==light&&parent===root;mesh.receiveShadow=mat!==light
  parent.add(mesh)
 }
 function pivot(name:string,x:number,y:number,z:number){
  const node=new T.Group()
  node.name=name;node.position.set(x,y,z);root.add(node)
  return node
 }
 function halo(x:number,y:number,z:number,size:number,color:number){
  if(!glow){
   const data=new Uint8Array(64*64*4).fill(255)
   for(let i=0;i<4096;i++)data[i*4+3]=255*Math.max(0,1-Math.hypot(i%64-31.5,Math.floor(i/64)-31.5)/32)**2.6
   glow=new T.DataTexture(data,64,64)
   glow.magFilter=glow.minFilter=T.LinearFilter;glow.needsUpdate=true
  }
  const mat=new T.SpriteMaterial({map:glow,color,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false})
  veils.push(mat)
  const node=new T.Sprite(mat)
  node.position.set(x,y,z);node.scale.set(size,size,1);root.add(node)
  return node
 }
 function bake(){
  attach(masonry,'Courtyard stone, beams and tile',solid)
  attach(brass,'Ridge caps and brasswork',trim)
  attach(lit,'Glass and embers',light)
 }
 function dispose(){
  root.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose()})
  root.clear()
  for(const mat of [solid,trim,light,...veils])mat.dispose()
  glow?.dispose()
 }
 return {root,solid,trim,light,masonry,brass,lit,attach,pivot,halo,bake,dispose}
}
export type Shop=ReturnType<typeof craft>

export function foundation(k:Shop,power:boolean,rank:number){
 const {masonry:m,brass:b,lit:l}=k
 m.block(0,.074,0,8.04,.148,5.45,iron)
 for(let i=0;i<8;i++)for(let j=0;j<6;j++)
  m.block(i-3.5,.163,j*.904-2.26,.992,.132,.894,power?0x8c849c:0x8a7c73,.86+.13*sin(i*7+j))
 const color=power?slate:brick
 for(const s of sides){
  for(let i=0;i<15;i++){
   if(s===1&&rank&&abs(i-7)<3)continue
   m.block((i-7)*.534,.254,s*2.573,.521,.194,.302,color,.91+.17*sin(i*31))
  }
  for(let i=0;i<10;i++)m.block(s*3.855,.254,(i-4.5)*.478,.312,.194,.464,color,.93+.16*sin(i*5))
 }
 if(rank){
  m.block(0,.058,2.767,2.64,.116,.341,slate)
  m.block(0,.165,2.513,2.642,.102,.229,steel)
 }
 if(power){
  const sigil=rank?l:b,dye=rank?violet:0x9551b4
  const r=rank?.874:1.55,z=rank?1.26:0
  for(const rad of [r,r*.8])ring(sigil,0,.249,z,rad,.019,dye)
  for(let i=0;i<6;i++){
   const a=i*tau/6
   const p=(u:number,v:number):Point=>[r*u*sin(a+v),.252,z+r*u*cos(a+v)]
   line(sigil,[p(.13,0),p(.49,.22),p(.70,0),p(.46,-.2),p(.13,0)],.023,dye)
  }
  for(const s of sides){
   b.block(s*3.57,.245,0,.066,.029,4.59,indigo)
   b.block(0,.245,s*2.257,7.18,.029,.066,indigo)
   for(const d of sides){
    b.rod([s*3.57,.25,d*1.4],[s*2.68,.25,d*2.251],.029,indigo)
    gem(b,s*3.316,.254,d*2,.164,.051,dye)
   }
  }
 }else if(!rank){
  for(const s of sides){
   b.rod([.73*s,.24,.64],[-.73*s,.24,-.64],.055,iron)
   b.rod([-.46*s,.248,-.83],[-.94*s,.248,-.38],.11,iron,.11,4)
  }
 }
 if(!rank)for(const s of sides){
  const x=s*2.858,z=s*1.406
  for(let i=0;i<3;i++)for(let j=0;j<3;j++)
   m.block(x+(i-1)*.32,.323+j*.187,z,.307,.179,1.277,power?0xd7b48c:s>0?brick:timber,.9+.13*cos(i+j))
  for(const d of sides)b.block(x,.512,z+d*.337,.998,.594,.051,0x583119)
 }
}

export function lantern(k:Shop,x:number,y:number,z:number){
 const {brass:b,lit:l}=k
 b.rod([x,y,z],[x,y+.124,z],.023,gold)
 for(const s of sides)b.block(x,y-.196+.183*s,z,.271,.059,.271,bronze)
 l.block(x,y-.196,z,.201,.317,.201,0xffcc63)
 for(const s of sides)for(const d of sides)b.block(x+.105*s,y-.193,z+.105*d,.021,.338,.021,wood)
 b.rod([x,y-.388,z],[x,y-.588,z],.038,red,.058)
}

// Each rib follows a concave pitch and the corners sweep up towards the
// flying eaves. Separate stepped courses give the glazed tiles relief.
export function roof(k:Shop,power:boolean,x:number,y:number,z:number,w:number,d:number,rise:number,ornate:boolean,jade=false){
 const {masonry:m,brass:b}=k
 const tile=jade?0x0b6953:power?0x564090:0xb54a23,cap=jade?0x21b790:power?0x8176c4:0xdf7632
 const n=Math.ceil(2*w/.17)
 const arch=(u:number,t:number,s:number):Point=>[
  x+w*u*(1-t*.28),y+rise*t**1.65+(ornate?.32:.11)*u**6*(1-.39*t),z+s*d*(1-t)
 ]
 for(const s of sides){
  for(let i=0;i<n;i++){
   const u=i*2/n-1,v=(i+1)*2/n-1
   for(let j=0;j<5;j++){
    const a=j/5,e=(j+1)/5
    const A=arch(u,a,s),B=arch(v,a,s),C=arch(v,e,s),D=arch(u,e,s)
    m.quad(A,B,C,D,tile,.81+.2*cos(i*7)+.069*sin(j*37))
    m.rod(A,D,.026,cap,.024,4)
   }
   const start=arch(u,0,s),end=arch(v,0,s)
   b.rod(start,end,.061,ornate?gold:wood)
   m.rod([start[0],start[1]-.086,start[2]],[end[0],end[1]-.086,end[2]],.079,wood,.079,4)
  }
  for(const a of sides){
   const start=arch(a,0,s)
   const tip:Point=[start[0]+a*.12,start[1]+.299,start[2]+s*.095]
   const rib=[tip,start,...Array.from({length:6},(_,i)=>arch(a,(i+1)/6,s))]
   line(b,rib,.062,ornate?gold:bronze)
   for(let j=1;j<rib.length-1;j++)m.quad(rib[j],rib[j+1],[rib[j+1][0],y-.074,rib[j+1][2]],[rib[j][0],y-.074,rib[j][2]],wood)
   if(ornate){
    b.rod(start,tip,.106,sun,.004)
    gem(b,start[0]-.07*a,start[1]+.079,start[2],.064,.122,sun)
   }
  }
 }
 const ridges=[-1,-.8,-.5,.5,.8,1].map(u=>arch(u,1,1))
 line(b,ridges,.081,ornate?gold:bronze)
 for(const a of sides){
  const e=arch(a,1,1)
  if(ornate)line(b,[e,[e[0]+a*.151,e[1]+.043,e[2]],[e[0]+a*.227,e[1]+.246,e[2]]],.082,sun,.002)
  m.block(x,y-.118,z+.754*d*a,1.7*w,.181,.178,wood)
 }
 m.block(x,y-.072,z,1.82*w,.089,d*1.83,0x442126)
}
