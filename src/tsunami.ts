import * as T from 'three'
import type {Enemy} from './game'
import type {DepthUniforms} from './post'
import balance from './balance.json'

// A seamless tile. Red and green advect the surface, blue breaks up the
// whitewater and alpha contains the narrow walls of the individual bubbles.
function seaFoam(){
 const n=192, pixels=new Uint8Array(n*n*4)
 let seed=13473
 const random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 const lattice=Float32Array.from({length:n*n},random)
 const ease=(f:number)=>f*f*(3-2*f)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const at=(y*n+x)*4
  for(let k=0;k<2;k++){
   let sum=0
   for(let d=24;d>=1;d/=2){
    const size=Math.ceil(d)
    const u=(x+87*k)%n,v=(y+49*k)%n
    const i=u-u%size,j=v-v%size,p=(i+size)%n,q=(j+size)%n
    const a=ease((u-i)/size),b=ease((v-j)/size)
    sum+=Math.sqrt(d)*((1-b)*((1-a)*lattice[j*n+i]+a*lattice[j*n+p])+b*((1-a)*lattice[q*n+i]+a*lattice[q*n+p]))
   }
   pixels[at+k]=Math.min(255,sum*19)
  }
  pixels[at+2]=lattice[y*n+x]*255
  let nearest=5,second=5
  const px=x/12,py=y/12
  for(let i=Math.floor(px)-1;i<=Math.floor(px)+1;i++){
   for(let j=Math.floor(py)-1;j<=Math.floor(py)+1;j++){
    const k=((j+16)%16*16+(i+16)%16)*2
    const d=(px-i-lattice[k])**2+(py-j-lattice[k+1])**2
    if(d<nearest){second=nearest;nearest=d}
    else if(d<second)second=d
   }
  }
  pixels[at+3]=255*Math.exp(-13*(Math.sqrt(second)-Math.sqrt(nearest)))
 }
 const tex=new T.DataTexture(pixels,n,n)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.generateMipmaps=true
 tex.minFilter=T.LinearMipmapLinearFilter
 tex.magFilter=T.LinearFilter
 tex.needsUpdate=true
 return tex
}

const water=`
 uniform float clockTime,charge,rage,travel,surge,reach,eruption,swell,dying,opacity;
 uniform sampler2D foam;
 float sq(float n){return n*n;}
 float gust(float p){
  return .56*sin(p+clockTime*1.9)+.3*sin(p*3.21-clockTime*2.6)+.14*cos(p*7.4+clockTime*3.4);
 }
`

const depthFade=`
 uniform sampler2D uDepth;
 uniform vec2 uScreen;
 uniform float uNear,uFar,uHasDepth;
 float gap(){
  if(uHasDepth<.5)return 50.;
  float z=texture2D(uDepth,gl_FragCoord.xy/max(uScreen,vec2(1.))).r;
  return max(0.,uNear*uFar*(1./max(.0001,uFar-z*(uFar-uNear))-1./max(.0001,uFar-gl_FragCoord.z*(uFar-uNear))));
 }
`

