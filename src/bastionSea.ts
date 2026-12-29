import * as T from 'three'
import type {Campaign} from './campaigns'

const terrain={coast:0,mountain:1,grove:2,heaven:3,abyss:4}

// Two drifting octaves of detail make a broken reflected path to the sun.
// The view never approaches the horizon. Approximate wakes in local hull
// coordinates rather than redrawing the entire fort for a mirror texture.
export function bastionSea(stone:T.Texture){
 const wakes=Array.from({length:3},()=>new T.Vector4())
 const uniforms={
  stone:{value:stone},clock:{value:0},terrain:{value:0},wakes:{value:wakes},horizon:{value:new T.Color()}
 }
 const mesh=new T.Mesh(new T.PlaneGeometry(1070,1070).rotateX(-Math.PI/2),new T.ShaderMaterial({
  uniforms,
  vertexShader:`
    varying vec3 world;
    void main(){
     world=(modelMatrix*vec4(position,1.)).xyz;
     gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    }`,
  fragmentShader:`
   varying vec3 world;
   uniform sampler2D stone;
   uniform float clock;
   uniform int terrain;
   uniform vec3 horizon;
   uniform vec4 wakes[3];
   float noiseAt(vec2 uv){return texture2D(stone,uv).g;}
   float h(vec2 p){
    vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    a+=dot(a,a.yzx+33.33);
    return fract((a.x+a.y)*a.z);
   }
   float swell(vec2 p){
    vec2 a=floor(p),b=smoothstep(vec2(0.),vec2(1.),fract(p)),s=vec2(1.,0.);
    return mix(mix(h(a),h(a+s),b.x),mix(h(a+s.yx),h(a+1.),b.x),b.y);
   }
   vec3 water(vec2 p,vec3 eye){
    vec2 uv=p*vec2(.021,.103);
    vec2 dr=vec2(.008,.024)*clock;
    vec2 a=vec2(noiseAt(uv+dr),noiseAt(uv.yx-dr*.85));
    vec2 b=vec2(noiseAt(uv.yx*2.36+dr*1.22),noiseAt(uv*2.36-dr*1.52));
    vec2 f=(a-.48)+.52*(b-.48);
    vec3 n=normalize(vec3(f.x*.53,1.,f.y*.69));
    vec3 beam=normalize(vec3(-.04,.54,-1.));
    float glare=max(dot(n,normalize(eye+beam)),.0001);
    vec3 sea=mix(vec3(.007,.057,.112),vec3(.058,.204,.284),clamp(.5+f.y*1.91,.0,1.));
    sea+=vec3(1.,.55,.22)*(.51*pow(glare,194.)+4.*pow(glare,1337.));
    sea*=.45+.55*smoothstep(2.,11.,length(max(abs(p)-vec2(19.,4.),vec2(0.))));
    for(int i=0;i<3;i++){
     vec4 hull=wakes[i];
     vec2 d=p-hull.xy;
     float back=-d.x*hull.z+d.y*hull.w;
     float side=abs(d.y*hull.z+d.x*hull.w);
     float width=abs(side-.18*(back+2.5));
     float wake=(1.-smoothstep(.02,.47,width))*smoothstep(-2.,-.8,back)*(1.-smoothstep(.3,7.,back));
     sea*=mix(.31,1.,smoothstep(.43,1.27,length(d*vec2(.26,.75))));
     sea+=vec3(.43,.66,.76)*wake*max(.0,.38+f.y*3.);
    }
    return sea;
   }
   vec3 valley(vec2 p){
    vec2 uv=p*.035;
    float detail=noiseAt(uv)+noiseAt(uv*3.7)*.45;
    vec2 drift=p+vec2(clock*.29,.0);
    float low=swell(p*.148),vein=swell(p*.32);
    float flow=.57*low+.30*vein+.13*swell(p*.69);
    if(terrain==4){
     float seam=abs(flow-.51+(detail-.69)*.091);
     float hot=exp(-seam*28.)*(.22+detail*detail)*(.84+.16*sin(clock+low*23.));
     return vec3(.094,.031,.052)*detail+vec3(1.,.156,.008)*hot+vec3(.44,.13,.012)*exp(-seam*8.);
    }
    float mist=swell(drift*.069)+swell(drift*.19)*.43+.162*vein+.145*detail;
    if(terrain==3){
     vec3 base=mix(vec3(.177,.254,.46),vec3(.778,.673,.815),smoothstep(.41,1.08,mist));
     return mix(base,vec3(1.,.91,.827),smoothstep(.78,1.27,mist));
    }
    float track=p.x-p.y*.18-3.*sin(p.y*.23)+2.*(vein-.5);
    float edge=abs(track)+(detail-.6)*2.;
    vec3 basin;
    if(terrain==2){
     vec3 canopy=mix(vec3(.008,.059,.027),vec3(.111,.284,.055),smoothstep(.27,.88,flow));
     vec3 stream=vec3(.038,.37,.323)*(.8+.7*vein);
     basin=mix(stream,canopy,smoothstep(1.3,1.95,edge));
    }else{
     vec3 heath=mix(vec3(.111,.053,.025),vec3(.386,.269,.092),smoothstep(.39,.79,flow));
     basin=mix(vec3(.513,.314,.182),heath,smoothstep(1.41,3.1,edge));
    }
    return basin*(.16+detail*.85)+vec3(.277,.264,.218)*smoothstep(.67,1.46,mist);
   }
   void main(){
    vec3 eye=normalize(cameraPosition-world);
    vec3 c=terrain==0?water(world.xz,eye):valley(world.xz);
    c=mix(c,horizon,smoothstep(64.,230.,distance(cameraPosition,world)));
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`
 }))
 mesh.name='Tide and valley floor'
 return {mesh,update(t:number,zone:Campaign,ships:T.Group[],horizon:T.Color){
  uniforms.horizon.value.copy(horizon)
  uniforms.clock.value=t
  uniforms.terrain.value=terrain[zone]
  if(zone==='coast')for(let i=0;i<wakes.length;i++){
   const {position,rotation}=ships[i]
   wakes[i].set(position.x,position.z,Math.cos(rotation.y),Math.sin(rotation.y))
  }
 }}
}
