import * as T from 'three'
import type {Campaign} from './campaigns'
import type {skyState} from './dayWeather'

// Projection-space locations on the five sky domes, independent of the
// weapon and FOV. X/Y are slopes on the plane z = -1, not screen pixels.
const direction={
 mountain:[-.309,.142],coast:[.47,.047],grove:[.383,.182],
 heaven:[-.398,-.014],abyss:[.53,.24]
} as const
const palette={
 // Sun through haze, sky bounce, light bounced up from ground, rear edge.
 mountain:[0xffa958,0xbaccff,0x865542,0xff9749],
 coast:[0xffe4ab,0xc2ebff,0xa87252,0x98dcff],
 grove:[0x91ffda,0x83dffa,0x215458,0x56ffd8],
 heaven:[0xffd69c,0xd8e6ff,0xae83ab,0xffcd79],
 abyss:[0xff7428,0xcebcff,0xac402d,0xff4d19]
} as const
type Sky=ReturnType<typeof skyState>
type Rig={sun:T.DirectionalLight,rim:T.DirectionalLight,ambient:T.HemisphereLight}
export function filmUniforms(){
 return {
  sunScreen:{value:new T.Vector4()},
  umbra:{value:0},
  radiance:{value:new T.Color()},
  film:{value:new T.Vector4()}
 }
}
export type Film=ReturnType<typeof filmUniforms>

// Fold into the existing depth resolve. Sample towards the real light
// source, so stone, sails and silhouettes cut into the reflected shafts.
export const atmosphereGLSL=`
 uniform vec4 sunScreen,film;
 uniform float umbra;
 uniform vec3 radiance;
 vec3 grade(vec3 rgb,vec2 st,float depth){
  if(film.x==0.)return rgb;
  vec2 rel=sunScreen.xy-st;
  vec2 v=rel*vec2(sunScreen.z,1.);
  float r2=dot(v,v);
  float farMask=smoothstep(6.,39.,film.w/max(.000001,1.-depth));
  float halo=0.;
  if(sunScreen.w>.001&&farMask>0.&&r2<.57){
   float clearPath=0.;
   for(int i=0;i<6;i++){
    float s=.075+.151*float(i);
    float z=texture2D(zMap,st+rel*s).r;
    clearPath+=smoothstep(18.,55.,film.w/max(.000001,1.-z));
   }
   // Broad fans, narrow breaks and a soft aureole, with no screen noise.
   vec2 u=v*inversesqrt(max(.00004,r2));
   float shafts=.51+.22*sin(u.x*32.+u.y*9.+film.z)+.17*sin(u.y*57.+u.x*17.-film.z);
   float fringe=.92+.08*sin(u.y*141.+u.x*31.);
   float lobe=exp(-r2*6.1)*(1.-smoothstep(.37,.56,r2));
   float flare=.37*exp(-r2*81.)+.089*exp(-abs(v.y)*380.-abs(v.x)*8.);
   float eclipse=mix(1.,smoothstep(.008,.017,r2),umbra);
   halo=eclipse*sunScreen.w*farMask*clearPath*(flare+.145*lobe*shafts*fringe)/6.;
  }
  // Leave near-black detail visible. The UI is drawn independently.
  float light=dot(rgb,vec3(.2126,.7152,.0722));
  float mid=smoothstep(.013,.51,light);
  vec3 split=mix(vec3(.91,.99,1.082),vec3(1.04,1.011,.96),mid);
  vec3 base=mix(vec3(light),rgb,1.046)*split;
  base=base*(.94+.115*mid)+vec3(.001,.002,.004);
  vec2 frame=(st-.5)*vec2(1.6,1.42);
  float edge=smoothstep(.135,1.12,dot(frame,frame));
  base*=1.-edge*(.18+film.y*.17);
  return max(vec3(0.),base+halo*radiance*(1.-min(vec3(1.),base)));
 }`

export function cinematic(scene:T.Scene,camera:T.PerspectiveCamera,rig:Rig,uniforms:Film){
 const {ambient,rim,sun}=rig
 const sky=ambient.color.clone(),earth=ambient.groundColor.clone()
 const originalPosition=rim.position.clone()
 const reference=new T.Vector3(),color=new T.Color()
 const {film,radiance,sunScreen}=uniforms
 // One persistent light for nearby physical materials. Keeping it resident
 // avoids shader recompilation between shots. Low quality never attaches it.
 const flash=new T.PointLight(0xffffff,0,1,1.7)
 flash.name='Battle reflection'
 let age=1,level=0,duration=1
 function ignite(point:T.Vector3,kind:'blast'|'spell'|0|1|2){
  if(!flash.parent)return
  const large=kind==='blast'||kind==='spell'
  const energy=large?74:kind===1?1.1:kind===2?.44:.21
  if(energy<level&&age<.09)return
  level=energy
  age=0
  duration=large?.46:kind===1?.25:.18
  flash.position.copy(point)
  flash.position.y+=large?1.3:.15
  flash.color.setHex(kind==='spell'?0x97e9ff:kind===0?0x52ffde:kind===2?0xffcf6f:0xff8130)
  flash.distance=large?13:2.4
 }
 function reset(){
  age=1;level=flash.intensity=0
 }
 function clear(){
  reset()
  flash.removeFromParent()
  film.value.set(0,0,0,camera.near)
  sunScreen.value.set(0,0,1,0)
  ambient.color.copy(sky)
  ambient.groundColor.copy(earth)
  rim.position.copy(originalPosition)
 }
 // World and dayWeather first restore direct-light intensity and color.
 function update(zone:Campaign,clock:Sky,seconds:number,dt:number,quiet:boolean,low:boolean,ending=0,eclipse=false){
  const [x,y]=direction[zone]
  const [sunset,fill,bounce,edge]=palette[zone]
  const {night,amber,intensity,condition}=clock
  const wet=condition==='storm'||condition==='rain'?intensity:0
  ambient.color.setHex(fill).lerp(color.setHex(0x8d9de4),.53*night)
  ambient.groundColor.setHex(bounce).lerp(color.setHex(0x3b4064),night*.65)
  rim.position.set(x*14,Math.max(1.5,5.-2.*amber),-9)
  rim.color.lerp(color.setHex(edge),.31*(1.-night))
  rim.intensity*=1.14+.13*night
  sun.intensity*=.949+.058*amber
  radiance.value.setHex(sunset).lerp(color.setHex(0xff9950),.62*amber).lerp(color.setHex(0x95bdff),night)
  uniforms.umbra.value=zone==='abyss'||eclipse?1:0
  reference.set(x,y,-1).add(camera.position).project(camera)
  const offscreen=Math.max(Math.abs(reference.x),Math.abs(reference.y))
  const opacity=reference.z<1&&reference.z>=-1?(1.-T.MathUtils.smoothstep(offscreen,.96,1.41))*
   (1.-wet*.71)*(1.-.54*night)*(zone==='coast'?.77:1):0
  if(opacity>0)sunScreen.value.set(reference.x*.5+.5,reference.y*.5+.5,camera.aspect,opacity)
  else sunScreen.value.set(0,0,camera.aspect,0)
  film.value.set(1,ending,quiet?0:seconds*.19,camera.near)
  if(low||quiet||ending){
   reset()
   flash.removeFromParent()
  }else{
   if(!flash.parent)scene.add(flash)
   age+=dt
   const phase=Math.min(1,age/duration)
   flash.intensity=level*(1.-phase)*(1.-phase)
  }
 }
 return {update,ignite,clear,dispose:clear,get intensity(){return flash.intensity}}
}
