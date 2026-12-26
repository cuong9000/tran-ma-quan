import * as T from 'three'
import type {DepthUniforms} from './post'
import type {MeteorField} from './meteor'
import {meteorFx} from './meteorFx'
import {shipwreckFx} from './shipwreck'

type Kind='ship'|'cannon'|'critical'|'land'|'water'
const duration:Record<Kind,number>={ship:2.65,cannon:1.28,critical:.54,land:.72,water:.96}
const smooth=T.MathUtils.smoothstep
const {sin,cos,exp,sqrt}=Math

// A single repeating tile shared by the smoke, flame tongues, spray & reflections.
function billows(){
 const n=128, pixels=new Uint8Array(n*n),grid=new Float32Array(n*n)
 let seed=143
 for(let i=0;i<grid.length;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  grid[i]=seed/4294967296
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  let value=0
  for(let step=16;step>=1;step/=2){
   const a=x-x%step, b=y-y%step, c=(a+step)%n, d=(b+step)%n
   const u=smooth(x-a,0,step),v=smooth(y-b,0,step)
   value+=step*((1-v)*((1-u)*grid[b*n+a]+u*grid[b*n+c])+v*((1-u)*grid[d*n+a]+u*grid[d*n+c]))
  }
  pixels[y*n+x]=255*value/31
 }
 const t=new T.DataTexture(pixels,n,n,T.RedFormat)
 t.wrapS=t.wrapT=T.RepeatWrapping
 t.magFilter=T.LinearFilter
 t.minFilter=T.LinearMipmapLinearFilter
 t.generateMipmaps=true
 t.needsUpdate=true
 return t
}

const vertex=`
 attribute vec4 anchor;
 attribute vec2 sizeXY;
 attribute vec4 appearance;
 varying vec2 p;
 varying vec4 style;
 void main(){
  p=position.xy;
  style=appearance;
  float s=sin(anchor.w),c=cos(anchor.w);
  vec2 d=mat2(c,s,-s,c)*(p*sizeXY);
  vec4 mv=modelViewMatrix*vec4(anchor.xyz,1.);
  if(style.x>4.5){
   mv+=modelViewMatrix*vec4(d.x,0.,d.y,0.);
  }else mv.xy+=d;
  gl_Position=projectionMatrix*mv;
 }`

const fragment=`
 varying vec2 p;
 varying vec4 style;
 uniform sampler2D plume,uDepth;
 uniform float uNear,uFar,uHasDepth;
 uniform vec2 uScreen;
 float distanceZ(float z){
  return uNear*uFar/max(.0001,uFar-z*(uFar-uNear));
 }
 void main(){
  float r=dot(p,p);
  if(r>1.) discard;
  float gap=99.;
  if(uHasDepth>.5){
   float z=texture2D(uDepth,gl_FragCoord.xy/max(uScreen,vec2(1.))).r;
   gap=distanceZ(z)-distanceZ(gl_FragCoord.z);
  }
  float mode=style.x,t=style.y,key=style.z;
  float a=style.w;
  vec3 col;
  #ifdef GLOW
   if(mode<4.5){
    vec2 q=abs(p);
    float beam=exp(-q.x*q.y*105.)*(1.-smoothstep(.0,1.,r));
    float halo=exp(-r*5.);
    float star=beam*beam;
    col=mix(vec3(1.,.18,.018),vec3(4.8,2.9,1.1),star);
    a*=min(1.,halo*.64+star);
   }else{
    float rip=texture2D(plume,p*vec2(.34,2.7)+vec2(.1,t*.84)).r;
    col=vec3(2.7,.65,.04);
    a*=smoothstep(.43,.72,rip)*exp(-r*3.)*(1.-smoothstep(.7,1.,r));
   }
   a*=smoothstep(-.01,.08,gap);
  #else
   vec2 uv0=p*vec2(.39,.32)+vec2(key,-t*.21);
   float roll=texture2D(plume,uv0*.72+t*.08).r-.5;
   float n=texture2D(plume,uv0+roll*.34).r;
   float coarse=1.-r+(n-.5)*.94;
   float rim=1.-smoothstep(.69,1.,r);
   if(mode<.5||mode==2.){
    // Dark soot with a warm underlight, or lighter limestone dust on land.
    float light=smoothstep(-.54,.84,p.y*.58+n*1.2-.48);
    vec3 ash=mix(vec3(.027,.017,.021),vec3(.33,.295,.28),light);
    ash+=vec3(.57,.1,.012)*exp(-t*5.)*(1.-light);
    col=mode<.5?ash:mix(vec3(.18,.103,.066),vec3(.85,.65,.47),light);
    a*=smoothstep(.08,.72,coarse)*rim;
   }else if(mode<1.5){
    vec2 q=p;
    q.x=q.x*(1.16+.44*p.y)+roll*.79;
    q.y+=.17;
    float f=texture2D(plume,vec2(uv0.x*1.55,uv0.y-t*.58)+roll*.28).r;
    float energy=1.-dot(q,q)+(f-.51)*1.09-.38*q.y;
    col=mix(vec3(.28,.009,.003),vec3(1.36,.087,.005),smoothstep(.1,.53,energy));
    col=mix(col,vec3(2.44,.63,.028),smoothstep(.5,.89,energy));
    col=mix(col,vec3(3.16,1.78,.68),smoothstep(.94,1.31,energy));
    a*=smoothstep(.13,.36,energy)*rim;
    col+=vec3(.73,.23,.04)*(1.-smoothstep(0.,.28,gap));
   }else{
    col=mix(vec3(.018,.18,.28),vec3(1.04,1.23,1.32),smoothstep(.32,.93,n+.24*p.y+.18));
    a*=smoothstep(.12,.61,coarse)*smoothstep(.24,.58,n+.14)*rim;
   }
   a*=smoothstep(0.,.25,gap);
  #endif
  gl_FragColor=vec4(col,a);
  #include <colorspace_fragment>
 }`

