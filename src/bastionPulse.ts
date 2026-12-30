import * as T from 'three'
import type {Art} from './command'
import type {DefencePost} from './arrayFx'
import {wingTurn} from './rampart'

const {sin,cos,PI}=Math
const hues:Record<Art,T.Color>={
 arrow:new T.Color(0x4effa2),thunder:new T.Color(0xc674ff),
 flame:new T.Color(0xff651c),ice:new T.Color(0x63eaff),
 ward:new T.Color(0xffc055),blades:new T.Color(0x58bcff),lotus:new T.Color(0x42ffac)
}
const pearl=new T.Color(0xfff6db)
const depthFade=`
 uniform sampler2D uDepth;
 uniform vec2 uScreen;
 uniform float uHasDepth,uNear,uFar;
 float depthAt(float z){return uNear*uFar/max(.0001,uFar-z*(uFar-uNear));}
 float visibility(){
  if(uHasDepth<.5)return 1.;
  float z=texture2D(uDepth,gl_FragCoord.xy/max(uScreen,vec2(1.))).r;
  return smoothstep(0.,.075,depthAt(z)-depthAt(gl_FragCoord.z));
 }`

// The floor rune follows the actual stone octagon. Broken strokes in the
// corners light up in opposing pairs, staying clear of the central stair.
const seal=`
 float ink(float d,float feather){return 1.-smoothstep(.006,.006+feather,abs(d));}
 void main(){
  float sector=atan(p.y,p.x+1.e-6)*1.27323954;
  float angle=fract(sector+.5)-.5;
  float x=abs(angle);
  float r=length(p)*cos(angle*.785398)/.92387953;
  float aa=clamp(fwidth(r),.007,.026);
  float stroke=ink(r-.962,aa)+.73*ink(r-.754,aa);
  float lozenge=ink(abs(r-.857)+x*.57-.069,aa);
  float bars=ink(abs(r-.857)-.038,aa)*step(.158,x)*step(x,.365);
  float mark=ink(x-.42,aa)*step(abs(r-.855),.056);
  float wash=max(0.,1.-abs(r-.861)*7.4);
  float power=.6+.4*cos(3.141593*sector+age*5.);
  vec3 c=lightTint*(.44*wash+stroke*.92+(bars+mark+lozenge)*power);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
 }`

// Billboards sit on the casting socket, slightly forward of an opaque gem
// so an embedded light still has a visible core. Clip against the real scene.
const glint=`
 void main(){
  vec2 q=abs(p);
  float r=length(p);
  float ray=exp(-37.*min(q.x,q.y))*(1.-smoothstep(.04,.94,r));
  float core=exp(-r*r*54.);
  float halo=exp(-6.1*r)*(1.-smoothstep(.64,1.,r));
  float gain=.47*ray+1.22*core+.61*halo;
  vec3 c=lightTint*gain+vec3(.38*core*max(lightTint.g,lightTint.r));
  gl_FragColor=vec4(c,visibility());
  #include <colorspace_fragment>
 }`

