import * as T from 'three'
import type {Campaign} from './campaigns'
import type {Game} from './game'

const fronts={
 mountain:['snow','fog','storm'],coast:['rain','storm','fog'],grove:['fog','rain','storm'],
 heaven:['snow','fog','snow'],abyss:['storm','rain','fog']
} as const
const smooth=T.MathUtils.smoothstep
export function skyState(zone:Campaign,seconds:number,reduced=false){
 const t=seconds%112
 const phase=t<28||t>=105?'day':t<49?'sunset':t<84?'night':'dawn'
 const night=smooth(t,37,55)-smooth(t,80,100)
 const amber=smooth(t,21,37)-smooth(t,37,53)+smooth(t,79,94)-smooth(t,94,107)
 const index=t<10||t>=86?-1:t<29?0:t<51?1:2
 const condition=index<0?'clear':fronts[zone][Math.max(0,index)]
 const intensity=index<0?0:smooth(t,[10,29,51][index],[16,35,58][index])-
  smooth(t,[24,46,78][index],[29,51,86][index])
 const age=index<0?0:(t-[18,38,64][index]+60)%10
 const flash=condition==='storm'&&!reduced?intensity*(1-smooth(Math.min(age,10-age),.05,.46)):0
 return {phase,condition,intensity,night,amber,flash,t}
}

