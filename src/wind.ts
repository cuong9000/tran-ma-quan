import * as T from 'three'
import type {Campaign} from './campaigns'

// Each figure has a creased spine with two independently lit faces.
// Birds and moths hinge along it, loose petals and ash tumble around it.
type Profile={wing:number[][],colors:number[],count:number}
const profiles:Record<Campaign,Profile>={
 mountain:{wing:[[0,-1.4],[.13,-.3],[.96,-.19],[.41,.13],[.92,.64],[.32,.46],[0,1.28]],
  colors:[0xffc354,0xd44c15,0xb8310c],count:78},
 coast:{wing:[[0,-.24],[.38,.25],[.74,.27],[1.26,-.12],[.68,.07],[.38,.02],[0,-.35]],
  colors:[0x394d63,0x53627a,0x283549],count:14},
 grove:{wing:[[0,-.55],[.56,-.78],[.77,-.27],[.49,-.04],[1,.56],[.92,.95],[.34,.73],[0,.13]],
  colors:[0xa8ffff,0x91ffd8,0xffffa1],count:42},
 heaven:{wing:[[0,-1.14],[.45,-.4],[.61,.35],[.51,.88],[.16,1.06],[0,.76]],
  colors:[0xff7899,0xff9d9f,0xffdfbd],count:96},
 abyss:{wing:[[0,-1.55],[.38,-.15],[.17,.46],[0,1.49]],
  colors:[0xffdf7c,0xff6535,0xff9121],count:112}
}
const modes:Campaign[]=['mountain','coast','grove','heaven','abyss']
function cut(profile:Profile){
 const pos:number[]=[],shade:number[]=[]
 for(const side of [-1,1]){
  const wing=profile.wing
  for(let i=0;i<wing.length-1;i++){
   pos.push(0,0,.19,side*wing[i][0],wing[i][1],0,side*wing[i+1][0],wing[i+1][1],0)
   shade.push(1.35,side<0?.48:.81,i%2?.68:1.08)
  }
 }
 const geometry=new T.InstancedBufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geometry.setAttribute('shade',new T.Float32BufferAttribute(shade,1))
 const seed:number[]=[],dye:number[]=[]
 let x=39
 const dice=()=>(x=Math.imul(1664525,x)+1013904223>>>0)/4294967296
 const color=new T.Color()
 for(let i=0;i<profile.count;i++){
  seed.push(dice(),dice(),dice(),dice())
  dye.push(...color.setHex(profile.colors[i%3]).toArray())
 }
 geometry.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(seed),4))
 geometry.setAttribute('dye',new T.InstancedBufferAttribute(new Float32Array(dye),3))
 return geometry
}

export function wind(scene:T.Scene){
 const state={value:new T.Vector4()}
 const mat=new T.ShaderMaterial({
  uniforms:{state},transparent:true,side:T.DoubleSide,forceSinglePass:true,depthWrite:false,
  vertexShader:`
   attribute vec4 seed;
   attribute vec3 dye;
   attribute float shade;
   uniform vec4 state;
   varying vec4 tint;
   mat2 spin(float a){ float c=cos(a),s=sin(a);return mat2(c,s,-s,c); }
   void main(){
    float t=state.x,kind=state.y,phase=seed.x*21.+t;
    float life=fract(seed.y+t*(.046+.039*seed.z));
    float radius=.055+.084*seed.w;
    vec3 v=position;
    float d=7.+seed.z*28.;
    vec3 center=vec3((seed.x-.5)*d*1.63+1.1*sin(phase*.59)+life*2.,18.-17.*life+.67*sin(phase*1.4),-d);
    float light=.86;
    if(kind==1.){
     // A pair of flocks behind the fleet. Sail depth occludes them.
     life=fract(t*.029+step(.56,seed.z)*.53+seed.w*.077);
     center=vec3((life-.5)*170.,13.+seed.y*6.+1.31*sin(t*.72+seed.y*5.),-90.-seed.x*44.);
     radius=.91+seed.z*.43;
     v.y+=abs(v.x)*.51*sin(t*4.2+seed.x*5.);
     v.xy=spin(.13*cos(phase))*v.xy;
     light=1.28;
    }else if(kind==2.){
     center.y=1.6+seed.y*5.+.52*sin(phase*1.5);
     center.x=(.32+.34*seed.z)*d*sign(seed.w-.5)+.9*cos(phase);
     life=fract(seed.y+t*.09);
     v.x*=.48+.46*sin(t*12.+seed.w*37.);
     v.z+=.62*abs(position.x)*cos(t*12.+seed.w*37.);
     v.xy=spin(phase*.51)*v.xy;
     light=1.67;
    }else{
     if(kind==3.){center.y+=7.;center.x+=4.*life;}
     if(kind==4.){
      center.y=1.+life*11.;
      center.x=sign(seed.x-.5)*(d*.42+.4+2.3*seed.w)+.51*sin(phase);
      radius*=.65;
      light=2.+sin(phase*5.);
     }
     v.yz=spin(phase*1.83)*v.yz;
     v.xy=spin(phase*2.3+seed.w*7.)*v.xy;
    }
    vec4 clip=projectionMatrix*modelViewMatrix*vec4(center+v*radius,1.);
    float fade=smoothstep(.0,.14,life)*(1.-smoothstep(.78,1.,life));
    float gap=length(clip.xy/max(.01,clip.w));
    tint=vec4(dye*shade*light*state.z,state.w*fade*smoothstep(.12,.32,gap));
    gl_Position=clip;
   }`,
  fragmentShader:`varying vec4 tint;
   void main(){
    gl_FragColor=tint;
    #include <colorspace_fragment>
   }`
 })
 let mesh:T.Mesh<T.InstancedBufferGeometry,T.ShaderMaterial>|undefined
 let current:Campaign|undefined
 function release(){
  if(mesh){mesh.removeFromParent();mesh.geometry.dispose();mesh=undefined}
 }
 return {
  update(zone:Campaign,time:number,visible:boolean,low:boolean,night:number,weather=0){
   if(!visible||weather>=.95){if(mesh)mesh.visible=false;return}
   const profile=profiles[zone]
   if(!mesh||current!==zone){
    release()
    mesh=new T.Mesh(cut(profile),mat)
    mesh.frustumCulled=false
    mesh.name='wind-'+zone
    mesh.renderOrder=2
    scene.add(mesh)
    current=zone
   }
   mesh.visible=true
   mesh.geometry.instanceCount=low?Math.ceil(profile.count*.45):profile.count
   state.value.set(time,modes.indexOf(zone),zone==='abyss'||zone==='grove'?1:1-.51*night,1-T.MathUtils.smoothstep(weather,.34,.95))
   return mesh
  },
  dispose(){release();mat.dispose()}
 }
}
