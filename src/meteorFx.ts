import * as T from 'three'
import {fieldHeight} from './campaigns'
import {impactAt,shockDelay,burnInterval,fireSeconds,fireRadius,shockRadius,fieldEnd,type MeteorField} from './meteor'
import type {DepthUniforms} from './post'
import {spellFolds} from './p21SpellFx'

export type Sheet=(x:number,y:number,z:number,w:number,h:number,angle:number,mode:number,t:number,key:number,alpha:number)=>void
const {sin,cos,sqrt,PI}=Math
const smooth=T.MathUtils.smoothstep
const clamp=(t:number)=>Math.min(1,Math.max(0,t))

// Facet coordinates are attached before displacement. Shared corners use
// the same radial noise, so only the incandescent seams separate the plates.
function basalt(noise:T.Texture){
 const g=new T.IcosahedronGeometry(1,3)
 const pos=g.getAttribute('position'),edge=new Float32Array(pos.count*3)
 for(let j=0;j<pos.count;j++){
  const x=pos.getX(j),y=pos.getY(j),z=pos.getZ(j)
  const k=1+.14*sin(6*x+z)*sin(7*y-x)+.081*cos(12*z+y)
  pos.setXYZ(j,x*k,y*k,z*k)
  edge[3*j+j%3]=1
 }
 g.computeVertexNormals()
 g.setAttribute('facet',new T.BufferAttribute(edge,3))
 const m=new T.ShaderMaterial({
  uniforms:{noise:{value:noise}},toneMapped:false,
  vertexShader:`
   attribute vec3 facet;
   varying vec3 bary,local,n;
   void main(){
    bary=facet;local=position;n=normalMatrix*normal;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec3 bary,local,n;
   uniform sampler2D noise;
   void main(){
    float grit=texture2D(noise,local.xy*.86+local.z*.39).r;
    float dust=texture2D(noise,local.xz*2.45-local.y*.8).r;
    float edge=min(bary.x,min(bary.y,bary.z));
    float heat=clamp(.6*grit+.4*dust+.035-.21*n.y,0.,1.);
    float split=abs(edge+.17*(dust-.5));
    float seam=(1.-smoothstep(.0,.024+.062*heat,split))*smoothstep(.48,.73,heat);
    float vein=1.-smoothstep(.003,.034,abs(.84*grit+.16*dust-.46));
    vec3 stone=mix(vec3(.008,.003,.006),vec3(.21,.044,.017),heat*heat)+.032*dust;
    vec3 fire=mix(vec3(1.58,.05,.002),vec3(3.6,1.1,.05),heat*heat);
    vec3 color=mix(stone,fire,max(seam,vein*.86))+vec3(1.15,.12,.006)*pow(max(.0,1.-abs(n.z)),4.);
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
   }`
 })
 const mesh=new T.Mesh(g,m)
 mesh.frustumCulled=mesh.visible=false
 return mesh
}

