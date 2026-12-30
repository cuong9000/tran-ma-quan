import * as T from 'three'
import type {Campaign} from './campaigns'
import {Surface} from './gateCitadel'
import {GateBatch,dice} from './gateLand'

type Point=[number,number,number]
const {sin,cos,PI}=Math,turn=2*PI
const palette={
 coast:   {stone:0x5c686e,roof:0x126076,silk:0xc62b17,trim:0xffbf52,fire:0xffd685,leaf:0x4b8448},
 mountain:{stone:0x85624c,roof:0x552a26,silk:0xf48820,trim:0xf7ae52,fire:0xffeda1,leaf:0xe97e23},
 grove:   {stone:0x35534c,roof:0x20634b,silk:0x168c6b,trim:0xeac475,fire:0x41ffd5,leaf:0x459758},
 heaven:  {stone:0xaeabc7,roof:0x5998ac,silk:0x9b5abb,trim:0xffcb66,fire:0xf6fcff,leaf:0xffb5d5},
 abyss:   {stone:0x291c34,roof:0x271831,silk:0x940a20,trim:0xdf5932,fire:0xff611b,leaf:0xe25316}
}

// A single cutout per grove, shared across the whole crown. Cluster
// individual leaves around the tips, preserving gaps for the sky.
function sprays(){
 const r=dice(192),n=96,data=new Uint8Array(n*n*4)
 for(let i=0;i<26;i++){
  const a=i*2.4,f=Math.sqrt(r())*34,x=47+f*cos(a),y=49+f*sin(a)
  for(let j=0;j<54;j++){
   const u=x+29*(r()-.5),v=y+29*(r()-.5),tone=.33+.78*r()
   for(let k=-3;k<=3;k++)for(let m=-2;m<=2;m++){
    const px=Math.round(u+k*.64+m),py=Math.round(v+k)
    if(k*k+m*m*2>6||px<0||px>=n||py<0||py>=n)continue
    const at=4*(py*n+px),light=196*tone*(.48+py*.0071+m*.068)
    data.fill(Math.min(255,light),at,at+3)
    data[at+3]=255
   }
  }
 }
 const map=new T.DataTexture(data,n,n)
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
 map.generateMipmaps=true;map.needsUpdate=true
 return map
}