// All surfaces are in the boss's horizontal frame. +Z points at the bastion.
// Both the rolling lips and their airborne foam use these same parametric paths.
const paths=`
 vec3 roller(float side,float u,float v){
  float lip=smoothstep(.62,1.,v);
  float x=2.*u-1.;
  float edge=1.-smoothstep(.75,1.,abs(x));
  float chop=gust(u*11.6+side*4.8+.73*v);
  float rip=gust(u*32.2+side*9.1+v*1.3);
  float profile=sin(2.02*v);
  if(side==0.){
   // The wave approaches in a shallow arc. Its middle stays below the sightline.
   float arc=reach-(reach-7.)*travel;
   float width=min(14.,arc*.89);
   float z=reach-arc+3.8*(1.-travel)-sq(x)*3.2+4.*(1.-v)*(1.-travel)+lip;
   float height=(3.95+2.42*smoothstep(.11,.82,abs(x))+.62*chop+.31*rip)*surge;
   return vec3(x*width+.42*chop*lip,-.36+edge*profile*height,z+chop*.86);
  }
  float crest=exp(-sq((u-.56-.066*chop)*3.32));
  float extent=side<0.?min(31.,reach*.53):36.;
  float speed=clockTime*(side<0.?1.84:1.13);
  float height=(4.6+1.1*side+1.32*sin(speed+side)+charge*6.2+rage*1.6+eruption*4.8);
  height*=edge*(.12+.89*crest)*(.98+.16*chop+.1*rip);
  // The last quarter of the water sheet folds in over the hollow barrel.
  float lateral=4.+u*extent+height*(.31*sin(v*3.29)-.31*lip)+.56*chop;
  float z=-4.6+8.*u+6.*sq(1.-v)+lip*3.7+1.48*chop+.52*rip;
  return vec3(side*lateral,-.36+height*profile,z);
 }
 vec3 boil(float u,float v){
  float a=u*6.2831853;
  vec2 axis=vec2(sin(a),cos(a));
  float r=1.2+v*17.4;
  float t=clockTime*2.4;
  float jets=.48*sin(9.*a+t)+.31*cos(15.*a-t*1.2)+.21*sin(27.*a+t);
  float ridges=sin(r*1.6-t*1.9+jets*1.65)+.46*cos(6.*a-r+t);
  float waterline=exp(-sq((r-7.2)*.18));
  float crown=exp(-sq((r-swell)*.51));
  float open=1.-.5*smoothstep(.52,1.,axis.y)*(1.-dying);
  float rise=eruption*crown*(5.7+jets*3.8)*open;
  float height=.24+waterline*(1.62+.85*jets+.71*ridges+.46*charge)+rise;
  return vec3(axis.x*(r+.63*jets+rise*.24),height,axis.y*(r+.48*jets+rise*.24));
 }
`

const surface=`
 varying vec2 shape;
 varying vec3 p;
 varying float side;
`
const crestFragment=water+depthFade+surface+`
 void main(){
  float u=shape.x,v=shape.y;
  vec2 coord=vec2(u*3.1,v*.78);
  float t=clockTime;
  vec2 flow=texture2D(foam,coord*.44+vec2(side*.05*t,-.13*t)).rg-.5;
  vec2 stream=coord+flow*.22+vec2(.065*t*side,-.32*t);
  vec4 body=texture2D(foam,stream);
  vec4 eddy=texture2D(foam,stream*vec2(2.36,1.56)+flow*.18+vec2(.02*t,.39*t));
  float froth=body.r*.65+eddy.g*.35-.49;
  float distanceToScene=gap();
  float barrel=.5+.5*sin(21.*v+body.r*2.6+flow.x*3.7);
  float wrap=smoothstep(.4,.83,v+.34*froth)*(1.-smoothstep(.86,1.,v));
  vec3 deep=vec3(.002,.035,.084);
  vec3 sea=mix(deep,vec3(.006,.23,.29),.44+.3*barrel+froth);
  vec3 light=vec3(.016,.58,.67)+charge*vec3(.018,.21,.26)+rage*vec3(.095,.014,.14);
  vec3 color=mix(sea,light,wrap*(.7+.44*barrel));
  float net=clamp(.88*eddy.a+.6*body.a,0.,1.);
  float lip=smoothstep(.68,.89,v+froth*.46+eddy.b*.07);
  float line=smoothstep(.48,1.,net+.82*froth);
  float breaking=1.-smoothstep(.0,.48,distanceToScene);
  float foamAmount=clamp(lip*(.6+.35*eddy.b)+line*(.32+.61*wrap)+.64*breaking,0.,1.);
  color=mix(color,vec3(.55,.84,.97)+vec3(.61,.49,.42)*body.b,foamAmount);
  color+=vec3(.07,.22,.29)*line*wrap;
  float fade=smoothstep(.0,.7,p.y)*smoothstep(.0,.17,distanceToScene);
  float edge=1.-smoothstep(.91,.995,v-abs(froth)*.36-.05*eddy.b);
  gl_FragColor=vec4(max(color,vec3(0.)),opacity*fade*edge*(.88+.11*lip));
  #include <colorspace_fragment>
 }`

