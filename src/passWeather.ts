import * as T from 'three'
import type {Game} from './game'
import {ruinSmoke,scorch} from './ruinSmoke'

// Shared with the existing dusk dome and distant fog. The channels track
// fires, corruption, eclipse and a short sheet of lightning respectively.
export const siegeSky=`
 if(front.x>0.)c*=mix(vec3(1.),vec3(1.12,.83,.77),front.x);
 if(front.y>0.){
  vec3 night=c*vec3(.39,.29,.62)+vec3(.056,.014,.14)*c.r;
  c=mix(c,night,front.y);
  if(front.w>.001){
   float side=mod(floor(t/5.),2.)*2.-1.;
   float y=uv.y-.57;
   float x=uv.x-.468-side*(.19+y*.14);
   float fork=texture2D(grain,vec2(y*.23,side*.3)).r-.5;
   x+=fork*.026+.008*(texture2D(grain,vec2(y*1.3,.1)).r-.5);
   float bolt=min(abs(x),abs(x-side*max(0.,.14-y)*.21)*1.6);
   float light=(exp(-bolt*1000.)+.15*exp(-abs(x)*24.))*smoothstep(0.,.085,y);
   c+=front.w*light*vec3(.63,.47,1.);
  }
  if(front.z>0.){
   // Match the disc baked into son-mon-dusk.webp in UV space.
   vec2 p=(uv-vec2(.3316,.7335))*vec2(52.8,21.2);
   float r=length(p);
   float flare=texture2D(grain,p*.013+vec2(.0,t*.002)).r;
   float ring=exp(-abs(r-1.)*16.)+.43*exp(-abs(r-1.)*(3.-2.*flare));
   vec3 sky=mix(c,vec3(.009,.002,.012),1.-smoothstep(.93,1.03,r));
   sky+=vec3(1.,.12,.025)*ring*(.76+.42*flare);
   c=mix(c,sky,front.z);
  }
 }
`

// One low, feathered batch. Leave the centre free for distant silhouettes.
function windrows(grain:T.Texture,time:T.IUniform<number>,front:T.Vector4){
 const dust=new T.InstancedMesh(new T.PlaneGeometry(),new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{grain:{value:grain},time,front:{value:front}},
  vertexShader:`varying vec2 st;varying float seed;
   void main(){
    st=uv;
    seed=instanceMatrix[3].x*.07;
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
   }`,
  fragmentShader:`varying vec2 st;varying float seed;
   uniform sampler2D grain;uniform float time;uniform vec4 front;
   void main(){
    vec2 p=st*vec2(.048,.015)+vec2(seed-time*.003,-time*.001);
    float n=texture2D(grain,p).r*.65+texture2D(grain,p*2.73).r*.35;
    float f=length((st-.5)*2.+vec2(0.,(n-.5)*.6));
    float a=(1.-smoothstep(.16,1.,f))*smoothstep(.16,.78,n);
    vec3 c=mix(vec3(.61,.38,.24),vec3(.45,.225,.15),front.x);
    c=mix(c,mix(vec3(.13,.028,.25),vec3(.76,.14,.47),smoothstep(.55,.91,n)),front.y);
    gl_FragColor=vec4(c,a*(.24+.12*front.y));
    #include <colorspace_fragment>
   }`
 }),12)
 const matrix=new T.Matrix4()
 for(let i=0;i<dust.count;i++){
  const d=27+i*7
  dust.setMatrixAt(i,matrix.makeScale(.47*d,.084*d,1).setPosition((i%2?1:-1)*d*(.33+.11*(i%3)),1+.021*d,-d))
 }
 dust.renderOrder=2
 return dust
}

