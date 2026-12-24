import * as T from 'three'
import type { Enemy } from './game'

// Camera stays on one turret. Align the painted arch at u=.296 with atan(-.4).
// The near surface and causeway meet that distant shoreline at a radius of 86.
const panoramaUV = `
 vec2 sightline(vec3 d){
   float a=atan(d.x,-d.z);
   float h=asin(clamp(d.y,-1.,1.));
   float u=.448+abs(a)/2.5*sign(a);
   // Damp the longitude towards zenith so the top is continuous.
   float v=.262+h/(1.+max(h-.36,0.)*1.02);
   return vec2(u,v);
 }`

export type Weather={storm:number,flare:number,rage:number}
export function bay(scene:T.Scene, noise:T.Texture){
 const panorama=new T.TextureLoader().load(import.meta.env.BASE_URL+'long-bay.webp')
 const night=new T.TextureLoader().load(import.meta.env.BASE_URL+'storm.webp')
 night.colorSpace=T.SRGBColorSpace
 night.wrapS=T.MirroredRepeatWrapping
 panorama.colorSpace=T.SRGBColorSpace
 panorama.wrapS=T.MirroredRepeatWrapping
 const uniforms={
  panorama:{value:panorama},night:{value:night},weather:{value:new T.Vector3()},t:{value:0},field:{value:noise},
  wakes:{value:Array.from({length:6},()=>new T.Vector4())}, ships:{value:0}
 }
 const sky=new T.Mesh(new T.SphereGeometry(460,48,28),new T.ShaderMaterial({
  uniforms,side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 dir;
  void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform sampler2D panorama,night;uniform vec3 weather;varying vec3 dir;
  ${panoramaUV}
  void main(){
    vec3 d=normalize(dir);
    vec2 uv=sightline(d);
    vec3 c=texture2D(panorama,uv).rgb;
    if(weather.x>0.){
      vec3 thunder=texture2D(night,uv).rgb;
      float sky=smoothstep(.22,.57,uv.y);
      thunder*=1.+weather.y*vec3(1.,.99,1.4)*sky;
      thunder+=sky*weather.y*vec3(.032,.04,.095);
      thunder+=vec3(.14,.012,.005)*weather.z*(1.-smoothstep(.0,.42,abs(uv.y-.35)));
      c=mix(c,thunder,weather.x);
    }
    vec3 high=mix(vec3(.013,.108,.32),vec3(.002,.006,.024),weather.x);
    c=mix(c,high,smoothstep(.85,1.0,d.y));
    // Opaque custom shaders use alpha zero to flag display-ready color in post.
    gl_FragColor=vec4(c,0.);
    #include <colorspace_fragment>
  }`
 }))
 sky.position.y=7;sky.renderOrder=-100;scene.add(sky)
 // Nonuniform spacing dedicates tessellation to the waves nearest the wall.
 const grid=new T.PlaneGeometry(200,126,156,113).rotateX(-Math.PI/2)
 const pos=grid.attributes.position
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i)/100,z=(63-pos.getZ(i))/126
  pos.setXYZ(i,x*(42+58*Math.abs(x)),0,20-126*(.45+.55*z)*z)
 }
 const ocean=new T.Mesh(grid,new T.ShaderMaterial({
  uniforms,
  vertexShader:`
   varying vec3 P;
   varying vec2 grad;
   uniform float t;
   void swell(vec2 axis,float k,float speed,float amplitude){
    float p=dot(position.xz,axis)*k-t*speed;
    P.y+=amplitude*sin(p);
    grad+=amplitude*k*axis*cos(p);
   }
   void main(){
    P=position;grad=vec2(0.);
    swell(vec2(-.43,.9),.86,1.75,.225);
    swell(vec2(.62,.78),1.32,2.06,.12);
    swell(vec2(-.95,.31),1.9,2.48,.077);
    P.y*=1.-smoothstep(45.,82.,length(P.xz));
    gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
   }`,
  fragmentShader:`
   uniform sampler2D panorama,field;
   uniform sampler2D night;
   uniform vec3 weather;
   uniform vec4 wakes[6];
   uniform int ships;
   varying vec3 P;
   varying vec2 grad;
   uniform float t;
   ${panoramaUV}
   float grain(vec2 uv){return texture2D(field,uv/256.).r;}
   void main(){
    vec2 p=P.xz;
    float dist=length(p);
    vec3 eye=normalize(P-cameraPosition);
    vec2 uv=sightline(eye);
    float a=grain(p*vec2(1.55,2.1)+vec2(t*.7,-t));
    float b=grain(p*vec2(3.,6.)+vec2(-t*1.3,-t)+a*2.);
    float c=grain(p*vec2(9.,13.)+b*1.65-t*1.73);
    vec2 ripples=vec2(a+.72*c-.86,b+.5*a-.75);
    vec3 normal=normalize(vec3(-grad.x,1.,-grad.y)+.44*ripples.xxy*vec3(1.,0.,1.));
    vec3 R=reflect(eye,normal);
    float fres=pow(clamp(1.+dot(normal,eye),0.,1.),3.);
    vec3 reflection=texture2D(panorama,sightline(vec3(R.x,abs(R.y)*.62,R.z))).rgb;
    float crest=P.y+.34*a+.17*b;
    vec3 ocean=mix(vec3(.002,.034,.072),vec3(.008,.24,.29),smoothstep(-.23,.84,crest));
    ocean*=.64+.7*c;
    ocean=mix(ocean,reflection*vec3(.46,.72,.91),.055+.31*fres);
    float shine=max(dot(R,normalize(vec3(.51,.195,-1.))),0.);
    ocean+=vec3(1.5,1.12,.67)*pow(shine,170.)*smoothstep(.24,.72,b);
    float shore=abs(abs(p.x-.4*p.y)-5.);
    float foam=(1.-smoothstep(.1,1.9,shore))*smoothstep(-.15,.54,crest);
    for(int i=0;i<6;i++){
     if(i>=ships)break;
     vec4 ship=wakes[i];
     vec2 diff=p-ship.xy;
     float z=dot(diff,ship.zw);
     float x=abs(dot(diff,vec2(ship.w,-ship.z)));
     float strip=abs(x-max(0.,(5.8-z)*.41)+.93*(b-.5));
     float envelope=smoothstep(-14.,1.,z)*(1.-smoothstep(5.35,6.5,z));
     float white=1.-smoothstep(.05,2.,strip);
     foam=max(foam,envelope*white*1.85);
     ocean*=.5+.5*smoothstep(.3,1.,length(vec2(x*.28,z*.15)));
    }
    foam=max(foam,smoothstep(.52,.82,crest)*.83);
    foam=smoothstep(.35,1.01,foam+.91*c+.5*b-.59)*(.32+.68*c);
    ocean=mix(ocean,vec3(.86,.95,1.),foam);
    vec3 farSea=texture2D(panorama,uv).rgb;
    if(weather.x>0.){
      vec3 reflections=texture2D(night,sightline(vec3(R.x,abs(R.y)*.63,R.z))).rgb;
      vec3 dark=mix(vec3(.002,.009,.029),vec3(.007,.107,.161),smoothstep(-.26,.76,crest));
      dark*=.5+.82*c;
      dark+=reflections*(.1+.63*fres);
      dark+=vec3(.13,.024,.007)*weather.z*max(.0,crest)*fres;
      dark=mix(dark,vec3(.47,.87,1.),foam);
      ocean=mix(ocean,dark*(1.+.62*weather.y),weather.x);
      farSea=mix(farSea,texture2D(night,uv).rgb,weather.x);
    }
    ocean=mix(ocean,farSea,smoothstep(51.,86.,dist));
    gl_FragColor=vec4(ocean,0.);
    #include <colorspace_fragment>
   }`
 }))
 scene.add(ocean)
 return (t:number,enemies:Enemy[],weather:Weather)=>{
  uniforms.weather.value.set(weather.storm,weather.flare,weather.rage)
  uniforms.t.value=t
  let n=0
  for(const e of enemies){
   if((e.id==='transport_ship'||e.id==='light_warship')&&n<6){
    const yaw=shipYaw(e)
    uniforms.wakes.value[n++].set(e.x,e.z,Math.sin(yaw),Math.cos(yaw))
   }
  }
  uniforms.ships.value=n
 }
}
export function shipYaw(e:Enemy){
 return Math.atan2(-e.x,-e.z)+(e.track<0?-.28:.36)
}