const boilFragment=water+depthFade+surface+`
 void main(){
  float t=clockTime;
  vec2 flow=vec2(shape.x*6.-t*.32+shape.y*1.4,shape.y*1.41-t*.29);
  vec2 bend=texture2D(foam,flow*vec2(.5,.8)).gr-.5;
  vec4 a=texture2D(foam,flow+bend*.28);
  vec4 b=texture2D(foam,flow*vec2(2.,1.66)+bend*.28+vec2(t*.4,-t*.21));
  float z=gap();
  float height=smoothstep(.4,4.6,p.y);
  float crest=.4+height*.32+a.r*.6+b.g*.4+.63*a.a+.53*b.a;
  float rim=1.-smoothstep(.0,.48,z);
  float lace=smoothstep(1.23,1.67,crest+.29*rim);
  vec3 sea=mix(vec3(.003,.052,.113),vec3(.005,.32,.41),a.g*.6+height*.47);
  sea+=vec3(.014,.22,.24)*charge*height;
  vec3 col=mix(sea,vec3(.54,.82,1.)+vec3(.76,.59,.48)*a.b,lace);
  float fade=smoothstep(.0,.14,z)*smoothstep(.0,.21,shape.y)*(1.-smoothstep(.64,1.,shape.y));
  gl_FragColor=vec4(col,opacity*fade*(.71+.29*lace));
  #include <colorspace_fragment>
 }`

const sprayVertex=water+paths+`
 attribute vec4 launch;
 attribute float channel;
 varying vec2 st;
 varying vec3 mist;
 void main(){
  float u=launch.x;
  float seed=launch.y;
  float age=fract(launch.z+clockTime*(.76+seed*.82));
  float angle=launch.w*6.2831853;
  bool puff=seed>.81;
  bool base=channel>1.5;
  // Each emitter is welded to the crest, then spray separates on a ballistic arc.
  float spread=.4+launch.w;
  vec3 anchor;
  vec3 direction;
  if(base){
   float r=mix(.37+.12*cos(angle),clamp((swell-1.2)/17.4,.02,.94),eruption);
   anchor=boil(u,r);
   direction=vec3(sin(u*6.2831853),0.,cos(u*6.2831853));
  }else{
   anchor=roller(channel,u,.79+.07*sin(angle));
   direction=vec3(-.88*channel+.44*sin(angle),0.,.59+.42*cos(angle));
  }
  float severity=base?eruption:channel==0.?surge:charge;
  float lift=(.65+2.67*severity)*spread;
  if(abs(anchor.x)<4.5&&dying<.01)lift*=.45;
  float weight=smoothstep(.15,1.8,anchor.y);
  vec3 drift=direction*age*(.85+3.55*severity)*spread;
  drift.y=lift*age*(3.9-age*4.56);
  vec4 view=modelViewMatrix*vec4(anchor+drift,1.);
  float scale=puff?.76+.86*age:.037+.084*launch.w;
  scale*=.68+.44*severity;
  vec2 axis=vec2(direction.x,lift*(3.9-9.12*age));
  axis/=max(.001,length(axis));
  vec2 extent=position.xy*scale;
  extent.y*=puff?.82:1.4+1.35*launch.z;
  view.xy+=mat2(axis.y,-axis.x,axis.x,axis.y)*extent;
  st=position.xy;
  float fade=smoothstep(0.,.09,age)*(1.-smoothstep(.53,1.,age));
  mist=vec3(weight*fade,seed,launch.z);
  gl_Position=projectionMatrix*view;
 }`

const sprayFragment=water+depthFade+`
 varying vec2 st;
 varying vec3 mist;
 void main(){
  float d=dot(st,st);
  if(d>1.||mist.x<.001)discard;
  float a=mist.x*smoothstep(.0,.4,gap());
  vec3 col;
  if(mist.y>.81){
   vec4 grain=texture2D(foam,st*.29+vec2(mist.z,-clockTime*.16));
   a*=.46*smoothstep(.24,.74,grain.r+.25*grain.b)*(1.-smoothstep(.05,1.,d));
   col=vec3(.64,.84,.96);
  }else{
   a*=1.-smoothstep(.16,1.,d);
   col=vec3(.84,1.12,1.23)*(.74+.72*mist.z);
  }
  gl_FragColor=vec4(col,opacity*a);
  #include <colorspace_fragment>
 }`

