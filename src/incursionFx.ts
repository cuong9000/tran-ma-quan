import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import type {Enemy} from './game'
import type {DepthUniforms} from './post'
import {incursionGate} from './incursionGate'

const soft=`
 uniform sampler2D uDepth;
 uniform vec2 uScreen;
 uniform float uNear,uFar,uHasDepth;
 varying float distanceZ;
 float soften(float width){
  if(uHasDepth<.5)return 1.;
  float d=texture2D(uDepth,gl_FragCoord.xy/uScreen).r;
  float solid=uNear*uFar/max(.0001,uFar-d*(uFar-uNear));
  return smoothstep(0.,width,solid-distanceZ);
 }
`

// A physical lance planted behind the saddle and a forked standard.
// The edge catches the light, but the fabric stays dark against the sky.
function warBanner(scene:T.Scene){
 const pole=new T.Group(),pieces:T.BufferGeometry[]=[]
 function rod(x:number,y:number,r:number,t:number,h:number,angle:number,color:number){
  const g=new T.CylinderGeometry(t,r,h,8).rotateZ(angle).translate(x,y,0)
  const rgb=new T.Color(color),v=new Float32Array(g.attributes.position.count*3)
  for(let i=0;i<v.length;i+=3)rgb.toArray(v,i)
  g.setAttribute('color',new T.BufferAttribute(v,3))
  pieces.push(g)
 }
 const gilt=0xffb540
 rod(0,4.44,.071,.055,4.82,0,0x772727)
 rod(0,6.66,.057,.057,2.65,Math.PI/2,gilt)
 rod(0,7.08,.164,0,.69,0,0xffde7b)
 rod(0,6.68,.21,.21,.25,0,gilt)
 for(const s of [-1,1]){
  rod(1.3*s,6.67,.098,.098,.18,0,gilt)
  rod(.238*s,6.94,.101,0,.48,-s*.59,gilt)
  rod(.13*s,6.77,.084,.084,.234,-s*.87,gilt)
  rod(1.32*s,6.37,.12,.043,.56,0,0xdb2810)
 }
 const haft=new T.Mesh(mergeGeometries(pieces),new T.MeshStandardMaterial({
  metalness:.46,roughness:.43,vertexColors:true
 }))
 for(const g of pieces)g.dispose()
 const clock={value:0}
 const silk=new T.Mesh(new T.PlaneGeometry(2.29,2.53,14,16),new T.ShaderMaterial({
  side:T.DoubleSide,uniforms:{clock},
  vertexShader:`
   uniform float clock;
   varying vec2 v;
   varying float brightness;
   void main(){
    v=uv;
    vec3 p=position;
    float bend=1.-uv.y;
    float wind=sin(7.*uv.x+clock*3.7+bend*4.);
    p.z+=bend*(wind*.28-.24);
    p.x+=bend*(.29+.21*sin(clock*4.4+bend*5.));
    brightness=.89+.16*wind;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   varying vec2 v;
   varying float brightness;
   void main(){
    vec2 q=abs(v-vec2(.5,.56));
    float tip=.03+.17*(1.-q.x*2.);
    if(v.y<tip||q.x<.41&&v.y<tip+.074*fract(v.x*6.))discard;
    float edge=min(min(.5-q.x,v.y-tip),1.-v.y);
    float diamond=q.x+q.y;
    float chevron=abs(q.x+v.y-.715);
    float mark=max(1.-smoothstep(.014,.026,abs(diamond-.31)),1.-smoothstep(.033,.047,chevron)*step(.4,v.y));
    mark=max(mark,step(q.x,.036)*step(q.y,.204));
    mark=max(mark,1.-smoothstep(.047,.065,edge));
    vec3 c=mix(vec3(.088,.002,.048),vec3(.82,.014,.009),smoothstep(.06,.29,edge));
    gl_FragColor=vec4(mix(c,vec3(1.95,.97,.19),mark)*brightness,1.);
    #include <colorspace_fragment>
   }`
 }))
 silk.position.set(0,5.35,.065)
 pole.add(haft,silk)
 scene.add(pole)
 pole.visible=false
 return {
  update(e:Enemy|undefined,quiet:boolean){
   pole.visible=!!e
   if(!e)return
   const t=clock.value=quiet?0:e.age
   const y=e.z< -12?.133*Math.sin(t*(e.track===0?1.74:2.07)*Math.PI*2):.022*Math.sin(t*3.2)
   const yaw=Math.atan2(-e.x,-e.z)
   pole.rotation.set(0,yaw,.054,'YXZ')
   pole.position.set(e.x-.84*Math.sin(yaw),e.y+y,e.z-.84*Math.cos(yaw))
  },
  dispose(){
   pole.removeFromParent()
   for(const m of [haft,silk]){m.geometry.dispose();m.material.dispose()}
  }
 }
}