// Billboards roll in view space. Sea glints use the same instance format
// in the horizontal plane, so their perspective follows the camera pitch.
function sheets(root:T.Group,depth:DepthUniforms,noise:T.Texture,glow:boolean){
 const cap=glow?64:320
 const geometry=new T.InstancedBufferGeometry()
 geometry.setIndex([0,1,2,0,2,3])
 geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
 function attribute(name:string,size:number){
  const a=new T.InstancedBufferAttribute(new Float32Array(cap*size),size)
  a.setUsage(T.DynamicDrawUsage)
  geometry.setAttribute(name,a)
  return a
 }
 const center=attribute('anchor',4),size=attribute('sizeXY',2),style=attribute('appearance',4)
 const material=new T.ShaderMaterial({
  uniforms:{...depth,plume:{value:noise}},
  transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  blending:glow?T.AdditiveBlending:T.NormalBlending,
  defines:glow?{GLOW:1}:{},vertexShader:vertex,fragmentShader:fragment
 })
 const mesh=new T.Mesh(geometry,material)
 mesh.visible=false
 mesh.frustumCulled=false
 mesh.renderOrder=glow?8:6
 root.add(mesh)
 let count=0
 function put(x:number,y:number,z:number,w:number,h:number,angle:number,mode:number,t:number,key:number,alpha:number){
  if(count>=cap||alpha<.002)return
  center.setXYZW(count,x,y,z,angle)
  size.setXY(count,w,h)
  style.setXYZW(count,mode,t,key,alpha)
  count++
 }
 function flush(){
  mesh.visible=count>0
  geometry.instanceCount=count
  if(count)center.needsUpdate=size.needsUpdate=style.needsUpdate=true
  count=0
 }
 function dispose(){mesh.removeFromParent();geometry.dispose();material.dispose()}
 return {put,flush,dispose}
}