// Fallen cart wheels, splintered timber and fires sit outside the marching
// files. These are permanent scenery, independent of the live casualty pool.
function barricades(time:T.IUniform<number>){
 const ruins=new T.Group()
 const sites=[new T.Vector4(-24,1,-32,.91),new T.Vector4(28,1,-39,1.23),
  new T.Vector4(-35,1,-54,1.34),new T.Vector4(41,1,-66,1.53)]
 let seed=1805
 const rand=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 const beams=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),sites.length*10)
 const wheels=new T.InstancedMesh(new T.TorusGeometry(1,.14,5,14),new T.MeshLambertMaterial({color:0x382127}),sites.length)
 const ground=new T.InstancedMesh(new T.PlaneGeometry(2,2).rotateX(-Math.PI/2),scorch(time),sites.length)
 const pivot=new T.Object3D(),color=new T.Color()
 sites.forEach(({x,y,z,w},i)=>{
  pivot.position.set(x,y+.66*w,z+.95*w)
  pivot.scale.setScalar(.86*w)
  pivot.rotation.set(-.36,Math.sin(i*2)*.65,0)
  pivot.updateMatrix()
  wheels.setMatrixAt(i,pivot.matrix)
  for(let j=0;j<10;j++){
   if(j<4){
    pivot.rotation.z=j*Math.PI/4
    pivot.scale.set(1.7*w,.12*w,.14*w)
   }else{
    pivot.position.set(x+(rand()-.5)*w*3,y+rand()*.76*w,z+(rand()-.5)*w*2)
    pivot.rotation.set(rand(),rand()*1.3-.65,rand()-.5)
    pivot.scale.set((1.6+rand()*3)*w,.26*w,.29*w)
   }
   pivot.updateMatrix()
   beams.setMatrixAt(i*10+j,pivot.matrix)
   beams.setColorAt(i*10+j,color.setHex(j%2?0x523030:0x261a24))
  }
  ground.setMatrixAt(i,pivot.matrix.makeScale(6*w,1,5*w).setPosition(x,y+.02,z))
  ground.setColorAt(i,color.setRGB(.88,i*2,.89))
 })
 ruins.add(wheels,beams,ground)
 ruinSmoke(ruins,sites,time,rand)
 return ruins
}

export function passWeather(pass:T.Group,grain:T.Texture,time:T.IUniform<number>,front:T.Vector4,
 fog:T.FogExp2,sun:T.DirectionalLight,rim:T.DirectionalLight){
 const dust=windrows(grain,time,front),ruins=barricades(time)
 pass.add(dust,ruins)
 const smoke=new T.Color(0x925f63),night=new T.Color(0x574673)
 const moon=new T.Color(0xbbadeb),violet=new T.Color(0xab57ff),red=new T.Color(0xff3324)
 let last=0,after=0,active=false
 return (seconds:number,reduced:boolean,game?:Game)=>{
  if(!game?.unified||game.campaign!=='mountain'){
   active=dust.visible=ruins.visible=false
   front.set(0,0,0,0)
   time.value=seconds
   return
  }
  const wave=game.wave,won=game.state==='victory'
  const dt=active?T.MathUtils.clamp(seconds-last,0,won?6:.1):0
  if(!active||game.state==='preparation')time.value=0
  last=seconds
  active=dust.visible=true
  ruins.visible=wave>=4
  if(!reduced&&(game.state==='combat'||won))time.value+=dt
  after=won?after+dt:0
  // Let the sky recover during the flyover, while the fires keep burning.
  const calm=won?(reduced?1:T.MathUtils.smoothstep(after,.4,6)):0
  const fire=wave<4?0:Math.min(1,.56+(wave-4)*.22)
  const storm=(wave<7?0:Math.min(1,.68+(wave-7)*.16))*(1-.63*calm)
  const eclipse=wave===10?1-calm:0
  const phase=time.value%5
  const flash=reduced||won?0:storm*T.MathUtils.smoothstep(phase,.06,.23)*(1-T.MathUtils.smoothstep(phase,.23,.77))
  front.set(fire,storm,eclipse,flash)
  fog.color.lerp(smoke,.58*fire).lerp(night,storm)
  sun.color.lerp(moon,storm)
  sun.intensity+=.18*flash-.29*storm
  rim.color.lerp(violet,storm).lerp(red,eclipse)
  rim.intensity+=.58*fire+.76*flash
 }
}