function landscape(zone:Campaign){
 const {stone,fire,roof,silk,trim,leaf}=palette[zone]
 const heavenly=zone==='heaven',dark=zone==='abyss',wood=heavenly?0x824456:dark?0x24172b:0x512728
 const stonework=new Surface(),lit=new Surface(),cloth=new Surface(),crown=new GateBatch()
 const q=new T.Quaternion(),plane=new T.PlaneGeometry(),rand=dice(173)
 const sides=[-1,1],time={value:0},group=new T.Group()
 group.name='Pass landmarks '+zone

 // Each pennant hangs free below a rigid crossbar. Store its local drop in UV.y.
 function banner(x:number,y:number,z:number,s:number){
  const cap=y+3.28
  stonework.rod([x,y-.3,z],[x,cap+.19,z],.091,wood,.053,6)
  for(const h of [cap-2.17,cap,cap+.18])stonework.rod([x,h,z],[x,h+.127,z],.12,trim,.097)
  stonework.rod([x,cap+.3,z],[x,cap+.75,z],.148,trim,.001)
  stonework.rod([x-.27*s,cap,z],[x+1.31*s,cap,z],.055,trim)
  const p=(u:number,v:number):Point=>[x+s*(.116+u*1.01+.083*v*v),cap-v*(2.36-.68*Math.abs(.5-u)),z+.04*cos(u*8)]
  for(let i=0;i<12;i++)for(let j=0;j<22;j++){
   const u=i/12,v=j/22
   const d=Math.abs(i-5.5)+.55*Math.abs(j-10)
   const color=i===0||i===11||j===0||j===21||d<2||Math.abs(d-4)<.47?trim:silk
   cloth.quad(p(u,v),p(u+1/12,v),p(u+1/12,v+1/22),p(u,v+1/22),color,.83+.19*cos(u*7),u,v,u+1/12,v+1/22)
  }
 }

 // Radial sections allow a real upturned eave, even in the side camera.
 function temple(x:number,y:number,z:number,r:number,tiers:number){
  for(let i=0;i<tiers;i++){
   const d=r*(1-i*.147),h=y+d
   const p=(a:number,radius:number,v:number):Point=>[x+sin(a)*d*radius,h+v*d,z+cos(a)*d*radius]
   for(let j=0;j<8;j++){
    const a=turn*j/8,b=a+turn/8
    lit.quad(p(a,.597,-.86),p(b,.597,-.86),p(b,.597,-.19),p(a,.597,-.19),heavenly?0xffe4b5:fire,.71+.17*cos(a))
    stonework.rod(p(a,.61,-1),p(a,.61,.03),d*.061,wood)
    stonework.rod(p(a+.393,.57,-.92),p(a+.393,.57,-.17),d*.017,wood)
    stonework.rod(p(a,1.047,.135),p(a,1.047,-.14),d*.012,trim)
    lit.rod(p(a,1.047,-.14),p(a,1.047,-.275),d*.048,fire,d*.037)
    for(const v of [-.89,-.55,-.18])stonework.rod(p(a,.6,v),p(b,.6,v),d*.043,wood)
    stonework.rod(p(a,1,.165),p(b,1,.165),d*.04,trim)
    stonework.rod(p(a,1,.165),p(a,1.133,.313),d*.07,trim,.001)
    for(let k=0;k<4;k++){
     const t=k/4
     const pt=(u:number):Point=>[x+sin(u)*d*(1-.71*t),h+d*(.165-.16*t+.56*t*t),z+cos(u)*d*(1-.71*t)]
     const qa=pt(a),qb=pt(b)
     const u=t+.25
     const A=p(a,1-.71*u,.165-.16*u+.56*u*u),B=p(b,1-.71*u,.165-.16*u+.56*u*u)
     stonework.quad(qa,qb,B,A,roof,.84+.17*rand())
     stonework.rod(qa,A,d*.022,trim)
    }
   }
   y=h+.36*d
  }
  stonework.rod([x,y,z],[x,y+.47*r,z],.56*r,roof,.12*r,8)
  stonework.rod([x,y+.21*r,z],[x,y+.92*r,z],r*.114,trim,.002)
 }

 function tree(x:number,y:number,z:number,s:number,h:number){
  const p=(a:number,u:number,d=0):Point=>[x+a*s*h,y+u*h,z+d*h]
  const bark=zone==='grove'?0x41272b:0x392427
  stonework.rod(p(0,-.16),p(.144,.39),.108*h,bark,.075*h,8)
  stonework.rod(p(.144,.39),p(-.06,.72),.079*h,bark,.042*h,8)
  for(let i=0;i<13;i++){
   const a=i*2.4,l=.552-.029*i,u=.5+.038*i
   const tx=l*sin(a),tz=l*cos(a)
   const start=p(.129-Math.min(1,i/6)*.188,u-.19)
   const end=p(tx,u,tz)
   stonework.rod(start,end,h*.047,bark,h*.014)
   for(let j=0;j<6;j++){
    const w=(.18+rand()*.224)*h
    q.setFromEuler(new T.Euler(-.22-.91*rand(),rand()*2.4-1.2,.75*rand()-.375,'YXZ'))
    const [a,b,c]=p(tx+.12*(rand()-.5),u+.22*(rand()-.5),tz+.17*(rand()-.5))
    crown.put(plane,leaf,a,b,c,w*1.23,w*.774,1,q,.69+rand()*.66)
   }
   if(i%3===0&&zone==='grove'){
    const [a,b,c]=end,drop:Point=[a,b-h*.29,c]
    stonework.rod(end,drop,.02,trim)
    lit.rod(drop,[a,drop[1]-.18,c],.142,fire,.085)
   }
  }
 }

 function island(x:number,z:number,y:number,r:number){
  const depth=heavenly?4.28:y+9.3
  const rock=new T.Color(stone)
  for(let i=0;i<14;i++){
   const a=i*2.4,w=r*(i===0?.88:.21+rand()*.267),u=i?.674*r:0
   const top:Point=[x+sin(a)*u,y-(i?rand()*.81:0),z+cos(a)*u]
   const bottom:Point=[x+sin(a)*u*.63,y-depth*(i?.62+.29*rand():1),z+cos(a)*u*.63]
   const tint=rock.setHex(stone).multiplyScalar(.42+.62*Math.abs(cos(i*149))).getHex()
   stonework.rod(bottom,top,heavenly?.01:w*1.55,tint,w,6)
   stonework.rod(top,[top[0],top[1]+w*.54,top[2]],w,tint,.01,6)
  }
  for(let j=0;j<19;j++){
   const a=j*2.4,b=sin(a),c=cos(a),d=(.692+.184*sin(j*129))*r
   const base:Point=[x+b*d,y-r*.63,z+c*d],top:Point=[x+b*(d+.11),y+.098+.264*sin(7*j),z+c*d]
   const tint=rock.setHex(stone).multiplyScalar(.52+.62*Math.abs(cos(j*111))).getHex()
   stonework.rod(base,top,.398,tint,.234)
   stonework.rod(top,[top[0]-.11,top[1]+.368,top[2]],.234,tint,.001)
  }
  stonework.rod([x,y-.258,z],[x,y+.513,z],r*.729,stone,r*.569,12)
  stonework.rod([x,y+.512,z],[x,y+.578,z],r*.585,trim,r*.586,12)
  stonework.rod([x,y+.578,z],[x,y+.58,z],r*.586,stone,.001,12)
 }

 function sword(x:number,y:number,z:number,r:number){
  const p=(u:number,v:number,w=0):Point=>[x+u*r,y+v*r,z+w*r]
  for(const s of sides){
   stonework.quad(p(0,.71,.138),p(s*.266,.843),p(s*.226,3.467),p(0,3.52,.138),s<0?0xc3e3eb:0x688da6)
   stonework.quad(p(0,3.52,.138),p(s*.226,3.467),p(0,4.16),p(0,4.16),s<0?0xe3e6dd:0x9fc3de)
   stonework.rod(p(0,.88),p(s*.65,.68),.127*r,trim,.082*r)
   stonework.rod(p(0,.936,.181),p(0,.936+s*.224,.181),.152*r,trim,.003,6)
   lit.rod(p(0,.936,.278),p(0,.936+s*.121,.278),.079*r,fire,.003,6)
   stonework.rod(p(s*.65,.68),p(s*.78,1.042),.1*r,trim,.002)
  }
  stonework.rod(p(0,-.1),p(0,.8),r*.122,wood)
  for(let j=0;j<4;j++)stonework.rod(p(0,.18*j),p(0,.18*j+.062),.139*r,trim)
  lit.rod(p(0,.956,.152),p(0,3.93,.12),.042*r,fire,.003)
 }

 function inferno(x:number,y:number,z:number,s:number){
  const p=(u:number,h:number,v=0):Point=>[x+s*u,y+h,z+v]
  for(const a of sides){
   for(let j=0;j<8;j++){
    const horn=(k:number):Point=>p(a*(.813+sin(.337*k)*1.436),k*.592)
    const d=.51-.059*j
    stonework.rod(horn(j),horn(j+1),d,stone,d-.057,6)
    if(j<7)stonework.rod(horn(j),horn(j+.21),d+.068,trim,d+.063,6)
   }
  }
  stonework.rod(p(0,0),p(0,1.08),.84,roof,.521,8)
  stonework.rod(p(0,1.06),p(0,1.71),.554,trim,1.024,8)
  for(let j=0;j<17;j++){
   const a=j*2.4,d=Math.sqrt(j/17)*.72
   lit.rod(p(d*sin(a),1.53,d*cos(a)),p(d*sin(a)+.23,3.65-d*1.91+rand()*.371,d*cos(a)),.297,j%3?fire:0xffca36,.003)
  }
 }

 function arc(x:number,y:number,z:number,r:number){
  for(let j=0;j<48;j++){
   const pt=(k:number,d:number):Point=>[x+d*cos(turn*k/48),y+d*sin(turn*k/48),z]
   stonework.rod(pt(j,r),pt(j+1,r),.089,trim)
   lit.rod(pt(j,r-.148),pt(j+1,r-.148),.024,fire)
   if(j%3===0)stonework.rod(pt(j,r),pt(j,j%6?r+.174:r+.34),.128,trim,.003)
  }
 }

 for(const s of sides){
  banner(s*12.89,.67,3.01,s)
  banner(s*9.36,.66,-11.35,s)
  const x=s*16.86,z=s<0?-6.3:-7.84,y=heavenly?.561:s<0?-.73:-1.33
  island(x,z,y,2.78)
  if(dark){
   inferno(x,y+.58,z,s)
   for(let j=0;j<19;j++){
    const u=13.65+rand()*2.76,v=rand()*15-4.73,d=rand()*1.86
    stonework.rod([u*s,-4.67,v],[(u+d*.425)*s,d+.38,v],d*.663,stone,.009,5)
    const pt=(k:number):Point=>{
     const f=k*.2,r=.742*d*(1-f)
     return [(u+f*d*.425-r*.553+.069*sin(12*j+k*4))*s,-4.67+f*(d+5.05),v+.776*r]
    }
    for(let k=0;k<5;k++)lit.rod(pt(k),pt(k+1),.051,fire,k===4?.003:.048,4)
   }
   continue
  }
  if(zone==='grove'){
   tree(x+.776*s,y+.58,z-.585,s,4.61)
   arc(x,y+2.77,z+2.29,2.063)
   for(const a of sides){
    const center:Point=[x,y+2.77,z+2.29],tip:Point=[x,y+2.77+a*.851,z+2.29]
    lit.rod(center,tip,.409,fire,.01,6)
    for(let j=0;j<12;j++){
     const pt=(i:number):Point=>[x+a*.873*sin(PI*i/12),y+2.77+1.282*cos(PI*i/12),z+2.29]
     stonework.rod(pt(j),pt(j+1),.072,trim)
    }
   }
  }else if(zone==='mountain'){
   sword(x,y+.578,z,1.39)
   tree(x+1.483*s,y+.516,z-.375,s,2.62)
  }else{
   if(heavenly)arc(x,y+2.65,z-.331,2.57)
   temple(x,y+.578,z,1.707,heavenly?1:2)
  }
  for(let i=0;i<3;i++){
   const ty=heavenly?-.833:-1.716,tx=(14.85+rand()*.73)*s,tz=1.91+3.414*i
   tree(tx,ty,tz,s,2.26+rand()*1.395+(zone==='grove'?.823:0))
  }
  // The auxiliary shrines are further out, read in the low-angle gate and detail views.
  if(zone!=='coast'){
   const a=12.6*s,b=-19.1
   island(a,b,-2.42,2.65)
   temple(a,-1.84,b,1.45,zone==='grove'?1:2)
  }
 }
 plane.dispose()

 const body=stonework.mesh('Ridge shrines',new T.MeshStandardMaterial({
  side:T.DoubleSide,vertexColors:true,roughness:.62,metalness:.18
 }))
 const windows=lit.mesh('Ridge radiance',new T.MeshBasicMaterial({
  side:T.DoubleSide,vertexColors:true,toneMapped:false
 }))
 if(dark)windows.material.onBeforeCompile=shader=>{
  shader.uniforms.passTime=time
  shader.vertexShader='uniform float passTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   if(position.z< -4.98){
    float rise=smoothstep(.85,2.35,position.y);
    transformed.y+=rise*.32*sin(position.x*23.+passTime*11.);
    transformed.x+=rise*.116*sin(position.z*9.+passTime*6.);
   }
  `)
 }
 const flags=cloth.mesh('Wind pennants',new T.MeshStandardMaterial({
  side:T.DoubleSide,vertexColors:true,roughness:.71
 }))
 flags.material.onBeforeCompile=shader=>{
  shader.uniforms.passTime=time
  shader.vertexShader='uniform float passTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float phase=3.*passTime+position.x+uv.y*5.;
   transformed.x+=uv.y*(.11+.152*sin(phase));
   transformed.z+=uv.y*(.24*cos(phase*1.13)+.093*sin(uv.x*9.+phase));
  `)
 }
 group.add(body,windows,flags)
 if(!dark){
  const leaves=crown.mesh(new T.MeshLambertMaterial({
   map:sprays(),vertexColors:true,alphaTest:.34,side:T.DoubleSide
  }))
  leaves.name='Regional foliage'
  group.add(leaves)
 }

 // Wind and convection particles remain outside the inner paths and the HUD.
 const dots=new Float32Array(132*3)
 for(let i=0;i<dots.length;i+=3){
  dots[i]=(i%2?1:-1)*(11.25+rand()*7.95)
  dots[i+1]=rand()
  dots[i+2]=rand()*21-11
 }
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.BufferAttribute(dots,3))
 const motes=new T.Points(geom,new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{passTime:time,tint:{value:new T.Color(zone==='mountain'?leaf:fire)},flow:{value:heavenly||zone==='mountain'?-1:1}},
  vertexShader:`
   uniform float passTime,flow;
   varying float strength;
   void main(){
    float seed=position.y,phase=passTime+seed*34.;
    float t=fract(seed+passTime*flow*(.108+.023*cos(position.z)));
    strength=sin(3.14159*t)*(.753+.247*sin(phase*2.15));
    vec3 pt=position+vec3(sin(phase)*.69,6.*t-1.53-seed,cos(phase*.8)*.39);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(pt,1.);
    gl_PointSize=clamp(178./gl_Position.w,1.,12.);
   }`,
  fragmentShader:`
   varying float strength;
   uniform vec3 tint;
   void main(){
    float falloff=1.-smoothstep(.0,.5,length(gl_PointCoord-.5));
    gl_FragColor=vec4(tint,strength*falloff*falloff);
    #include <colorspace_fragment>
   }`
 }))
 motes.name='Pass drift'
 group.add(motes)
 return {group,time,dispose(){
  group.traverse(obj=>{
   if(obj instanceof T.Mesh||obj instanceof T.Points){
    obj.geometry.dispose()
    obj.material.map?.dispose()
    obj.material.dispose()
   }
  })
  group.removeFromParent()
 }}
}

export function passScenery(){
 const root=new T.Group()
 root.name='Pass scenery'
 let current:ReturnType<typeof landscape>|undefined,active:Campaign|undefined
 return {root,update(t:number,quiet:boolean,zone:Campaign){
  if(!current||active!==zone){
   current?.dispose()
   active=zone
   current=landscape(zone)
   root.add(current.group)
  }
  current.time.value=quiet?0:t
 }}
}
