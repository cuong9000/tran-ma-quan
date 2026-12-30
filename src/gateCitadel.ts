import * as T from 'three'

type P=[number,number,number]
const {sin,cos,abs,PI}=Math
const gold=0xe79f41,gleam=0xffda84,wood=0x571b15,red=0xb83a1c,black=0x281823
const slate=0x163f56,stone=0x76818c,cream=0xb7ad90

// Stream hard-edged surfaces straight into a per-material batch. In particular
// all the tiled roofs share one draw and all paper windows share another.
export class Surface{
 private pos:number[]=[]
 private rgb:number[]=[]
 private uv:number[]=[]
 private indices:number[]=[]
 private paint=new T.Color()
 quad(a:P,b:P,c:P,d:P,color:number,shade=1,u=0,v=0,s=1,t=1){
  const k=this.pos.length/3
  this.pos.push(...a,...b,...c,...d)
  this.indices.push(k,k+1,k+2,k,k+2,k+3)
  this.uv.push(u,v,s,v,s,t,u,t)
  const p=this.paint.setHex(color).multiplyScalar(shade)
  for(let j=0;j<4;j++)this.rgb.push(p.r,p.g,p.b)
 }
 block(x:number,y:number,z:number,w:number,h:number,d:number,color:number,light=1){
  const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2,f=z+d/2,k=z-d/2
  const A:P=[l,b,k],B:P=[r,b,k],C:P=[r,b,f],D:P=[l,b,f]
  const E:P=[l,t,k],F:P=[r,t,k],G:P=[r,t,f],H:P=[l,t,f]
  this.quad(D,C,G,H,color,light);this.quad(C,B,F,G,color,light*.94)
  this.quad(B,A,E,F,color,light);this.quad(A,D,H,E,color,light*.94)
  this.quad(H,G,F,E,color,light);this.quad(A,B,C,D,color,light*.62)
 }
 rod(a:P,b:P,r:number,color:number,end=r,n=5){
  const axis=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a)).normalize()
  const u=new T.Vector3(abs(axis.y)>.95?1:0,abs(axis.y)>.95?0:1,0).cross(axis).normalize()
  const v=new T.Vector3().crossVectors(axis,u)
  const at=(p:P,i:number,w:number):P=>{
   const ang=2*PI*i/n,c=cos(ang)*w,s=sin(ang)*w
   return [p[0]+u.x*c+v.x*s,p[1]+u.y*c+v.y*s,p[2]+u.z*c+v.z*s]
  }
  for(let i=0;i<n;i++)this.quad(at(a,i,r),at(a,i+1,r),at(b,i+1,end),at(b,i,end),color)
 }
 mesh<M extends T.Material>(name:string,material:M){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
  g.setIndex(this.indices)
  g.computeVertexNormals()
  const mesh=new T.Mesh(g,material)
  mesh.name=name
  return mesh
 }
}

// Repeating surface detail remains legible when the framing changes, without
// adding a cylinder for each tile or a mesh for each window muntin.
function pattern(lattice:boolean){
 const n=128,buf=new Uint8Array(n*n*4)
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=i/n,y=j/n
  const bar=i<5||j<5||i%32<3||j%32<3||((j<26||j>99)&&i%16<3)
  const roll=.5+.5*cos(8*PI*x)
  const value=lattice?(bar?.055:.8+.2*sin(y*PI)):
   (.64+.26*roll+.1*sin(8*PI*x))*(j%32<3?.6:1)*(.97+.03*sin(i*83+j*391))
  const k=(j*n+i)*4
  buf[k]=buf[k+1]=buf[k+2]=Math.round(value*255)
  buf[k+3]=255
 }
 const tex=new T.DataTexture(buf,n,n)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.magFilter=T.LinearFilter
 tex.minFilter=T.LinearMipmapLinearFilter
 tex.generateMipmaps=true
 tex.colorSpace=T.SRGBColorSpace
 tex.needsUpdate=true
 return tex
}