export function createPyro(root:T.Group,depth:DepthUniforms){
 const noise=billows(),cloud=sheets(root,depth,noise,false),light=sheets(root,depth,noise,true)
 const meteor=meteorFx(root,depth,noise,cloud.put,light.put)
 const wreckage=shipwreckFx(root,cloud.put,light.put)
 const pool=Array.from({length:16},()=>({kind:'land' as Kind,p:new T.Vector3(),yaw:0,t:0,life:0,key:0}))
 const pieces=new T.InstancedMesh(new T.OctahedronGeometry(),new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:`
   varying vec3 tint;
   void main(){
    vec3 n=mat3(instanceMatrix)*normal;
    float lit=dot(n/max(length(n),1.e-5),vec3(.4,.84,.34));
    tint=instanceColor*(.84+.42*lit);
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec3 tint;
   void main(){
    gl_FragColor=vec4(tint,1.);
    #include <colorspace_fragment>
   }`
 }),512)
 const obj=new T.Object3D(),color=new T.Color(),up=new T.Vector3(0,1,0),v=new T.Vector3()
 pieces.instanceMatrix.setUsage(T.DynamicDrawUsage)
 pieces.setColorAt(0,color)
 pieces.instanceColor!.setUsage(T.DynamicDrawUsage)
 pieces.visible=false
 pieces.frustumCulled=false
 pieces.renderOrder=7
 root.add(pieces)
 function explode(point:T.Vector3,kind:Kind,yaw=Math.atan2(-point.x,-point.z)){
  let event=pool[0]
  for(let i=0;i<pool.length;i++){
   const candidate=pool[i]
   if(!candidate.life){event=candidate;break}
   if(candidate.life-candidate.t<event.life-event.t)event=candidate
  }
  event.p.copy(point)
  event.kind=kind
  event.life=duration[kind]
  event.t=0
  event.yaw=yaw
  event.key=point.x*3.19+point.z*.79
 }

 function scatter(x:number,y:number,z:number,t:number,key:number,kind:Kind,scale:number){
  const water=kind==='water',ship=kind==='ship',crit=kind==='critical',land=kind==='land'
  const amount=ship?52:land?10:crit?20:32
  for(let i=0;i<amount&&pieces.count<512;i++){
   const a=i*2.39996+key, k=.5+.5*sin(i*61.74+key)
   const chip=(ship||kind==='cannon')&&i%4===0
   const u=t-(ship&&i%3===0?k*.47:0)
   const lifetime=crit?.19+.29*k:land?.24+.37*k:water?.81:ship?.66+.79*k:.39+.51*k
   if(u<0||u>=lifetime)continue
   const speed=(water?2.5:crit?8:5)*(1.04+.44*sin(i*4.6))
   const vx=sin(a)*speed,vz=cos(a)*speed
   const vy=crit?11*cos(a):water?3.6+k*6.1:1.4+8*k
   const gravity=crit?4:22, drag=chip?.59:2.35
   const advance=(1-exp(-drag*u))/drag
   const fade=1-smooth(u/lifetime,.35,1)
   const w=(chip?.112:land?.058:.045)*(1+k*.56)*scale*sqrt(fade)
   const h=(chip?.44:water?.15:crit?.79:.52)*scale*fade*(1.18-u/lifetime)
   obj.position.set(x+vx*advance*scale,y+(vy*u-gravity*u*u*.5)*scale,z+vz*advance*scale)
   if(chip)obj.rotation.set(a+u*8,k+u*14,a-u*5)
   else{
    v.set(vx*exp(-drag*u),vy-gravity*u,vz*exp(-drag*u))
    obj.quaternion.setFromUnitVectors(up,v.normalize())
   }
   obj.scale.set(w,h,w*.79)
   obj.updateMatrix()
   if(chip)color.setRGB(.29,.089,.019)
   else if(water)color.setRGB(.77,1.42,1.8)
   else color.setRGB(3.91,crit?2.48:.45+1.2*fade,crit?.32:.047)
   pieces.setMatrixAt(pieces.count,obj.matrix)
   pieces.setColorAt(pieces.count++,color)
  }
 }

 function update(dt:number,clear:boolean,field?:MeteorField,mountain=false,low=false,quiet=false){
  if(clear||quiet)wreckage.clear()
  meteor.update(field,mountain,low,quiet||clear)
  pieces.count=0
  for(let j=0;j<pool.length;j++){
   const e=pool[j]
   if(!e.life)continue
   if(clear||(e.t+=dt)>=e.life){e.life=0;continue}
   const {p,t,key,kind,yaw}=e
   const ship=kind==='ship',land=kind==='land',crit=kind==='critical',water=kind==='water'
   // Project the fire bed onto the foredeck, out from behind the sail.
   const forward=Math.atan2(-p.x,-p.z)
   const bow=ship?4.45:0
   const x=p.x+sin(yaw)*bow+sin(forward)*(ship?1.2:.19)
   const z=p.z+cos(yaw)*bow+cos(forward)*(ship?1.2:.19)
   const y=p.y+(ship?1.01:0)
   const scale=ship?1.79:land?.47:crit?.74:1
   if(water){
    for(let i=-3;i<=3;i++){
     const a=i*.37
     const speed=2.45+1.04*cos(i*4.11+key)+.16*(3-Math.abs(i))
     const h=(1-exp(-13*t))*(1-smooth(t,.19,.83))*speed
     const d=(h*.74+3*t)*sin(a)
     cloud.put(x+d*cos(yaw),y+h*.52*cos(a),z-d*sin(yaw),.67+.58*t,h,-a,3,t,i*.7,.77*(1-smooth(t,.27,.76)))
    }
    cloud.put(x,y+.14,z,1+4*t,.37,0,3,t,key,.8*(1-smooth(t,.39,.96)))
   }else if(!land){
    // Narrow contact glint, then collapse into a hot core and fan open.
    const pinch=1-.55*smooth(t,.01,.058)+.95*smooth(t,.058,.093)
    const flash=1-smooth(t,.096,crit?.32:.26)
    const width=scale*pinch
    light.put(x,y,z,width*(crit?5.2:3.15),width*(crit?2.6:2.36),crit?.59:.13,4,t,key,flash)
    if(crit)light.put(x,y,z,3.75*width,1.2*width,-.72,4,t,key,.87*flash)
   }
   const age=t-(ship||kind==='cannon'?.058:0)
   if(age<0)continue
   scatter(x,y,z,age,key,kind,scale)
   if(crit||water)continue

   // Offset the rolling soot from the incandescent bed so the ship's
   // silhouette remains legible as the flames give way to a drifting plume.
   for(let i=0;i<(ship?8:4);i++){
    const u=age-i*(ship?.143:.038)
    if(u<=0)continue
    const k=sin(i*19+key), progress=u/(ship?1.51:land?.49:1.06)
    const opacity=smooth(u,0,.16)*(1-smooth(progress,.31,1))
    const w=scale*(.51+1.39*(1-exp(-u*4))+.31*k)
    const drift=scale*(k*(1-exp(-u*5))+u*.7)
    const rise=land?u*.34:(1.66+.82*k)*u
    cloud.put(x+drift,y+rise*scale,z+cos(i)*.46,w,w*.91,k+u*.38,land?2:0,u,key+i*.6,(land?.46:.78)*opacity)
   }
   if(land)continue
   const sink=ship?13*(t/2.25)**2:0
   const burn=1-smooth(age,ship?.87:.17,ship?1.4:.57)
   const swell=(1-exp(-41*age))*(.73+.58*exp(-age*4))
   if(ship)light.put(x+sin(forward)*1.9,.24,z+cos(forward)*1.9,3.4,4.7,forward,5,age,key,burn)
   for(let i=0;i<(ship?6:4);i++){
    const u=age-i*.022
    if(u<=0||!burn)continue
    const spread=sin(4.69*i)*scale
    const k=.6+.34*cos(7.6*i)+.09*sin(17*t+i)
    const w=scale*swell*(.69+.51*k)*sqrt(burn)
    const h=w*(1.54+.63*sin(11*t+3*i)+.47*k)
    const fx=x+spread*cos(forward),fz=z-spread*sin(forward)
    cloud.put(fx,Math.max(0,y-sink)+h*.39,fz,w,h,-spread*.21,1,u,key+i*.44,burn)
   }
  }
  cloud.flush()
  light.flush()
  pieces.visible=pieces.count>0
  if(pieces.count)pieces.instanceMatrix.needsUpdate=pieces.instanceColor!.needsUpdate=true
 }
 function dispose(){
  wreckage.dispose();meteor.dispose();cloud.dispose();light.dispose();noise.dispose()
  pieces.removeFromParent();pieces.dispose();pieces.geometry.dispose();pieces.material.dispose()
 }
 return {explode,update,dispose,meteor,wreckage}
}