// One depth-tested patch covers the warning, the moving front and the
// cooling bed. On the mountain its vertices follow the actual hill profile.
function embers(depth:DepthUniforms,noise:T.Texture){
 const material=new T.ShaderMaterial({
  uniforms:{...depth,noise:{value:noise},time:{value:0},hill:{value:0},lane:{value:0},quiet:{value:0}},
  transparent:true,toneMapped:false,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  vertexShader:`
   varying vec2 field;
   uniform float hill;
   void main(){
    field=position.xy;
    vec4 world=modelMatrix*vec4(position,1.);
    if(hill>.5){
     float rise=clamp(-world.z-78.,0.,72.);
     world.y=1.17+rise*rise*.0019;
    }
    gl_Position=projectionMatrix*viewMatrix*world;
   }`,
  fragmentShader:`
   varying vec2 field;
   uniform sampler2D noise,uDepth;
   uniform vec2 uScreen;
   uniform float time,lane,uNear,uFar,uHasDepth,quiet;
   float eye(float z){return uNear*uFar/max(.0001,uFar-z*(uFar-uNear));}
   void main(){
    float r=length(field);
    if(r>1.48)discard;
    float a=atan(field.y,field.x+.00001);
    float outer=1.-smoothstep(.953,1.035,r);
    float line=1.-smoothstep(.014,.052,abs(1.-r));
    float hatch=smoothstep(.62,.9,cos(16.*a));
    float needle=hatch*smoothstep(.65,.94,r)*(1.-smoothstep(.96,1.19,r));
    float rim=line*(.6+.4*step(-.6,cos(8.*a)))+needle;
    vec3 color;
    float opacity;
    if(time<0.||quiet>.5){
     float fade=quiet>.5?1.:smoothstep(-.55,-.38,time);
     float center=1.-smoothstep(.03,.28,r);
     color=mix(vec3(.72,.046,.006),vec3(2.35,.87,.067),min(1.,rim+center));
     opacity=fade*min(.96,.095*outer+rim+.52*center);
    }else{
     float t=time;
     float pulse=exp(-6.*mod(t,${burnInterval}));
     float front=${shockRadius/fireRadius}*min(1.12,t/${shockDelay});
     float wave=(1.-smoothstep(.014,.115,abs(r-front)))*(1.-smoothstep(.29,.49,t));
     float n=texture2D(noise,field*.42+vec2(.01*t,-.033*t)).r;
     float m=texture2D(noise,field*1.35+vec2(.04*t,n*.19)).r;
     float cracks=1.-smoothstep(.008,.06,abs(.76*n+.24*m-.49));
     float fissure=clamp(cracks*.85+smoothstep(.54,.8,m)*.45+.12*pulse,0.,1.);
     float life=1.-smoothstep(${fireSeconds-.18},${fieldEnd-impactAt},t);
     float scorch=1.-smoothstep(.72,1.04,r+(n-.5)*.21);
     float cover=scorch*smoothstep(.0,.19,t);
     color=mix(vec3(.053,.012,.009),vec3(1.33,.087,.001),fissure);
     color+=vec3(1.75,.65,.028)*max(0.,fissure-.73)*2.7;
     color+=vec3(2.6,1.24,.36)*wave+vec3(1.4,.23,.013)*rim;
     opacity=life*min(1.,cover*(lane<.5?.83:lane<1.5?.44:.15)+wave+rim*.66);
     if(uHasDepth>.5){
      float z=texture2D(uDepth,gl_FragCoord.xy/max(vec2(1.),uScreen)).r;
      float gap=eye(z)-eye(gl_FragCoord.z);
      opacity*=smoothstep(-.012,.09,gap);
      color+=vec3(.61,.095,.003)*(1.-smoothstep(.0,.48,gap))*cover;
     }
    }
    gl_FragColor=vec4(color,opacity);
    #include <colorspace_fragment>
   }`
 })
 const mesh=new T.Mesh(new T.PlaneGeometry(3,3,1,28),material)
 mesh.visible=mesh.frustumCulled=false
 mesh.renderOrder=4
 return mesh
}