export function gateCitadel(keepOnly=false,storeys=2){
 const root=new T.Group()
 root.name='Sea Dragon Pass'
 const wall=new Surface(),frame=new Surface(),metal=new Surface(),glaze=new Surface(),windows=new Surface(),lamps=new Surface()
 const both=[-1,1]
 // Local facade coordinates: +u to the right, +v towards the viewer.
 function face(x:number,z:number,index:number){
  const a=[1,0,-1,0][index],b=[0,-1,0,1][index]
  return (u:number,h:number,v:number):P=>[x+a*u-b*v,h,z+b*u+a*v]
 }

 function roof(x:number,h:number,z:number,w:number,d:number,rise:number,ridge:number){
  const top=h+rise
  const curl=Math.min(.77,d*.24)
  for(let side=0;side<4;side++){
   const pt=face(x,z,side),short=side%2!==0
   const r=short?d:w,l=short?w:d
   const count=Math.ceil(3*r)*2
   // The mid-span bows down and each corner kicks sharply up. Narrow upper
   // ridges taper to almost a point on the short edges of the hip.
   const surf=(u:number,v:number,dy=0):P=>pt(
    u*(r*(1-v)+(short?.055:ridge)*v),
    h+rise*(v*.22+v*v*.78)+curl*u**6*(1-v)**2+dy,
    l*(1-v)+(short?ridge:.055)*v)
   for(let i=0;i<count;i++){
    const a=2*i/count-1,b=2*(i+1)/count-1
    for(let j=0;j<5;j++){
     const v=j/5,t=(j+1)/5
     glaze.quad(surf(a,v),surf(b,v),surf(b,t),surf(a,t),0x396f86,.94+.06*sin(i*14+side),i*.5,v,(i+1)*.5,t)
     if(keepOnly&&i>0){
      // Rounded tile caps and the alternating courses catch raking light
      // when seen from above the keep instead of from the bay.
      const rib=(u:number,s:number,h:number)=>surf(u,s,h*(1-.71*s))
      const w=.046/r
      glaze.quad(rib(a-w,v,.012),rib(a,v,.059),rib(a,t,.059),rib(a-w,t,.012),0x5996a1)
      glaze.quad(rib(a,v,.059),rib(a+w,v,.012),rib(a+w,t,.012),rib(a,t,.059),0x437483)
     }
    }
    metal.quad(surf(a,0,-.06),surf(b,0,-.06),surf(b,0),surf(a,0),i%2?gold:gleam)
    frame.quad(surf(a,0,-.17),surf(b,0,-.17),surf(b,0,-.06),surf(a,0,-.06),wood)
    const inner=(u:number)=>pt(u*r*.47,h-.22,l*.47)
    frame.quad(surf(a,0,-.17),inner(a),inner(b),surf(b,0,-.17),i%2?black:wood)
   }
   for(let j=0;j<5;j++)metal.rod(surf(1,j/5,.045),surf(1,(j+1)/5,.045),.085,gold,.069)
   const a=surf(1,0),b=pt(r+.14,h+curl+.23,l+.14)
   metal.rod(a,b,.105,gold,.073)
   metal.rod(b,pt(r+.2,h+curl+.55,l+.2),.08,gleam,.006)
   metal.rod(b,pt(r+.37,h+curl+.35,l+.37),.068,gold,.007)
   if(keepOnly){
    for(let i=1;i<5;i++){
     const k=i/14,foot=surf(1,k,.089),face=surf(1,k+.026,.269)
     metal.rod(foot,face,.084,gold,.047)
     metal.rod(face,surf(1,k-.014,.322),.049,gleam,.008)
    }
   }
   for(const s of both){
    const hook=surf(.85*s,0,-.14),bulb:P=[hook[0],hook[1]-.31,hook[2]]
    metal.rod(hook,bulb,.025,gold)
    lamps.rod(bulb,[bulb[0],bulb[1]-.22,bulb[2]],.119,0xff8018,.096,7)
   }
  }
  frame.block(x,top,z,ridge*2+.12,.14,.23,slate)
  metal.block(x,top+.095,z,ridge*2+.23,.065,.275,gold)
  for(const sign of both){
   const a:P=[x+sign*ridge,top+.07,z],b:P=[a[0]+sign*.27,top+.35,z]
   metal.rod(a,b,.13,gold,.09)
   metal.rod(b,[b[0]-.1*sign,top+.63,z],.094,gleam,.005)
   metal.rod(b,[b[0]+.17*sign,top+.51,z],.074,gold,.014)
  }
 }

 function storey(x:number,y:number,z:number,w:number,d:number,h:number,over:number){
  frame.block(x,y,z,w*2+.54,.25,d*2+.54,wood)
  metal.block(x,y+.13,z,w*2+.56,.045,d*2+.56,gold)
  frame.block(x,y+h*.19,z,w*2-.08,h*1.62,d*2-.08,black)
  frame.block(x,y-.24,z,w*2+.17,.18,d*2+.17,red)
  metal.block(x,y-.315,z,w*2+.19,.038,d*2+.19,gold)
  frame.block(x,y+h-.25,z,w*2+.37,.19,d*2+.37,red)
  metal.block(x,y+h-.37,z,w*2+.24,.044,d*2+.24,gold)
  for(let side=0;side<4;side++){
   const pt=face(x,z,side),r=side%2?d:w,l=side%2?w:d,n=2*Math.round(r*.81)+1
   const beam=(u:number,b:number,v:number,a:number,e:number,f:number,c:number)=>
    frame.block(...pt(u,b,v),side%2?f:a,e,side%2?a:f,c)
   for(let i=0;i<=n;i++){
    const u=(2*i/n-1)*r,s=u+.11,t=u+2*r/n-.11
    if(i<n){
     const y1=y+.38,y2=y+h-.42
     windows.quad(pt(s,y1,l),pt(t,y1,l),pt(t,y2,l),pt(s,y2,l),i%3?0xffb551:0xffdc85,.9+.3*cos(i*8+z+y*2))
     beam(u,y+h*.5,l,.17,h,.17,red)
     beam(u,y+.37,l+.19,.084,.49,.084,red)
    }
    beam(u,y+h-.14,l+.14,.28,.21,over*.54,wood)
    beam(u,y+h-.27,l+.19,.19,.16,over*.4,red)
    beam(u,y-.41,l,.165,.42,.14,wood)
    if(side===0||side===3)metal.rod(pt(u,y+.58,l+.19),pt(u,y+.69,l+.19),.075,gold,.025)
   }
   beam(0,y+.56,l+.19,r*2+.49,.09,.107,red)
   beam(0,y+.32,l+.19,r*2+.48,.065,.078,wood)
  }
 }
 // A central keep, a stepped watchtower on each flank and two corner halls.
 function tower(x:number,y:number,z:number,r:number,levels:number,height:number,ratio=1){
  for(let j=0;j<levels;j++){
   const span=r*(1-.43*j/levels),last=j===levels-1
   const over=Math.min(keepOnly?.93:1.46,span*.57+.42)
   const eaves=height*(keepOnly?.716:.64)
   storey(x,y,z,span,span*ratio,eaves,over)
   roof(x,y+eaves,z,span+over,span*ratio+over,height*(last?.72:.46),span*.48)
   y+=height
  }
  const bottom=y+height*.34
  let k=bottom
  for(const [r1,r2,h] of [[.3,.14,.24],[.13,.24,.22],[.24,.09,.2],[.12,.006,.77]]){
   metal.rod([x,k,z],[x,k+h,z],r1,gold,r2,8)
   k+=h
  }
 }
 function timberWork(){
  root.add(
   frame.mesh('Lacquered balconies',new T.MeshStandardMaterial({vertexColors:true,roughness:.63,side:T.DoubleSide})),
   metal.mesh('Gilded finials',new T.MeshStandardMaterial({vertexColors:true,metalness:.48,roughness:.33})),
   glaze.mesh('Glazed tile',new T.MeshStandardMaterial({map:pattern(false),vertexColors:true,roughness:.43,metalness:.18})),
   windows.mesh('Latticed windows',new T.MeshBasicMaterial({map:pattern(true),vertexColors:true,toneMapped:false})),
   lamps.mesh('Eave lamps',new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})))
 }
 // The fortification view uses the same timber and tile details at human
 // scale, atop its own accessible gatehouse and defensive wall.
 if(keepOnly){
  tower(0,1.2,0,3.61,storeys,2.76,.76)
  timberWork()
  return {root,update(_time:number){}}
 }
 // Stone courses alternate their joints, narrowing toward the parapet. The
 // corner buttresses meet the sloped masonry below the end pavilions.
 wall.block(0,1.33,0,24.25,3,14.45,0x303748)
 wall.block(0,2.88,0,24.65,.29,14.78,cream)
 wall.block(0,2.55,0,24.51,.19,14.63,0x434552)
 for(let side=0;side<4;side++){
  const pt=face(0,0,side),r=side%2?7.23:12.13,l=side%2?12.13:7.23
  for(let j=0;j<7;j++){
   const run=1.04,y=j*.394,runoff=.23*(7-j)/7
   for(let i=0;i<2*r/run+1;i++){
    const a=Math.max(-r,-r+run*(i-j%2*.5)),b=Math.min(r,-r+run*(i+1-j%2*.5))
    if(a>=b-.02)continue
    const light=(.72+.12*sin(i*45-j*17+side)+.06*cos(i*5))*(j<2||j===6?.73:1)
    wall.quad(pt(a,y,l+runoff),pt(b-.018,y,l+runoff),pt(b-.018,y+.374,l+runoff-.032),pt(a,y+.374,l+runoff-.032),stone,light)
   }
  }
  const stonework=(u:number,h:number,v:number,w:number,y:number,d:number,c:number)=>
   wall.block(...pt(u,h,v),side%2?d:w,y,side%2?w:d,c)
  const n=Math.round(2*r/.86)
  for(let i=0;i<n;i++){
   const u=(i+.5)*2*r/n-r
   stonework(u,3.26,l-.13,.54,.49,.35,stone)
   stonework(u,3.53,l-.13,.61,.095,.44,cream)
  }
  for(const x of [-r+.25,-r*.72,-r*.34,r*.34,r*.72,r-.25]){
   stonework(x,1.32,l-.01,.69,2.85,.59,0x676e79)
   stonework(x,.39,l+.05,.83,.78,.62,stone)
   stonework(x,2.46,l+.06,.8,.25,.68,cream)
  }
 }
 // Projecting gate and voussoirs around a pair of studded teak doors.
 wall.block(0,1.83,5.59,6.67,3.68,3.78,0x5d6470)
 wall.block(0,3.76,5.59,6.9,.26,4,cream)
 wall.block(0,3.41,5.59,6.81,.14,3.91,black)
 wall.block(0,.25,7.22,3.33,.33,1.04,cream)
 const arch=(u:number,r:number,z:number):P=>[cos(u*PI)*r,1.77+sin(u*PI)*r,z]
 for(let j=0;j<15;j++){
  const a=j/15,b=(j+1)/15
  wall.quad(arch(a,1.32,7.55),arch(b,1.32,7.55),arch(b,1.08,7.55),arch(a,1.08,7.55),j===7?gleam:cream,j%2?.77:1)
  frame.quad(arch(a,1.08,7.53),arch(b,1.08,7.53),arch(b,0,7.53),arch(a,0,7.53),wood)
  metal.rod(arch(a,1.07,7.55),arch(b,1.07,7.55),.045,gold,.045,4)
 }
 for(const dir of both){
  wall.block(dir*1.21,1.05,7.445,.25,1.45,.23,cream)
  frame.block(dir*.54,1.09,7.502,1.053,1.38,.04,wood)
  for(let i=0;i<3;i++){
   frame.block(dir*(1.51+.6*i),1.79,7.49,.12,3.28,.19,stone)
   for(let j=0;j<4;j++){
    metal.block(dir*(.19+i*.34),.76+j*.45,7.548,.071,.071,.05,gold)
   }
  }
  for(const x of [1.47,3.14]){
   wall.block(dir*x,1.84,7.4,.23,3.6,.51,0x82776d)
   wall.block(dir*x,.54,7.48,.37,1.07,.47,cream)
   wall.block(dir*x,3.18,7.44,.34,.22,.65,cream)
  }
  const x=dir*2.14
  frame.block(x,2.64,7.68,.1,.1,.59,wood)
  metal.rod([x,2.64,7.92],[x,2.34,7.92],.034,gold)
  lamps.rod([x,2.45,7.92],[x,2.09,7.92],.196,0xff992c,.196,9)
  for(const h of [2.45,2.09])metal.rod([x,h,7.92],[x,h+.071,7.92],.17,gold,.15,9)
  frame.rod([x,2.09,7.92],[x,1.72,7.92],.048,red,.07)
  frame.block(dir*.553,1.76,7.53,1.045,.062,.075,black)
 }
 frame.block(0,1.53,7.534,.073,2.26,.064,black)
 metal.block(0,3.32,7.574,1.65,.43,.1,gold)
 frame.block(0,3.32,7.641,1.56,.35,.073,slate)
 for(let i=-1;i<=1;i++){
  const x=i*.39
  metal.quad([x,3.2,7.69],[x+.13,3.32,7.69],[x,3.44,7.69],[x-.13,3.32,7.69],gleam)
 }
 wall.block(1,3.94,-2,9.5,1.94,7.28,stone)
 wall.block(1,4.94,-2,9.92,.29,7.66,cream)
 tower(1,5.1,-2,3.69,4,2.63,.81)
 tower(-8.06,3.14,-3.45,2.03,3,2.31)
 tower(8.88,3.14,-2.84,1.91,2,2.2)
 tower(-9.29,3.08,4.42,1.74,1,2.15)
 tower(9.29,3.08,4.42,1.78,2,2.13)
 tower(0,3.93,5.19,2.58,2,2.03,.62)
 for(const sign of both){
  storey(sign*4.91,3.12,4.56,1.79,1.07,1.31,.52)
  roof(sign*4.91,4.43,4.56,2.2,1.53,.82,1.26)
  // The cloisters between the rear towers and gate shelter the wall walk.
  storey(sign*10.64,3.06,.13,1.04,2.91,1.27,.52)
  roof(sign*10.64,4.33,.13,1.43,3.29,.84,.51)
 }
 const streamers=new Surface()
 for(const [x,y,z,size] of [[-11.47,8.2,2.1,1],[11.26,9.39,1.74,1],[-3,7.18,7.05,.68],[3,7.18,7.05,.68],[-4.07,10.7,-1,.87],[5.97,11.3,-1,.87]]){
  frame.rod([x,3.18,z],[x,y,z],.046,wood,.032)
  metal.rod([x,y-.03,z],[x,y+.32,z],.086,gleam,.012)
  const tip=(t:number,a:number):P=>[x+size*1.87*t,y-.11-size*(a+.18*t),z]
  for(let i=0;i<12;i++){
   const a=i/12,b=(i+1)/12
   const h=(q:number)=>.87*(1-q*.39)-.18*q**6
   streamers.quad(tip(a,h(a)),tip(b,h(b)),tip(b,.079),tip(a,.079),0xe41d0e,.87+.13*sin(9*a))
   streamers.quad(tip(a,.079),tip(b,.079),tip(b,0),tip(a,0),0xffba4b)
  }
 }
 const flags=streamers.mesh('Windward standards',new T.MeshStandardMaterial({vertexColors:true,roughness:.68,side:T.DoubleSide}))
 const pos=flags.geometry.getAttribute('position') as T.BufferAttribute
 const base=pos.array.slice()
 pos.setUsage(T.DynamicDrawUsage)
 flags.frustumCulled=false
 root.add(flags,wall.mesh('Weathered stone',new T.MeshStandardMaterial({vertexColors:true,roughness:.94})))
 timberWork()
 return {root,update(time:number){
  for(let i=0;i<pos.count;i++){
   const t=(Math.floor(i/8)%12+Number(i%4===1||i%4===2))/12
   const a=t*9+base[3*i+2]-time*3.1
   pos.setY(i,base[3*i+1]+t*.14*cos(a*.68))
   pos.setZ(i,base[3*i+2]+t*.24*sin(a))
  }
  pos.needsUpdate=true
  flags.geometry.computeVertexNormals()
 }}
}
