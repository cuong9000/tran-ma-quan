import * as T from 'three'
import type {Enemy} from './game'
import {shipYaw} from './campaigns'

// Signed direction of travel in the hull frame. A transport reverses out
// stern first, while the two escorts anchor further out than legacy ships.
export function hullDrive(e:Enemy){
 if(e.frozen||!e.age||e.reserve)return 0
 if(e.landing)return e.landing.phase==='withdraw'?-1:e.landing.phase==='approach'?1:0
 const stop=e.heading!==undefined?49:e.id==='light_warship'?23:16
 return e.z< -stop?1:0
}

// The centre, width and tint are supplied per particle. Use the simulation's
// age so freezing, pausing and replaying keep each trail glued to its emitter.
export function spindrift(scene:T.Scene){
 const max=1120
 const geo=new T.InstancedBufferGeometry()
 geo.setIndex([0,1,2,0,2,3])
 geo.setAttribute('position',new T.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3))
 const center=new T.InstancedBufferAttribute(new Float32Array(max*3),3).setUsage(T.DynamicDrawUsage)
 const shape=new T.InstancedBufferAttribute(new Float32Array(max*4),4).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('origin',center)
 const buffers=[center,shape]
 geo.setAttribute('shape',shape)
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:`
   attribute vec3 origin;
   attribute vec4 shape;
   varying vec2 tex;
   varying vec4 style;
   void main(){
    style=shape;tex=position.xy*2.;
    vec4 center=modelViewMatrix*vec4(origin,1.);
    center.xy+=position.xy*shape.xy;
    gl_Position=projectionMatrix*center;
   }`,
  fragmentShader:`
   varying vec2 tex;
   varying vec4 style;
   float hash(vec2 p){
    vec3 a=fract(p.xyx*vec3(.107,.133,.117));
    a+=dot(a,a.yzx+31.32);
    return fract((a.x+a.y)*a.z);
   }
   float cloud(vec2 p){
    vec2 q=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(q),hash(q+vec2(1,0)),f.x),
     mix(hash(q+vec2(0,1)),hash(q+1.),f.x),f.y);
   }
   void main(){
    float n=cloud(tex*3.)*.63+cloud(tex*12.)*.37;
    float mask=1.-smoothstep(.02,1.,dot(tex,tex));
    float foam=smoothstep(.22,.72,n)*mask;
    vec3 tint=style.w<0.?mix(vec3(1.,.09,.005),vec3(1.,.86,.18),n):mix(vec3(1.,.78,.57),vec3(.85,.96,1.),style.w);
    gl_FragColor=vec4(tint,.98*style.z*foam);
   }`
 })
 const mesh=new T.Mesh(geo,mat)
 mesh.name='spindrift'
 mesh.visible=false
 mesh.frustumCulled=false;mesh.renderOrder=2
 scene.add(mesh)
 function puff(x:number,y:number,z:number,w:number,h:number,opacity:number,white=1){
  const i=geo.instanceCount
  if(i>=max)return
  center.setXYZ(i,x,y,z)
  shape.setXYZW(i,w,h,opacity,white)
  geo.instanceCount++
 }
 return (enemies:Enemy[],reduced:boolean,low=false)=>{
  geo.instanceCount=0
  mesh.visible=false
  if(reduced)return
  for(const e of enemies){
   if(e.hidden||e.frozen||!e.age)continue
   if(e.id==='sky_blade'){
    for(let j=0;j<15;j++){
     const u=j/15
     puff(e.x+e.track*.3*u,e.y+1.3+u*2.8,e.z-u*3.6,.56,.91,.76*(1-u),1)
    }
   }else if(e.id==='naval_shell')continue // Its wake follows the artillery arc.
   else if(e.launch){
    for(let j=0;j<36;j++){
     const u=j/36,z=e.z-u*6
     const w=2.8*(1-u)+.52
     puff(e.x-u*1.6+.42*Math.sin(j*5+e.age*18),e.y+u*(e.age*4-5),z,w,w,.94*(1-u),-1)
    }
   }else if(e.id==='vanguard'||e.id==='bull_demon'||e.id==='catapult'){
    if(e.z>=-(e.stop??12))continue
    const size=e.id==='vanguard'?1:2.4
    const u=(e.age*.91+e.uid*.618)%1,w=size*(1.5+u*3)
    puff(e.x+Math.sin(e.uid)*u,e.y+u*size,e.z-1-u,w,w*.59,.51*(1-u),0)
   }else if(e.beach&&e.z>=-37.6&&e.z< -(e.stop??12)&&!e.blocked){
    if(e.plunge&&e.plunge.landed===undefined)continue
    const wet=e.z< -32,mounted=e.id==='cavalry'
    const stride=e.age*(wet?2.42:1.75)*(mounted?1.39:1)+e.uid*.36
    const yaw=e.heading??0,s=Math.sin(yaw),c=Math.cos(yaw)
    const count=wet?(low?6:13):(low?2:3)
    for(let i=0;i<count;i++){
     const u=(stride+i*.38)%1
     const x=(i%2?-1:1)*((mounted?.35:.17)+u*(.51+.21*Math.cos(i*7)))
     const trail=u*(mounted?2.36:1.35)
     const w=(wet?.11+u*.46:.42+u*1.28)*(mounted?1.35:1)
     const y=wet?.06+(mounted?3.35:1.95)*u*(1-u)*(.65+.33*Math.sin(i*2)):e.y+.045+u*.34
     puff(e.x+x*c-trail*s,y,e.z-trail*c-x*s,w,w*(wet?1.44:.69),(wet?.94:.39)*(1-u),wet?1:0)
    }
   }else if(e.id==='cavalry'&&e.z < -12&&!e.beach){
    const phase=e.age*1.54+Math.max(0,e.age-8.25)*.66
    for(let i=0;i<24;i++){
     const u=(phase*.47+i*.171)%1
     const x=(i%2===0?-1:1)*(.26+u*(.6+.46*Math.cos(i*31)))
     const z=u*3.9
     const w=.42+u*2.45
     puff(e.x+x-.4*z,e.y+.12+u*(.73+.45*Math.sin(52*i)),e.z-z+.6,w,w*.8,.69*(1-u),0)
    }
   }else if(e.id==='light_warship'||e.id==='transport_ship'){
    const yaw=shipYaw(e),sin=Math.sin(yaw),cos=Math.cos(yaw)
    const drive=hullDrive(e)
    if(e.reserve||!drive&&!e.landing)continue
    const scale=drive?1:.38
    const count=drive?e.heading===undefined?140:74:16
    for(let i=0;i<(low?count/2:count);i++){
     const u=(e.age*(.91+.15*Math.cos(i*29))+i*.618)%1
     const side=i%2?1:-1
     const spread=Math.sin(i*45.1)
     const z=(drive||1)*(5.7-6*u+spread*.85)
     const x=side*(.33+3.6*u+.6*Math.sin(i*48)*u)
     const y=scale*(4*u*(1-u)*(.64+.52*Math.sin(i*11)))
     const width=(i<95?1.03:.16)*(.6+.35*spread)
     puff(e.x+sin*z+cos*x,y,e.z+cos*z-sin*x,width,width*1.42,Math.sin(Math.PI*u)*(drive?1:.28))
    }
   }
  }
  if(geo.instanceCount){
   mesh.visible=true
   for(const attr of buffers){
    attr.clearUpdateRanges()
    attr.addUpdateRange(0,geo.instanceCount*attr.itemSize)
    attr.needsUpdate=true
   }
  }
 }
}
