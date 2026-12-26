import * as T from 'three'
import type {Enemy} from './game'
import type {DepthUniforms} from './post'
import type {Campaign} from './campaigns'
import {sealMask,flyingBlades} from './spiritSeal'
import {qiWake} from './qiWake'

const pigment:Record<Campaign,number>={
 coast:0x58dfff,mountain:0xff572b,grove:0x62ffb5,heaven:0xffa22e,abyss:0xff4834
}
const smooth=T.MathUtils.smoothstep
const violet=0xbd67ff, gold=0xffbd41, frost=0x65dcff
const tau=Math.PI*2
const limit=64

// Slots in the actor-free pixelfx atlas. The cast loops, cuts are contact
// frames and dissipating runes use the release half of mana-burst.
export function spiritFrame(slot:'charge'|'cut'|'release',time:number){
 if(slot==='charge')return Math.floor(Math.max(0,time)*15)%24
 if(slot==='cut')return 24+Math.min(15,Math.floor(Math.max(0,time)*26))
 return 40+Math.min(23,Math.floor(Math.max(0,time)*24))
}

function ink(depth:DepthUniforms,atlas:T.Texture,mask:T.Texture){
 return new T.ShaderMaterial({
  uniforms:{...depth,atlas:{value:atlas},mask:{value:mask}},
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,side:T.DoubleSide,
  forceSinglePass:true,
  vertexShader:`
   attribute vec2 tile;
   varying vec2 st,pick;
   varying vec3 dye;
   varying float distanceZ;
   void main(){
    st=uv;pick=tile;
    dye=instanceColor;
    vec4 mv=modelViewMatrix*instanceMatrix*vec4(position,1.);
    distanceZ=-mv.z;
    gl_Position=projectionMatrix*mv;
   }`,
  fragmentShader:`
   uniform sampler2D atlas,mask,uDepth;
   uniform float uHasDepth,uNear,uFar;
   uniform vec2 uScreen;
   varying vec2 st,pick;
   varying vec3 dye;
   varying float distanceZ;
   void main(){
    vec3 result;
    if(pick.x<0.){
     float line=texture2D(mask,st).a;
     float r=length(st-.5)*2.;
     float haze=exp(-abs(r-.82)*20.)+.42*exp(-abs(r-.54)*35.);
     result=(line*(dye+vec3(.29,.19,.075))+.16*haze*dye);
    }else{
     vec2 uv=(vec2(mod(pick.x,8.),7.-floor(pick.x/8.))+.015+.97*st)/8.;
     vec4 c=texture2D(atlas,uv);
     float value=max(c.r,max(c.g,c.b));
     result=mix(dye,vec3(1.6,1.32,.98),.72*c.g*c.g)*value*c.a;
    }
    float contact=1.;
    if(uHasDepth>.5){
     float z=texture2D(uDepth,gl_FragCoord.xy/uScreen).x;
     float surface=uNear*uFar/max(.00001,uFar-z*(uFar-uNear));
     contact=smoothstep(0.,.17,surface-distanceZ);
    }
    gl_FragColor=vec4(min(vec3(4.),result*pick.y*contact),1.);
    #include <colorspace_fragment>
    // On the direct-to-screen path, additive blending happens after sRGB
    // conversion. Keep the dial secondary to the gold vulnerability cue.
    if(uHasDepth<.5)gl_FragColor.rgb*=pick.x < 0.0 ? 0.57 : 0.82;
   }`
 })
}