const motif=`
 varying float role;
 varying vec2 st;
 uniform float clock;
 void main(){
  vec2 q=abs(st*2.-1.);
  float r=length(q),d=q.x+q.y;
  float alpha;
  vec3 c;
  if(role>1.5){
   // A curved jade buckler and an amber rivet in front of each guard.
   float edge=max(q.x*.94+q.y*.21,.5*q.x+q.y);
   float rim=1.-smoothstep(.02,.104,abs(edge-.89));
   float etch=1.-smoothstep(.032,.074,abs(d-.56));
   alpha=1.-smoothstep(.9,.99,edge);
   alpha*=.38+.51*rim+.4*etch;
   c=mix(vec3(.007,.082,.14),vec3(.061,1.41,1.32),rim+etch*.7);
   if(d<.24){c=vec3(2.1,.63,.084);alpha=.93;}
  }else if(role>.5){
   // Eight pointed command seal. Leave the mount's legs readable.
   float pulse=.5+.5*sin(4.4*clock);
   float octave=min(max(q.x,q.y),d*.7071+.023);
   float lip=abs(octave-.48-.048*pulse);
   float sparks=1.-smoothstep(.012,.044,lip);
   float outer=1.-smoothstep(.04,.12,abs(r-.81));
   float core=1.-smoothstep(.15,.87,r);
   alpha=(1.-smoothstep(.82,1.,r))*(.38*core+.88*sparks+.82*outer);
   c=vec3(1.19,.27,.015)+vec3(1.67,.82,.055)*(sparks+.36*outer+pulse*.26);
  }else{
   // Sparse amber chevrons on the flanks of each inspired crawler.
   float mark=abs(q.x+.57*q.y-.85);
   alpha=.74*(1.-smoothstep(.04,.17,mark))*(1.-smoothstep(.54,.72,q.y));
   c=vec3(1.63,.51,.047);
  }
  gl_FragColor=vec4(c,clamp(alpha,0.,1.)*soften(.17));
  #include <colorspace_fragment>
 }
`

export function incursionFx(scene:T.Scene,layer:T.Object3D=scene,depth:DepthUniforms={
 uHasDepth:{value:0},uDepth:{value:null},uScreen:{value:new T.Vector2(1,1)},
 uNear:{value:.05},uFar:{value:550}
}){
 const gate=incursionGate(layer,soft,depth)
 const banner=warBanner(scene)
 const clock={value:0}
 const limit=516
 const plane=new T.PlaneGeometry(1,1,4,2)
 const kind=new T.InstancedBufferAttribute(new Float32Array(limit),1).setUsage(T.DynamicDrawUsage)
 plane.setAttribute('kind',kind)
 const marks=new T.InstancedMesh(plane,new T.ShaderMaterial({
  uniforms:{...depth,clock},transparent:true,depthWrite:false,toneMapped:false,
  side:T.DoubleSide,forceSinglePass:true,
  vertexShader:`
   attribute float kind;
   varying float role,distanceZ;
   varying vec2 st;
   void main(){
    role=kind;
    st=uv;
    vec3 p=position;
    if(kind>1.5)p.z+=.118-.56*p.x*p.x;
    vec4 mv=modelViewMatrix*instanceMatrix*vec4(p,1.);
    distanceZ=-mv.z;
    gl_Position=projectionMatrix*mv;
   }`,
  fragmentShader:soft+motif
 }),limit)
 marks.renderOrder=6
 marks.count=0
 marks.frustumCulled=marks.visible=false
 marks.instanceMatrix.setUsage(T.DynamicDrawUsage)
 layer.add(marks)
 const temp=new T.Object3D()
 function place(e:Enemy,role:number){
  if(marks.count>=limit)return
  const yaw=Math.atan2(-e.x,-e.z)
  if(role===2){
   temp.position.set(e.x+1.14*Math.sin(yaw),e.y+.81,e.z+1.14*Math.cos(yaw))
   temp.scale.set(2.36,2.06,1.41)
   temp.rotation.set(-.12,yaw,0,'YXZ')
  }else{
   const size=role?6.1:2.73
   temp.position.set(e.x,e.y+.089,e.z)
   temp.rotation.set(-Math.PI*.5,yaw,0,'YXZ')
   temp.scale.set(size,size,1)
  }
  temp.updateMatrix()
  kind.setX(marks.count,role)
  marks.setMatrixAt(marks.count++,temp.matrix)
 }
 return {
  update(enemies:readonly Enemy[],at:{x:number,z:number,age:number}|undefined,time:number,reduced:boolean){
   gate.update(at,reduced)
   clock.value=reduced?0:time
   let chief:Enemy|undefined
   marks.count=0
   for(const e of enemies){
    if(e.hidden||e.hp<=0)continue
    if(e.tactic==='captain'){chief=e;place(e,1)}
    else if(e.tactic==='escort')place(e,2)
    else if(e.rallied&&e.z> -72)place(e,0)
   }
   banner.update(chief,reduced)
   marks.visible=marks.count>0
   if(marks.visible){
    kind.needsUpdate=true
    marks.instanceMatrix.needsUpdate=true
   }
  },
  dispose(){
   gate.dispose()
   banner.dispose()
   marks.removeFromParent()
   marks.dispose()
   marks.geometry.dispose()
   marks.material.dispose()
  }
 }
}
