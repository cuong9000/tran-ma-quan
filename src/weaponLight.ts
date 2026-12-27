import * as T from 'three'
import type {DepthUniforms} from './post'

// Velocities and offsets are in metres from the muzzle at release, so a
// subsequent camera pan leaves the trailing feathers and gases in the world.
const lifetime=[.27,.78,.44]
const capacity=6,steps=10,vanes=10,embers=18,puffs=7
const pairs=capacity*(vanes*(steps+1)+2*embers)
const {sin,cos,PI}=Math
const smooth=T.MathUtils.smoothstep
const vertical=new T.Vector3(0,1,0),lateral=new T.Vector3(1,0,0)

const soft=`
 uniform sampler2D uDepth;
 uniform vec2 uScreen;
 uniform float uNear,uFar,uHasDepth;
 float eye(float z){
  return uNear*uFar/max(.0001,uFar-z*(uFar-uNear));
 }
 float softness(float distanceToFade){
  if(uHasDepth<.5)return 1.;
  float z=texture2D(uDepth,gl_FragCoord.xy/max(uScreen,vec2(1.))).x;
  return smoothstep(0.,distanceToFade,eye(z)-eye(gl_FragCoord.z));
 }`

function blades(depth:DepthUniforms){
 const geo=new T.BufferGeometry()
 const xyz=new T.BufferAttribute(new Float32Array(pairs*6),3).setUsage(T.DynamicDrawUsage)
 const tint=new T.BufferAttribute(new Float32Array(pairs*8),4).setUsage(T.DynamicDrawUsage)
 const edge=new T.BufferAttribute(new Float32Array(pairs*2),1)
 const index=new T.BufferAttribute(new Uint16Array(pairs*6),1).setUsage(T.DynamicDrawUsage)
 for(let i=0;i<edge.count;i++)edge.setX(i,i%2?1:-1)
 geo.setAttribute('position',xyz)
 geo.setAttribute('tint',tint)
 geo.setAttribute('edge',edge)
 geo.setIndex(index)
 const mesh=new T.Mesh(geo,new T.ShaderMaterial({
  uniforms:{...depth},side:T.DoubleSide,transparent:true,blending:T.AdditiveBlending,
  depthWrite:false,toneMapped:false,
  vertexShader:`
   attribute vec4 tint;
   attribute float edge;
   varying float across;
   varying vec4 flame;
   void main(){
    across=edge;
    flame=tint;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:soft+`
   varying vec4 flame;
   varying float across;
   void main(){
    float rim=1.-smoothstep(.34,1.,abs(across));
    float core=1.-smoothstep(.015,.27,abs(across-.11));
    vec3 hot=flame.rgb*(.63+core*1.5)+vec3(.56,.59,.51)*core;
    gl_FragColor=vec4(hot,flame.a*rim*softness(.044));
    #include <colorspace_fragment>
   }`
 }))
 mesh.material.forceSinglePass=true
 mesh.renderOrder=5
 let n=0,m=0
 // Append a pair of vertices. Only span consecutive samples of one vane.
 function sample(begin:boolean,p:T.Vector3,axis:T.Vector3,w:number,c:T.Color,a:number){
  xyz.setXYZ(n,p.x-w*axis.x,p.y-w*axis.y,p.z-w*axis.z)
  xyz.setXYZ(n+1,p.x+w*axis.x,p.y+w*axis.y,p.z+w*axis.z)
  tint.setXYZW(n,c.r,c.g,c.b,a)
  tint.setXYZW(n+1,c.r,c.g,c.b,a)
  if(!begin){
   index.array[m++]=n-2;index.array[m++]=n-1;index.array[m++]=n
   index.array[m++]=n;index.array[m++]=n-1;index.array[m++]=n+1
  }
  n+=2
 }
 function flush(){
  geo.setDrawRange(0,m)
  mesh.visible=m!==0
  if(m)xyz.needsUpdate=tint.needsUpdate=index.needsUpdate=true
  m=n=0
 }
 return {mesh,sample,flush}
}

// Rolling lateral jets, made of a few small world-sized billboards. Normal
// blending lets the shaded interiors stay legible beside a sunlit coastline.
function vapour(depth:DepthUniforms){
 const geo=new T.InstancedBufferGeometry()
 const sprite=new T.InstancedBufferAttribute(new Float32Array(capacity*puffs*4),4).setUsage(T.DynamicDrawUsage)
 const phase=new T.InstancedBufferAttribute(new Float32Array(capacity*puffs*3),3).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3))
 geo.setIndex([0,1,2,1,3,2])
 geo.setAttribute('sprite',sprite)
 geo.setAttribute('phase',phase)
 const mesh=new T.Mesh(geo,new T.ShaderMaterial({
  uniforms:{...depth},transparent:true,depthWrite:false,toneMapped:false,
  vertexShader:`
   attribute vec4 sprite;
   attribute vec3 phase;
   varying vec2 local;
   varying vec3 motion;
   void main(){
    local=position.xy;
    motion=phase;
    vec4 p=modelViewMatrix*vec4(sprite.xyz,1.);
    p.xy+=local*sprite.w;
    gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:soft+`
   varying vec2 local;
   varying vec3 motion;
   float hash(vec2 p){
    vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
   }
   float noise(vec2 p){
    vec2 q=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(q),hash(q+vec2(1.,0.)),f.x),
               mix(hash(q+vec2(0.,1.)),hash(q+vec2(1.)),f.x),f.y);
   }
   void main(){
    float r=dot(local,local);
    if(r>1.)discard;
    float age=motion.x;
    float roll=motion.y+age*(2.7-r*1.7);
    vec2 p=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*local;
    p+=vec2(motion.y,-.37*age);
    float n=.68*noise(p*3.7)+.32*noise(p*8.9+age);
    float cloud=smoothstep(.19,.66,n+.29-r*.73-age*.21);
    vec3 soot=mix(vec3(.026,.052,.115),vec3(.38,.55,.67),n+local.y*.18);
    float heat=(1.-smoothstep(.08,.42,age))*(1.-r);
    vec3 col=mix(soot,vec3(.16,1.05,1.6),heat);
    gl_FragColor=vec4(col,cloud*motion.z*(1.-r)*softness(.22));
    #include <colorspace_fragment>
   }`
 }))
 mesh.renderOrder=3
 let n=0
 function add(p:T.Vector3,r:number,t:number,i:number,a:number){
  sprite.setXYZW(n,p.x,p.y,p.z,r)
  phase.setXYZ(n++,t,i*13.61,a)
 }
 function flush(){
  geo.instanceCount=n
  mesh.visible=n!==0
  if(n)sprite.needsUpdate=phase.needsUpdate=true
  n=0
 }
 return {mesh,add,flush}
}

function socket(){
 return {origin:new T.Vector3(),dir:new T.Vector3(),right:new T.Vector3(),up:new T.Vector3(),
  age:1,index:0,rapid:false,length:0}
}
type Release=ReturnType<typeof socket>

export function weaponLight(root:T.Group,depth:DepthUniforms){
 const strips=blades(depth),smoke=vapour(depth)
 const draws=[strips.mesh,smoke.mesh]
 for(const m of draws){
  m.frustumCulled=false
  m.visible=false
  m.name='weaponLight'
  root.add(m)
 }
 const pool=Array.from({length:capacity},socket)
 const p=new T.Vector3(),axis=new T.Vector3(),color=new T.Color()
 let cursor=0,count=0
 function fire(start:T.Vector3,end:T.Vector3,index:number,rapid=false){
  if(!Number.isInteger(index)||index<0||index>=lifetime.length)return
  const d=start.distanceTo(end)
  if(!Number.isFinite(d)||d<.08)return
  const s=pool[cursor++%capacity]
  s.origin.copy(start)
  s.dir.subVectors(end,start).multiplyScalar(1/d)
  s.right.crossVectors(s.dir,Math.abs(s.dir.y)>.99?lateral:vertical).normalize()
  s.up.crossVectors(s.right,s.dir)
  s.length=d
  s.age=0
  s.index=index
  s.rapid=rapid
 }
 function place(s:Release,z:number,x:number,y:number){
  return p.copy(s.origin).addScaledVector(s.dir,Math.min(s.length,z))
   .addScaledVector(s.right,x).addScaledVector(s.up,y)
 }
 // The repeater kicks two jade blades open. Their sharp elbows fold back
 // into the bolt line; a charged burst adds the shorter gilded inner blades.
 function bolt(s:Release,t:number,low:boolean){
  const peak=smooth(t,0,.21),fold=smooth(t,.22,.86)
  const fade=1-smooth(t,.24,.85)
  if(!fade)return
  // The distant projectile's octahedral trail is subpixel close to the
  // socket. This launch rail keeps the fins visually attached in that gap.
  color.setHex(s.rapid?0xffde80:0x8bfcff)
  for(let j=0;j<=steps;j++){
   const u=j/steps
   place(s,.02+fold*1.6+(.55+2.84*peak)*u,0,.01)
   strips.sample(!j,p,s.right,.017*fade*(1-u*u),color,fade*(1-.68*u))
  }
  for(let i=0;i<(s.rapid&&!low?4:2);i++){
   const side=i%2?1:-1,inner=i>1
   color.setHex(inner?0xffb934:0x21ffe2)
   axis.copy(s.up).addScaledVector(s.right,side*(inner?.55:-.28))
   const spread=(.22+.78*peak)*(1-.92*fold)*(inner?.127:.202)
   for(let j=0;j<=steps;j++){
    const u=j/steps
    const wing=u<.3?.32+u*2.26:(1-u)/.7
    place(s,.04+t*.93+u*(.42+peak*1.56),side*spread*wing,.012+wing*(inner?.107:.061))
    strips.sample(!j,p,axis,wing*(inner?.014:.027)*fade,color,fade*(1-u*.43))
   }
  }
 }
 // Twin rows of teardrop-shaped quills. The outer row lifts and banks
 // first, then the vanes narrow and stream forward as the shaft clears.
 function bow(s:Release,t:number,low:boolean){
  const lift=smooth(t,0,.22),sweep=smooth(t,.19,.96)
  const fade=1-smooth(t,.32,.94)
  if(!fade)return
  for(let i=0;i<(low?4:8);i++){
   const side=i%2?1:-1,k=i>>1
   const span=(.39-.065*k)*(.25+.75*lift)*(1-.8*sweep)
   color.setHex(k%2?0xff9b21:0xffdf6d)
   axis.copy(s.up).addScaledVector(s.right,-side*(.24+.12*k))
   for(let j=0;j<=steps;j++){
    const u=j/steps,v=sin(PI*u)
    const x=side*span*(1-u*u)
    const y=.018+(1-u)*(.18-k*.068)*lift+(.01+k*.008)*v
    place(s,.23-.044*k+u*(.42+.88*lift)+sweep*2.15,x,y)
    strips.sample(!j,p,axis,.025*fade*v*(1.32-u),color,fade*(.63+.29*v))
   }
  }
 }
 // A forked blue jet vents around the existing central shell. Avoid an
 // opaque centre plume where it could cover the aiming mark.
 function cannon(s:Release,t:number,low:boolean){
  const open=smooth(t,.01,.105),fade=1-smooth(t,.11,.41)
  if(fade)for(let i=0;i<(low?4:8);i++){
   const side=i%2?1:-1,k=i>>1
   axis.copy(s.up).addScaledVector(s.right,-side*.33)
   color.setHex(k===1?0x96faff:k===2?0x255eff:0x0ab2ff)
   for(let j=0;j<=steps;j++){
    const u=j/steps,v=sin(PI*u)
    const x=.08+open*(u*(.51-.093*k)+v*.09)
    const y=.067+u*(.183-.085*k)+.032*sin(PI*(2*u+t*3+k))
    place(s,.046+t*.65+u*(.28+1.15*open+.14*k),side*x,y)
    strips.sample(!j,p,axis,.065*fade*(.35+v)*(1-u*.89),color,fade*(1-u*.55))
   }
  }
  if(t<.04)return
  for(let i=0;i<(low?4:puffs);i++){
   const v=(i%4)/3,side=i%2?1:-1
   const a=smooth(t,.04,.19)*(1-smooth(t,.24,.99))
   place(s,.19+.53*v+t*.85,side*(.084+t*(.85+.45*v)),.138+t*(.14+.4*v)+sin(i*3.58)*.06)
   smoke.add(p,.105+.101*v+t*.3,t,i,a*.61)
  }
 }
 function flecks(s:Release,t:number,low:boolean){
  const heavy=s.index===1
  const total=heavy?embers:s.index===2?12:6
  for(let i=0;i<(low?total/2:total);i++){
   const angle=i*2.39996
   const u=Math.min(1,t*(1+(i%5)*.166))
   if(u>=1)continue
   const w=(1-u)*(heavy?.009:.005)
   const r=.018+(heavy?.98:.36)*(1-(1-u)**2)
   const x=r*cos(angle),y=.04+r*(.24+sin(angle)*.53)-(heavy?.77:.27)*u*u
   const z=.04+u*(.84+.32*(i%5))
   color.setHex(heavy||s.index===2||s.rapid?(i%2?0xff8616:0xffe280):0x45ffe2)
   axis.copy(s.up).multiplyScalar(cos(angle)).addScaledVector(s.right,-sin(angle))
   place(s,z,x,y)
   strips.sample(true,p,axis,w,color,1-u)
   place(s,z-.12*(1-u),x*.88,y-.073*sin(angle)*(1-u)+.086*u)
   strips.sample(false,p,axis,0,color,0)
  }
 }
 function update(dt:number,clear:boolean,low:boolean){
  count=0
  if(clear)cursor=0
  for(let i=0;i<capacity;i++){
   const s=pool[i]
   if(clear)s.age=1
   if(s.age>=lifetime[s.index])continue
   s.age+=dt
   const t=s.age/lifetime[s.index]
   if(t>=1)continue
   count++
   if(s.index===0)bolt(s,t,low)
   else if(s.index===1)cannon(s,t,low)
   else bow(s,t,low)
   flecks(s,t,low)
  }
  strips.flush()
  smoke.flush()
 }
 function dispose(){
  update(0,true,true)
  for(const m of draws){
   m.removeFromParent()
   m.geometry.dispose()
   m.material.dispose()
  }
 }
 return {fire,update,dispose,get count(){return count}}
}