export function bastionPulse(scene:T.Scene,post?:DefencePost){
 const layer=post?.root??scene
 const color=new T.Color(),item=new T.Object3D()
 function batch(name:string,geometry:T.BufferGeometry,material:T.Material,count:number){
  const mesh=new T.InstancedMesh(geometry,material,count)
  mesh.name=name
  mesh.count=0
  mesh.visible=mesh.frustumCulled=false
  mesh.setColorAt(0,color)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.instanceColor!.setUsage(T.DynamicDrawUsage)
  // Only the billboard samples the post depth. Solid stone, pillars and
  // the weapon itself must still occlude the ring and individual sparks.
  if(name==='casting-glints')layer.add(mesh)
  else scene.add(mesh)
  return mesh
 }
 function groundOrFlash(floor:boolean){
  const material=new T.ShaderMaterial({
   uniforms:floor||!post?{}:{...post.depth},
   transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,
   vertexShader:`
    varying vec3 lightTint;
    varying vec2 p;
    varying float age;
    attribute float life;
    void main(){
     p=position.xy;
     lightTint=instanceColor;
     age=life;
     vec4 point=modelViewMatrix*instanceMatrix[3];
     ${floor?'point=modelViewMatrix*instanceMatrix*vec4(position,1.);':`
      float radius=instanceMatrix[0].x;
      point.xy+=position.xy*radius;
      point.z+=.36*radius;`}
     gl_Position=projectionMatrix*point;
    }`,
   fragmentShader:`
    varying vec2 p;
    varying float age;
    varying vec3 lightTint;
    ${!floor&&post?depthFade:'float visibility(){return 1.;}'}
    ${floor?seal:glint}`
  })
  const geo=floor?new T.RingGeometry(.72,1,8,1,PI/8):new T.PlaneGeometry(2,2)
  const life=new T.InstancedBufferAttribute(new Float32Array(4),1).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('life',life)
  const mesh=batch(floor?'plinth-sigils':'casting-glints',geo,material,4)
  return {mesh,life}
 }
 const seals=groundOrFlash(true),flashes=groundOrFlash(false)
 const sparks=batch('casting-shards',new T.OctahedronGeometry(1),new T.MeshBasicMaterial({
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false
 }),4*16)
 const batches=[seals.mesh,flashes.mesh,sparks]
 function add(mesh:T.InstancedMesh){
  item.updateMatrix()
  mesh.setMatrixAt(mesh.count,item.matrix)
  mesh.setColorAt(mesh.count++,color)
 }
 function emit(art:Art,origin:T.Vector3,source:T.Vector3,scale:number,age:number,low:boolean){
  const ward=art==='ward'||art==='lotus'||art==='blades'
  const duration=ward?1.4:.73
  if(!(age>=0&&age<duration)||seals.mesh.count>=4)return
  const tint=hues[art],t=age/duration,tail=1-t
  const key=ward?.22:.082
  const attack=T.MathUtils.smoothstep(age,0,key)
  const flash=(.28+.72*attack)*(1-T.MathUtils.smoothstep(age,key,ward?.87:.32))
  const energy=sin(t*PI)
  const sign=origin.x<0?1:-1
  item.position.copy(origin)
  item.position.y+=.068*scale
  item.scale.setScalar(2.83*scale)
  item.rotation.set(-PI/2,sign*wingTurn,0,'YXZ')
  color.copy(tint).multiplyScalar((.46*tail+energy)*.91)
  seals.life.setX(seals.mesh.count,t)
  add(seals.mesh)
  if(flash>.005){
   item.position.copy(source)
   item.rotation.set(0,0,0)
   item.scale.setScalar((.72+attack*.48+energy*.23)*scale)
   color.copy(tint).lerp(pearl,.071).multiplyScalar(1.45*flash)
   flashes.life.setX(flashes.mesh.count,t)
   add(flashes.mesh)
  }
  // Armor emits a falling gilded curtain, lotus lifts motes off the inlay,
  // sword sparks open in two fans. Weapon splinters recoil from the muzzle.
  const count=low?6:art==='blades'?12:16
  const height=source.y-origin.y
  for(let i=0;i<count;i++){
   const a=i*2.399963+sign*.4
   const delay=.13*(i%4)/3
   const u=(t-delay)/(1-delay)
   if(u<=0||u>=1)continue
   const swell=sin(u*PI),reach=1-(1-u)**3
   let width=.044,length=.18
   item.rotation.set(0,0,0)
   if(art==='ward'||art==='lotus'){
    const heal=art==='lotus'
    const h=heal?u:1-u
    const d=(2.48-1.75*h*h)*scale
    const spin=a+u*(heal?1.08:-.38)
    item.position.set(origin.x+d*cos(spin),origin.y+h*height,origin.z+d*sin(spin))
    length=heal?.125:.27
    item.rotation.z=(heal?-.32:.24)*cos(spin)
   }else if(art==='blades'){
    const fan=(i%2===0?1:-1)*(.21+.81*i/count)
    item.position.copy(source)
    item.position.y+=reach*2.2*scale*cos(fan)
    item.position.z+=reach*2.2*scale*sin(fan)
    item.rotation.x=fan
    length=.234
   }else{
    const distance=reach*scale*(.66+.66*(i%5)/4)
    item.position.copy(source)
    item.position.x+=distance*cos(a)
    item.position.z+=distance*sin(a)
    item.position.y+=scale*(swell*(.36+(i%3)*.23)-u*u*.81)
    if(art==='arrow')item.position.z+=.49*distance
    if(art==='flame'){item.position.y+=scale*u*1.72;length=.107}
    if(art==='thunder'){width=.036;length=.25}
    if(art==='ice'){width=.075;length=.142}
    item.rotation.set(sin(a)*1.13,0,-cos(a)*.98)
   }
   const size=(.31+.69*swell)*scale
   item.scale.set(width*size,length*size,width*size)
   color.copy(tint).lerp(pearl,i%3===0?.39:.065).multiplyScalar(swell*1.86)
   add(sparks)
  }
 }
 return {
  begin(){for(const mesh of batches){mesh.count=0;mesh.visible=false}},
  emit,
  end(){
   for(const mesh of batches)if(mesh.count){
    mesh.visible=true
    mesh.instanceMatrix.needsUpdate=mesh.instanceColor!.needsUpdate=true
   }
   if(seals.mesh.count)seals.life.needsUpdate=true
   if(flashes.mesh.count)flashes.life.needsUpdate=true
  },
  dispose(){
   for(const mesh of batches){
    mesh.removeFromParent()
    mesh.geometry.dispose()
    mesh.material.dispose()
    mesh.dispose()
   }
  }
 }
}