// Project the sky at a fixed depth behind nearby units, independent of the
// regional skydomes. The light path and stars are stable when turning.
export function dayWeather(scene:T.Scene,camera:T.PerspectiveCamera){
 const lights=scene.children.filter((l):l is T.DirectionalLight=>l instanceof T.DirectionalLight)
 const hemi=scene.children.find((l):l is T.HemisphereLight=>l instanceof T.HemisphereLight)!
 const fog=scene.fog as T.FogExp2
 const tint=new T.Color(),nightColor=new T.Color(0x53669d),dusk=new T.Color(0xff9b67)
 const env={value:new T.Vector4()},climate={value:new T.Vector4()},disc={value:0}
 const sky=new T.Mesh(new T.SphereGeometry(72,40,24),new T.ShaderMaterial({
  side:T.BackSide,transparent:true,depthWrite:false,uniforms:{env,climate,disc},
  vertexShader:`varying vec3 dir;
   void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 dir;
   uniform vec4 env,climate;
   uniform float disc;
   float hash(vec2 p){return fract(sin(dot(p,vec2(93.1,17.3)))*2753.41);}
   void main(){
    vec3 d=normalize(dir);
    float night=env.x,amber=env.y,haze=env.z,flash=env.w;
    float horizon=1.-smoothstep(-.12,.39,d.y);
    vec2 p=d.xy/max(.2,abs(d.z));
    vec2 star=p*73.;
    float stars=step(.981,hash(floor(star)))*(1.-smoothstep(.015,.14,length(fract(star)-.5)));
    vec3 col=mix(vec3(.009,.028,.094),vec3(.075,.107,.21),horizon);
    col=mix(col,mix(vec3(.54,.21,.26),vec3(1.,.48,.19),horizon),amber);
    col+=stars*night*smoothstep(.05,.36,d.y);
    // Align with the sun in son-mon-dusk, using the same coordinates as
    // siegeSky. Keep the hand-painted moon and eclipse on other skydomes.
    vec2 centre=disc>1.5?vec2(-.308,.124):vec2(.64-.41*climate.x,.1+night*.105);
    float r=length(p-centre);
    float disk=(1.-smoothstep(.048,.051,r))*max(night,amber)*step(.5,disc);
    float crescent=1.-night*(1.-smoothstep(.04,.042,length(p-centre-vec2(.016,.01))));
    col+=mix(vec3(1.,.66,.21),vec3(.8,.94,1.),night)*(disk*crescent+.28*exp(-r*13.));
    float a=clamp(.76*night+.42*amber,0.,.82);
    a+=disk*(1.-a)*max(night,amber);
    float veil=haze*horizon;
    col=mix(col,vec3(.44,.55,.7),veil);
    a+=veil*(1.-a)*.55;
    float y=p.y*22.;
    float stem=.46-.25*p.y+.06*mix(hash(vec2(floor(y),8.)),hash(vec2(floor(y)+1.,8.)),fract(y));
    float fork=abs(p.x-stem+max(0.,.37-p.y)*.49);
    float bolt=min(abs(p.x-stem),fork+.001);
    float light=flash*smoothstep(.0,.17,p.y);
    col+=vec3(.47,.68,1.)*light*(.55+exp(-bolt*52.)+2.*exp(-bolt*410.));
    gl_FragColor=vec4(col,min(1.,a+light*.58)*smoothstep(-.085,.11,d.y));
    #include <colorspace_fragment>
   }`
 }))
 sky.renderOrder=-1
 let seed=879
 const rnd=()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296
 const seeds=Float32Array.from({length:2400*3},rnd)
 const points=new T.BufferGeometry()
 points.setAttribute('position',new T.BufferAttribute(seeds,3))
 const particles=new T.Points(points,new T.ShaderMaterial({
  uniforms:{climate},transparent:true,depthWrite:false,
  vertexShader:`uniform vec4 climate;varying float alpha;
   void main(){
    float snow=climate.z,t=climate.y;
    float h=fract(position.y-t*mix(.61,.065,snow)*(.8+position.x*.5));
    vec3 p=vec3((position.x-.5)*80.,h*38.-4.,-position.z*38.-2.);
    p.x+=snow*1.1*sin(1.24*t+position.y*68.)+(h-.5)*mix(9.,3.,snow);
    vec4 v=modelViewMatrix*vec4(p,1.);
    alpha=climate.w*smoothstep(.1,.3,h)*(1.-smoothstep(.87,1.,h));
    gl_PointSize=clamp(mix(280.,63.,snow)/max(1.,-v.z),2.,mix(24.,6.,snow));
    gl_Position=projectionMatrix*v;
   }`,
  fragmentShader:`uniform vec4 climate;varying float alpha;
   void main(){
    vec2 q=gl_PointCoord-.5;
    float flake=1.-smoothstep(.16,.5,length(q));
    float drop=(1.-smoothstep(.008,.075,abs(q.x+q.y*.23)))*(.5+q.y);
    gl_FragColor=vec4(.78,.89,1.,alpha*mix(drop*.58,flake*.82,climate.z));
   }`
 }))
 particles.frustumCulled=false
 scene.add(sky,particles)
 sky.visible=particles.visible=false
 let state=skyState('mountain',0)
 return {
  get state(){return state},
  update(game:Game,clear:boolean,reduced:boolean,low:boolean){
   sky.visible=particles.visible=false
   if(!game.unified||clear){state=skyState(game.campaign,0);return}
   state=skyState(game.campaign,game.run.seconds,reduced)
   const {condition,night,flash,amber,intensity,t}=state
   const haze=condition==='fog'?intensity:0
   const storm=condition==='storm'?intensity:0
   // Called after animateWorld has restored base lighting for this region.
   fog.color.lerp(nightColor,night*.72).lerp(dusk,amber*.47).lerp(tint.setHex(0x9cbbce),haze*.6)
   fog.density+=.006*haze+.0017*storm
   for(const sun of lights){
    sun.color.lerp(tint.setHex(0x94baff),night*.83).lerp(dusk,amber*.57)
    sun.intensity*=1-.58*night-.1*amber-.13*storm+flash*.54
   }
   hemi.intensity*=1-.26*night+flash*.31
   scene.environmentIntensity*=1-.42*night
   env.value.set(night,amber,haze,flash)
   disc.value=game.mountain?(game.wave===10?0:2):game.beach?1:0
   climate.value.set(reduced?.48:t/112,reduced?0:game.run.seconds,Number(condition==='snow'),intensity)
   sky.position.copy(camera.position)
   sky.visible=night+amber+haze+flash>.001
   particles.visible=!reduced&&intensity>.001&&condition!=='fog'&&!(game.beach&&game.wave>=4)
   points.setDrawRange(0,low?800:2400)
  },
  dispose(){
   for(const o of [sky,particles]){o.removeFromParent();o.geometry.dispose();o.material.dispose()}
  }
 }
}
