import * as T from 'three'
import type {Enemy} from './game'
import {sandSlope,shoreDepth} from './shore'

// Stamp the actual path rather than parenting footprints to a moving model.
// All boot soles and horseshoes share a single ring buffer and draw.
const capacity=512,lifetime=4.6
export function sandTracks(root:T.Group){
 const clock={value:0},ring={value:new T.Vector2(0,capacity)}
 const geometry=new T.InstancedBufferGeometry()
 geometry.setIndex([0,2,1,0,3,2])
 geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
 const mark=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage)
 geometry.setAttribute('mark',mark)
 const material=new T.ShaderMaterial({
  uniforms:{clock,ring},transparent:true,depthWrite:false,
  vertexShader:`
   attribute vec4 mark;
   uniform float clock;
   uniform vec2 ring;
   varying vec2 p;
   varying vec3 state;
   void main(){
    float age=clock-mark.w;
    if(age>=${lifetime}){gl_Position=vec4(2.,2.,2.,1.);return;}
    float hoof=step(3.,mark.z);
    float theta=mark.z-hoof*6.;
    p=position.xy;
    vec2 size=mix(vec2(.16,.27),vec2(.236,.261),hoof);
    vec2 q=mark.xy+mat2(cos(theta),-sin(theta),sin(theta),cos(theta))*(p*size);
    float wet=1.-smoothstep(-32.,-27.,mark.y);
    // A packed column can fill the buffer before the usual fade-out.
    // Feather the oldest end of the queue before overwriting any soles.
    float left=mod(float(gl_InstanceID)-ring.x+ring.y,ring.y);
    float fade=smoothstep(0.,ring.y*.15,left);
    state=vec3(hoof,wet,fade*(1.-smoothstep(1.2,${lifetime}-wet*1.7,age)));
    float h=clamp((q.y+${shoreDepth.toFixed(1)})*${sandSlope},0.,1.);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(q.x,h+.014,q.y,1.);
   }`,
  fragmentShader:`
   varying vec2 p;
   varying vec3 state;
   void main(){
    vec2 q=p;
    q.x*=1.-.18*p.y;
    float d=length(q);
    float aa=max(.07,fwidth(d)*.54);
    float ink=1.-smoothstep(.55-aa,.71+aa,d);
    float gap=1.-smoothstep(.04,.16,abs(p.y+.19));
    float hollow=(1.-smoothstep(.29,.47,d))*smoothstep(-.04,.26,-p.y+.12);
    ink*=1.-mix(.53*gap,.9*hollow,state.x);
    float lip=smoothstep(.56,.78,d)*(1.-smoothstep(.79,.96,d))*(.5+.5*p.y);
    vec3 col=mix(vec3(.052,.025,.016),vec3(.62,.414,.213),lip);
    gl_FragColor=vec4(col,(ink*.53+lip*.36)*state.z*(.86+.14*state.y));
    #include <colorspace_fragment>
   }`
 })
 const mesh=new T.Mesh(geometry,material)
 mesh.name='landing-tracks'
 mesh.frustumCulled=mesh.visible=false
 mesh.renderOrder=1
 geometry.instanceCount=0
 root.add(mesh)
 const files=Array.from({length:48},()=>({uid:-1,x:0,z:0,next:0,side:1,frame:-1}))
 let cursor=0,frame=0,last=-lifetime,limit=capacity
 function clear(){
  if(!frame)return
  geometry.instanceCount=cursor=clock.value=frame=0
  last=-lifetime
  for(const file of files)file.frame=-1
  mesh.visible=false
 }
 function update(dt:number,army:Enemy[],low:boolean){
  const cap=low?160:capacity
  if(limit!==cap){clear();limit=cap}
  if(dt<=0)return
  frame++
  clock.value+=dt
  let dirty=false
  for(const e of army){
   if(!e.beach||e.hidden||e.z< -shoreDepth+1||e.frozen||e.blocked)continue
   let file
   for(const f of files){
    if(f.uid===e.uid&&f.frame===frame-1){file=f;break}
    if(!file&&f.frame<frame-1)file=f
   }
   if(!file)continue
   if(file.frame!==frame-1){
    file.uid=e.uid
    file.side=e.uid%2?1:-1
    file.next=.18+.033*(e.uid%11)
    file.x=e.x;file.z=e.z
   }
   const dx=e.x-file.x,dz=e.z-file.z
   const distance=Math.sqrt(dx*dx+dz*dz)
   if(distance>0&&distance<4&&dz>=0){
    const horse=e.id==='cavalry'
    const stride=(horse?1.32:.93)*(low?1.5:1)
    while(file.next<=distance){
     const f=file.next/distance
     const lateral=(horse?.35:.143)*file.side/distance
     const x=file.x+dx*f+dz*lateral,z=file.z+dz*f-dx*lateral
     mark.setXYZW(cursor,x,z,Math.atan2(dx,dz)+file.side*.082+(horse?6:0),clock.value-dt*(1-f))
     cursor=(cursor+1)%limit
     geometry.instanceCount=Math.min(limit,geometry.instanceCount+1)
     dirty=true
     last=clock.value
     file.side*=-1
     file.next+=stride
    }
    file.next-=distance
   }
   file.x=e.x;file.z=e.z;file.frame=frame
  }
  if(dirty){
   mark.needsUpdate=true
   ring.value.set(cursor,limit)
  }
  mesh.visible=clock.value-last<lifetime
  if(!mesh.visible)geometry.instanceCount=cursor=0
 }
 function dispose(){mesh.removeFromParent();geometry.dispose();material.dispose()}
 return {clear,update,dispose}
}