function sprayGeometry(){
 const geometry=new T.InstancedBufferGeometry()
 geometry.setIndex([0,1,2,0,2,3])
 geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
 const count=1280
 const launch=new T.InstancedBufferAttribute(new Float32Array(count*4),4)
 const channel=new T.InstancedBufferAttribute(new Float32Array(count),1)
 let seed=63965
 const rand=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 for(let i=0;i<count;i++){
  launch.setXYZW(i,rand(),rand(),rand(),rand())
  channel.setX(i,i%4-1)
 }
 geometry.setAttribute('launch',launch)
 geometry.setAttribute('channel',channel)
 geometry.instanceCount=count
 return geometry
}

const smooth=T.MathUtils.smoothstep
export function createTsunami(root:T.Group,depth:DepthUniforms){
 const waves=new T.Group()
 waves.name='Tidal surge'
 waves.visible=false
 root.add(waves)
 const u={
  ...depth,foam:{value:seaFoam()},clockTime:{value:0},reach:{value:0},
  charge:{value:0},rage:{value:0},travel:{value:0},surge:{value:0},
  eruption:{value:0},swell:{value:0},dying:{value:0},opacity:{value:0}
 }
 const wallGrid=new T.PlaneGeometry(1,1,104,32)
 const crownGrid=new T.PlaneGeometry(1,1,128,32)
 const jets=sprayGeometry()
 function batch(name:string,grid:T.BufferGeometry,vertexShader:string,fragmentShader:string,order:number,direction=0){
  const mesh=new T.Mesh(grid,new T.ShaderMaterial({
   uniforms:{...u,direction:{value:direction}},vertexShader,fragmentShader,
   transparent:true,side:T.DoubleSide,forceSinglePass:true,depthWrite:false
  }))
  mesh.name=name;mesh.renderOrder=order;mesh.frustumCulled=false
  waves.add(mesh)
  return mesh
 }
 const vertex=water+paths+surface+`
  uniform float direction;
  void main(){
   shape=uv;side=direction;
   p=side>1.5?boil(uv.x,uv.y):roller(side,uv.x,uv.y);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }`
 const left=batch('Port breaker',wallGrid,vertex,crestFragment,1,-1)
 const right=batch('Starboard breaker',wallGrid,vertex,crestFragment,1,1)
 const whirl=batch('Breaching crown',crownGrid,vertex,boilFragment,2,2)
 const front=batch('Tsunami',wallGrid,vertex,crestFragment,3)
 const spray=batch('Salt spray',jets,sprayVertex,sprayFragment,4)
 function update(e:Enemy|undefined,death:number,reduced:boolean){
  if(!e||reduced||death>=1){waves.visible=false;return}
  waves.visible=true
  const age=e.age
  const b=balance.boss
  const remain=e.attack
  const since=e.lastSurge===undefined?Infinity:age-e.lastSurge
  // Build during the warning, draw down just before contact, wash back at reset.
  const warning=e.critical?1-smooth(remain,.94,b.warning):0
  const draw=1-smooth(remain,.21,1.16)
  const recede=1-smooth(since,.0,.65)
  u.charge.value=(warning||recede)*(1-smooth(death,.0,.18))
  u.rage.value=e.phase===2?1:0
  u.reach.value=Math.hypot(e.x,e.z)
  u.travel.value=recede>0?1:draw
  const crash=e.critical?smooth(1.29-remain,0,.34)*(1-.14*(1-smooth(remain,.06,.15))):recede
  u.surge.value=crash*(1-smooth(death,0,.19))
  front.visible=u.surge.value>.001
  u.clockTime.value=age+death*2.55
  u.dying.value=death
  const intro=smooth(age,.12,.75)*(1-smooth(age,.85,1.82))
  const plunge=smooth(death,.2,.43)*(1-smooth(death,.45,.88))
  u.eruption.value=death>0?plunge:intro
  u.swell.value=death>0?3.4+13.*smooth(death,.18,.84):2.8+12.*smooth(age,.02,1.84)
  u.opacity.value=smooth(age,0,.42)*(1-smooth(death,.74,1.))
  waves.position.set(e.x,0,e.z)
  waves.rotation.y=Math.atan2(-e.x,-e.z)
 }
 function dispose(){
  waves.removeFromParent()
  wallGrid.dispose();crownGrid.dispose();jets.dispose()
  left.material.dispose();right.material.dispose();whirl.material.dispose()
  front.material.dispose();spray.material.dispose()
  u.foam.value.dispose()
 }
 return {update,dispose}
}
