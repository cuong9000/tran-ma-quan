import * as T from 'three'
import type {Weather} from './bay'
import type {Campaign} from './campaigns'
import type {Game} from './game'

const colors={
 grove:{fog:0x8955b6,sun:0xe8baff,rim:0xff6fa0},
 heaven:{fog:0x867ac6,sun:0xffb79d,rim:0x69eeff},
 abyss:{fog:0x7e316e,sun:0xffb3b5,rim:0xff3276}
}

// Rain is drawn as short lines in the world, occluded by the fleet, bridge
// and islands. Pack the second endpoint as a negative depth in local space.
function squall(front:T.IUniform<T.Vector4>){
 const points=new Float32Array(1500*6)
 let seed=473
 const random=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
 for(let i=0;i<points.length;i+=6){
  const x=(random()-.5)*104,y=random()*52,z=10+random()*48
  points[i]=points[i+3]=x
  points[i+1]=points[i+4]=y
  points[i+2]=z
  points[i+5]=-z
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.BufferAttribute(points,3))
 const drops=new T.LineSegments(geometry,new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{front},
  vertexShader:`uniform vec4 front;
   varying float alpha;
   void main(){
    float speed=14.+5.*sin(position.x);
    float height=mod(position.y-speed*front.w,52.);
    float tip=step(0.,position.z);
    float slope=.24+.09*front.y;
    vec3 p=vec3(position.x+slope*(height-14.),height,-abs(position.z));
    alpha=(.08*front.x+.16*front.y+.11*front.z)*(.23+.77*tip)
          *smoothstep(1.,7.,height)*(1.-smoothstep(28.,49.,height));
    p.xy-=vec2(slope,1.)*(tip*(.34+.008*abs(position.z)));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`varying float alpha;
   void main(){gl_FragColor=vec4(.53,.78,1.,alpha);}`
 }))
 drops.frustumCulled=false
 return drops
}

type WeatherState=Pick<Game,'campaign'|'wave'|'state'|'unified'>
// XYZ are the three camp milestones, W is a pausable local clock. All
// regional shaders share one uniform. Legacy modes always receive zero.
export function regionWeather(coast:T.Group){
 const front={value:new T.Vector4(0,0,0,0)}
 const stage=front.value
 const bay:Weather={storm:0,flare:0,rage:0}
 const source=new T.Color()
 let sector:Exclude<Campaign,'mountain'>|undefined
 let previous=0,after=0
 let rain:ReturnType<typeof squall>|undefined
 function update(seconds:number,reduced:boolean,weather:Weather,game?:WeatherState){
  if(rain)rain.visible=false
  if(!game?.unified||game.campaign==='mountain'||game.state==='menu'||game.state==='preparation'){
   stage.set(0,0,0,0)
   sector=undefined
   after=0
   return weather
  }
  const same=sector===game.campaign
  const dt=same?Math.max(0,seconds-previous):0
  sector=game.campaign
  previous=seconds
  const won=game.state==='victory'
  after=won?Math.min(6,after+dt):0
  const weight=won?(reduced?0:1-T.MathUtils.smoothstep(after,0,6)):1
  stage.x=game.wave>=4?weight:0
  stage.y=game.wave>=7?weight:0
  stage.z=game.wave===10?weight:0
  if(!same)stage.w=0
  if(!reduced&&(game.state==='combat'||won))stage.w+=dt
  if(sector!=='coast')return weather
  if(stage.x&&!reduced){
   if(!rain){rain=squall(front);coast.add(rain)}
   rain.visible=true
  }
  // Preserve the dragon's combat cues without changing the caller's weather.
  bay.storm=.30*stage.x+.43*stage.y+.27*stage.z
  bay.flare=won||reduced?0:weather.flare
  bay.rage=won?0:weather.rage
  return bay
 }
 // Apply after each world's base light reset so tint never compounds.
 function tint(fog:T.FogExp2,sun:T.DirectionalLight,rim:T.DirectionalLight){
  if(!sector||sector==='coast'||!stage.x)return
  const tint=colors[sector]
  const strength=.33*stage.x+.34*stage.y+.33*stage.z
  fog.color.lerp(source.setHex(tint.fog),strength*.83)
  sun.color.lerp(source.setHex(tint.sun),strength*.82)
  rim.color.lerp(source.setHex(tint.rim),strength)
  rim.intensity+=strength*.71
  sun.intensity-=strength*.32
 }
 return {front,update,tint}
}