export function spiritFx(root:T.Group,depth:DepthUniforms,atlas:T.Texture){
 const wake=qiWake(root,depth)
 atlas.magFilter=T.NearestFilter
 atlas.minFilter=T.LinearFilter
 atlas.generateMipmaps=false
 const mask=sealMask()
 const quad=new T.PlaneGeometry()
 const frames=new T.InstancedBufferAttribute(new Float32Array(2*limit),2)
 frames.setUsage(T.DynamicDrawUsage)
 quad.setAttribute('tile',frames)
 const seals=new T.InstancedMesh(quad,ink(depth,atlas,mask),limit)
 const blades=new T.InstancedMesh(flyingBlades(),new T.MeshBasicMaterial({
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,
  forceSinglePass:true,vertexColors:true,toneMapped:false
 }),24)
 const batches=[seals,blades]
 for(const batch of batches){
  batch.name='spirit'
  batch.count=0
  batch.visible=batch.frustumCulled=false
  batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
  batch.instanceColor=new T.InstancedBufferAttribute(new Float32Array(batch.instanceMatrix.count*3),3)
  batch.instanceColor.setUsage(T.DynamicDrawUsage)
  root.add(batch)
 }
 const obj=new T.Object3D(),rgb=new T.Color(),at=new T.Vector3()
 const bursts=Array.from({length:20},()=>({
  duration:0,age:0,point:new T.Vector3(),color:0,scale:0,cut:false,angle:0
 }))
 let cursor=0
 function burst(p:T.Vector3,color:number,scale:number,cut:boolean,angle:number){
  const b=bursts[cursor++%bursts.length]
  b.point.copy(p)
  b.age=0
  b.duration=cut?.62:1
  b.cut=cut;b.color=color;b.scale=scale;b.angle=angle
 }
 function draw(tile:number,p:T.Vector3,w:number,h:number,tint:number,power:number,roll=0,pitch=0,yaw=0){
  if(seals.count>=limit||power<.006)return
  const i=seals.count++
  obj.position.copy(p)
  obj.rotation.set(pitch,yaw,roll,'YXZ')
  obj.scale.set(w,h,1)
  obj.updateMatrix()
  seals.setMatrixAt(i,obj.matrix)
  seals.setColorAt(i,rgb.setHex(tint))
  frames.setXY(i,tile,power)
 }

 function hand(model:T.Group,e:Enemy,joint:string,x:number,y:number,z:number,r:number,tint:number,k:number){
  const bone=model.getObjectByName(joint)
  if(!bone)return
  at.set(x,y,z).applyMatrix4(bone.matrixWorld)
  at.z+=.16*r
  at.y+=.117*r
  draw(spiritFrame('charge',e.age),at,r,r*.72,tint,k)
 }

 function array(e:Enemy,y:number,r:number,tint:number,energy:number){
  const angle=Math.atan2(-e.x,-e.z)
  const t=e.age
  const size=r*(.93+.07*smooth(energy,0,.8))
  if(e.def.isBoss&&energy)wake.emit(e.x,y,e.z,size,t,tint,energy)
  // The upper array is behind the model, never between the aiming ray
  // and the vulnerable gem. Its auxiliary blades orbit in true depth.
  at.set(e.x,y,e.z-1.65)
  draw(-1,at,size*2,size*2,tint,.52+energy*.63,t*.107,-.08,angle)
  if(e.def.lane==='land'){
   at.set(e.x,e.y+.14,e.z)
   draw(-1,at,size*1.69,size*1.69,tint,.43+energy*.53,-t*.26,-Math.PI/2)
  }
  if(e.def.behavior==='sword_fan')return // These already have targetable swords.
  for(let i=0;i<8&&blades.count<24;i++){
   const a=t*.31+i*tau/8,x=Math.sin(a),v=Math.cos(a)
   const d=size*(1.01+.062*Math.sin(t*2.6+i*3)+energy*.047)
   obj.position.set(e.x+x*d,y+v*d,e.z-1.24+1.23*Math.sin(2*a))
   obj.rotation.set(.37*Math.sin(a),t*1.8+i,-a-.26,'ZXY')
   obj.scale.setScalar((.058+.06*energy)*r)
   obj.updateMatrix()
   blades.setMatrixAt(blades.count,obj.matrix)
   blades.setColorAt(blades.count++,rgb.setHex(tint).multiplyScalar(.61+energy*1.55))
  }
 }

 function halo(e:Enemy,m:T.Group,base:number){
  const boss=e.def.isBoss
  const colour=e.frozen?frost:e.seals?violet:e.phase===2&&boss?0xff3922:base
  const k=e.critical?1-smooth(e.attack,.08,3):0
  const charge=e.critical?.34+.66*k:0
  const age=e.age
  if(e.id==='abyss_ward'){
   at.set(e.x,e.y,e.z-.2)
   draw(-1,at,8.5,8.5,e.weak?gold:violet,.77+k*.68,-e.track*age*.44)
  }else if(e.def.behavior==='abyss_slam'){
   array(e,e.y+m.scale.x*1.91,2.14*m.scale.x,colour,charge)
   if(e.id==='demon_emperor'){
    hand(m,e,'arm-1',-.408,-.809,.974,6.6,colour,.87+charge*.73)
    if(charge)hand(m,e,'weapon1',0,2.4,0,4.3,gold,charge*1.6)
   }else if(charge){
    hand(m,e,'weapon1',0,1.77,0,4.4,colour,1.56*charge)
    hand(m,e,'weapon-1',0,1.77,0,4.4,colour,1.56*charge)
   }
  }else if(e.id==='grove_lord'){
   array(e,e.y+5.6,7.64,colour,charge)
   for(let s=-1;s<=1;s+=2)hand(m,e,s<0?'arm-1':'arm1',s*.31,-1.23,.59,4.3,colour,.35+1.24*charge)
  }else if(e.def.behavior==='sword_fan'){
   if(boss||e.critical)array(e,e.y+(boss?2.45:1.4),boss?9.64:5.3,boss?gold:frost,charge)
  }else if(e.id==='mountain_king'||e.id==='bull_demon'){
   if(boss||e.critical)array(e,e.y+4.85,6.81,colour,charge)
   if(e.id==='bull_demon'&&e.critical)hand(m,e,'arm1',1.2,-2.89,6.6,5,colour,charge)
  }else if(e.id==='sky_blade'){
   at.set(e.x,e.y,e.z-.12)
   draw(spiritFrame('charge',age),at,2.3,1.58,frost,.58)
  }else if(e.critical&&!boss&&e.def.lane!=='sea'&&!e.launch){
   const land=e.def.lane==='land',r=e.id==='venom_bloom'?6:e.id==='cavalry'||e.id==='dread_rider'?4.4:3.56
   at.set(e.x,land?e.y+.13:e.y,e.z-(land?0:.93))
   draw(-1,at,r,r,colour,.52+.59*k,-age*.53,land?-Math.PI/2:0)
  }
 }

 function update(dt:number,clear:boolean,enemies:Enemy[],models:Map<number,T.Group>,campaign:Campaign){
  seals.count=blades.count=0
  wake.begin()
  if(!clear){
   for(const b of bursts)if(b.duration){
    if(b.age>=b.duration){b.duration=0;continue}
    const u=b.age/b.duration
    const scale=b.scale*(.94+u*.21)
    const power=(b.cut?1.71:1.38)*(1-smooth(u,.49,1))
    draw(spiritFrame(b.cut?'cut':'release',b.age),b.point,scale,.74*scale,b.color,power,b.angle)
    b.age+=dt
   }
   const hue=pigment[campaign]
   for(const e of enemies){
    const model=models.get(e.uid)
    if(!model?.visible)continue
    halo(e,model,hue)
   }
  }else for(const b of bursts)b.duration=0
  for(const batch of batches){
   batch.visible=batch.count>0
   if(batch.visible)batch.instanceMatrix.needsUpdate=batch.instanceColor!.needsUpdate=true
  }
  if(seals.visible)frames.needsUpdate=true
  wake.end()
 }
 return {
  update,
  strike(e:Enemy,campaign:Campaign){
   if(e.def.lane==='sea'||e.launch)return
   const size=e.def.isBoss?10:e.id==='bull_demon'?7:e.field&&e.id==='vanguard'?1.92:3.4
   at.set(e.x,e.y+(e.def.lane==='land'&&e.id!=='abyss_ward'?size*.39:0),e.z+size*.35)
   const slash=e.def.behavior!=='poison'&&e.def.behavior!=='sword_fan'&&e.id!=='abyss_ward'
   burst(at,pigment[campaign],size,slash,e.uid%2?.16:-.23)
  },
  hit(e:Enemy,p:T.Vector3,weak:boolean,campaign:Campaign){
   const hue=weak?gold:pigment[campaign]
   const r=e.def.isBoss?5.6:e.id==='abyss_ward'?4.6:e.field?1.95:2.75
   at.copy(p)
   at.z+=.26
   burst(at,hue,r,!weak&&e.hp>0,e.uid%2?.34:-.28)
  },
  dispose(){
   wake.dispose()
   for(const m of batches){
    root.remove(m);m.dispose();m.geometry.dispose();m.material.dispose()
   }
   atlas.dispose();mask.dispose()
  }
 }
}