export function meteorFx(root:T.Group,depth:DepthUniforms,noise:T.Texture,cloud:Sheet,light:Sheet){
 const stone=basalt(noise),bed=embers(depth,noise)
 const sparks=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({
  transparent:true,toneMapped:false,depthWrite:false,blending:T.AdditiveBlending
 }),224)
 const obj=new T.Object3D(),tint=new T.Color(),up=new T.Vector3(0,1,0),axis=new T.Vector3()
 sparks.frustumCulled=sparks.visible=false
 sparks.count=0
 sparks.renderOrder=7
 sparks.setColorAt(0,tint)
 sparks.instanceMatrix.setUsage(T.DynamicDrawUsage)
 sparks.instanceColor!.setUsage(T.DynamicDrawUsage)
 stone.name='meteor-core';bed.name='meteor-field';sparks.name='meteor-embers'
 root.add(stone,bed,sparks)
 const wings=spellFolds(root,'vermilion',depth)
 // The wings pivot at the falling stone. Flight feathers lift in sequence,
 // compress before contact, then break away into the rising plume.
 function phoenix(field:MeteorField,size:number,t:number,low:boolean){
  if(t>=.72)return
  const node=wings.mesh,quill=wings.pose
  const {x,y,z}=field.at
  const age=Math.max(0,t),beat=smooth(t,-.025,.117)
  if(t<0)node.position.copy(stone.position)
  else node.position.set(x,y+size*(.42+age*2),z)
  node.rotation.set(0,Math.atan2(-x,-z),.14*(x>0?-1:1)*(1-beat),'YXZ')
  const n=low?7:12
  for(let side=-1;side<=1;side+=2){
   for(let j=0;j<n;j++){
    const f=j/(n-1),open=smooth(t,-.53+.09*f,-.22+.09*f)
    const fade=1-smooth(t,.1+.17*f,.49+.23*f)
    const power=open*fade
    if(power<.005)continue
    const stroke=(.71-.23*f)*open-.22*smooth(t,-.1,-.035)+.72*beat
    const a=.18+.74*f+stroke
    const drift=age*(2+1.6*f)
    const span=size*open*(2.1+1.73*(1-f)+.75*beat)
    const weight=size*(low?.28:.19)*power
    quill.position.set(
     side*size*(.44+.76*(1-f)+drift*sin(a)),
     size*(.18+.97*(1-f)+drift*cos(a)),
     -size*(.27+.24*f+age*sin(13*f)))
    quill.rotation.set(-.23+.36*f+.44*age,-side*.29+(side<0?PI:0),-side*a,'ZXY')
    quill.scale.set(weight,span,weight)
    wings.add(power*.94,.23+.98*(1-smooth(age,.05,.32)),5*f)
   }
  }
 }
 function streak(x:number,y:number,z:number,vx:number,vy:number,vz:number,w:number,col:number,energy:number){
  if(w<=0||energy<=0||sparks.count>=sparks.instanceMatrix.count)return
  axis.set(vx,vy,vz)
  const length=axis.length()
  if(length<.0001)return
  obj.position.set(x+vx*.5,y+vy*.5,z+vz*.5)
  obj.scale.set(w,length*.5,w)
  obj.quaternion.setFromUnitVectors(up,axis.multiplyScalar(1/length))
  obj.updateMatrix()
  sparks.setMatrixAt(sparks.count,obj.matrix)
  sparks.setColorAt(sparks.count++,tint.setHex(col).multiplyScalar(energy))
 }
 function drop(field:MeteorField,size:number,low:boolean){
  const {x,y,z}=field.at,t=field.age/impactAt,remain=1-t*t
  const side=x>0?-1:1
  const px=x+side*size*3.3*remain,py=y+size*(.42+7.1*remain),pz=z+size*1.6*remain
  const w=size*(.78+.22*t)
  stone.visible=true
  stone.position.set(px,py,pz)
  stone.rotation.set(t*2.8,side*t*3.8,t*.55)
  stone.scale.setScalar(w)
  light(px,py+w*.88,pz,w*1.93,w*1.7,.42,4,t,0,.09)
  for(let i=0;i<(low?13:22);i++){
   const a=i*2.4,d=w*(.72+.33*sin(7*i+t)),h=w*(.55+((i*7)%13)*.22)
   const dx=cos(a)*d,dz=sin(a)*d
   const bx=px+dx+side*h*.48,by=py+h+w*.42,bz=pz+dz+h*.16
   cloud(bx,by,bz,w*(.49+.14*cos(i)),h*.88,-side*.39,1,t*1.8,i*.37,.85)
   if(i%3===0)cloud(bx+side*w,by+w*2,bz,w*.92,w*1.3,-side*.36,0,t,i*.26,.64)
   streak(px+dx,py,pz+dz,side*h*.68,h*1.89,h*.23,w*.024,0xff780e,1.45)
  }
 }
 function blast(field:MeteorField,t:number,mountain:boolean,low:boolean){
  const {x,y,z,lane}=field.at,air=lane==='sky',sea=lane==='sea'
  const fade=1-smooth(t,fireSeconds-.18,fieldEnd-impactAt)
  const pulse=1-smooth(t%burnInterval,0,.27)
  const swell=1-(1-clamp(t/.28))**3,flash=1-smooth(t,0,.39)
  const hill=mountain&&lane==='land'
  if(flash>0){
   light(x,y+1.9,z,12,8,.08,4,t,.27,flash*.92)
   light(x,y+1.9,z,7,13,-.21,4,t,.75,flash*.78)
  }
  // A raised lip keeps the front legible when the ranks hide the ground.
  if(t<.49){
   const count=low?24:48,delta=2*PI/count
   const r=field.outer*Math.min(1.12,t/shockDelay)
   const strength=smooth(t,0,.12)*(1-smooth(t,shockDelay,.49))
   const lift=(sea?.48:1.1)+1.35*sin(PI*t/.49)
   for(let j=0;j<count;j++){
    const a=j*delta+t,b=a+delta*1.16
    const dx=r*cos(a),v=r*sin(a),dv=r*sin(b)-v
    const base=hill?fieldHeight(-z-v):y
    streak(x+dx,base+(air?v:lift),z+(air?0:v),r*cos(b)-dx,air?dv:0,air?0:dv,
     strength*(.17+.08*cos(8*a)),j%3?0xff9f1e:0xffeb89,2.1*strength)
   }
  }
  if(t<1.35){
   const f=t/1.35,dust=1-smooth(t,.35,1.35)
   for(let j=0;j<(low?12:22);j++){
    const a=j*2.4,r=(.6+.44*sin(j*5))*field.outer*swell
    const dx=r*cos(a),dz=r*sin(a),sz=(1.1+.88*cos(a*3)**2)*(1+f)
    const base=hill?fieldHeight(-z-dz):y
    const h=air?sin(a*7)*r*.52+2*f:sz*(.52+f)
    cloud(x+dx,base+h,z+dz,sz*1.5,sz,-a,sea?3:2,f,j*.47,dust*.59)
   }
   for(let j=0;j<(low?48:112);j++){
    const a=j*2.4,r=(.34+.64*sin(7.2*j)**2)*field.outer
    const dx=r*cos(a),dz=r*sin(a),vy=(j%8)*2.8+7
    const lift=vy*t-15*t*t
    const end=1-smooth(t,.32+(j%5)*.08,1.12)
    if(lift<0||!end)continue
    streak(x+dx*f,y+.32+lift,z+dz*f,dx*.065,(vy-30*t)*.086,dz*.065,.107*end,j%3?0xff6510:0xffd453,2.7*end)
   }
  }
  const n=Math.ceil((low?27:47)*field.radius/fireRadius)
  for(let j=0;j<n;j++){
   const a=j*2.4,r=field.radius*.94*sqrt((j+.25)/n)*swell
   const dx=cos(a)*r,dz=sin(a)*r
   const base=hill?fieldHeight(-z-dz):air?y+sin(3*a)*r*.56:y
   const wave=.76+.24*sin(9*t+j*2.3),size=(1.25+.95*cos(5*a)**2)*wave*fade
   const w=size*(.73+.72*flash+.19*pulse),h=size*(1.25+3*flash+.45*pulse)
   cloud(x+dx,base+h*.51,z+dz,w,h,.12*sin(4*t+a),1,t,j*.61,fade*.93)
   if(j%4===0){
    cloud(x+dx,base+h+2*t,z+dz,1.6+size,2+size,.23*sin(a),sea?3:0,t*.6,a,fade*.22)
    if(sea)light(x+dx,.27,z+dz,w*2,h,0,5,t,a,fade*.56)
   }
   const phase=(t*.86+j*.617)%1
   streak(x+dx+sin(a+t),base+h+phase*4,z+dz,.06,.28+wave*.28,.03,.047,0xffb12e,2.8*fade*(1-phase))
  }
 }
 function update(field:MeteorField|undefined,mountain:boolean,low:boolean,quiet:boolean){
  wings.reset(field?.age??0)
  stone.visible=sparks.visible=false
  sparks.count=0
  bed.visible=!!field
  if(!field)return
  const {x,y,z,lane}=field.at,air=lane==='sky',sea=lane==='sea'
  const t=field.age-impactAt
  const u=bed.material.uniforms
  u.time.value=quiet?-1:t
  u.quiet.value=quiet?1:0
  u.hill.value=mountain&&lane==='land'?1:0
  u.lane.value=air?2:sea?1:0
  bed.position.set(x,y+(air?0:sea?.36:.17),z)
  bed.scale.setScalar(field.radius)
  if(air)bed.lookAt(0,7,0)
  else bed.rotation.set(-PI/2,0,0)
  if(quiet)return
  const size=T.MathUtils.clamp(-z*.09,1.25,5.2)
  if(t<0)drop(field,size,low)
  else blast(field,t,mountain,low)
  phoenix(field,size,t,low)
  sparks.visible=sparks.count>0
  if(sparks.visible)sparks.instanceMatrix.needsUpdate=sparks.instanceColor!.needsUpdate=true
 }
 function dispose(){
  wings.dispose()
  for(const m of [stone,sparks,bed]){
   m.removeFromParent();m.geometry.dispose();m.material.dispose()
  }
  sparks.dispose()
 }
 return {update,dispose,get active(){return bed.visible},get falling(){return stone.visible},get particles(){return sparks.count}}
}
