import * as T from 'three'
import type {Enemy} from './game'
import {shipYaw} from './bay'

// The centre, width and tint are supplied per particle. Use the simulation's
// age so freezing, pausing and replaying keep each trail glued to its emitter.
export function spindrift(scene:T.Scene){
 const max=900
 const geo=new T.PlaneGeometry()
 const shape=new T.InstancedBufferAttribute(new Float32Array(max*4),4)
 geo.setAttribute('shape',shape)
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:`
   attribute vec4 shape;
   varying vec2 tex;
   varying vec4 style;
   void main(){
    style=shape;tex=position.xy*2.;
    vec4 center=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
    center.xy+=position.xy*shape.xy;
    gl_Position=projectionMatrix*center;
   }`,
  fragmentShader:`
   varying vec2 tex;
   varying vec4 style;
   float hash(vec2 p){
    vec3 a=fract(p.xyx*vec3(.107,.133,.117));
    a+=dot(a,a.yzx+31.32);
    return fract((a.x+a.y)*a.z);
   }
   float cloud(vec2 p){
    vec2 q=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(q),hash(q+vec2(1,0)),f.x),
     mix(hash(q+vec2(0,1)),hash(q+1.),f.x),f.y);
   }
   void main(){
    float n=cloud(tex*3.)*.63+cloud(tex*12.)*.37;
    float mask=1.-smoothstep(.02,1.,dot(tex,tex));
    float foam=smoothstep(.22,.72,n)*mask;
    vec3 tint=mix(vec3(1.,.78,.57),vec3(.85,.96,1.),style.w);
    gl_FragColor=vec4(tint,.98*style.z*foam);
   }`
 })
 const mesh=new T.InstancedMesh(geo,mat,max)
 mesh.frustumCulled=false;mesh.renderOrder=2
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 scene.add(mesh)
 const transform=new T.Matrix4()
 function puff(x:number,y:number,z:number,w:number,h:number,opacity:number,white=1){
  const i=mesh.count
  if(i>=max)return
  mesh.setMatrixAt(i,transform.makeTranslation(x,y,z))
  shape.setXYZW(i,w,h,opacity,white)
  mesh.count++
 }
 return (enemies:Enemy[],reduced:boolean)=>{
  mesh.count=0
  if(reduced)return
  for(const e of enemies){
   if(e.hidden||e.frozen)continue
   if(e.id==='cavalry'&&e.z < -12){
    const phase=e.age*1.54+Math.max(0,e.age-8.25)*.66
    for(let i=0;i<24;i++){
     const u=(phase*.47+i*.171)%1
     const x=(i%2===0?-1:1)*(.26+u*(.6+.46*Math.cos(i*31)))
     const z=u*3.9
     const w=.42+u*2.45
     puff(e.x+x-.4*z,1.12+u*(.73+.45*Math.sin(52*i)),e.z-z+.6,w,w*.8,.69*(1-u),0)
    }
   }else if(e.id==='light_warship'||e.id==='transport_ship'){
    const yaw=shipYaw(e),sin=Math.sin(yaw),cos=Math.cos(yaw)
    const stopped=e.z>=(e.id==='light_warship'?-23:-16)
    const scale=stopped?.38:1
    for(let i=0;i<140;i++){
     const u=(e.age*(.91+.15*Math.cos(i*29))+i*.618)%1
     const side=i%2?1:-1
     const spread=Math.sin(i*45.1)
     const z=5.7-6*u+spread*.85
     const x=side*(.33+3.6*u+.6*Math.sin(i*48)*u)
     const y=scale*(4*u*(1-u)*(.64+.52*Math.sin(i*11)))
     const width=(i<95?1.03:.16)*(.6+.35*spread)
     puff(e.x+sin*z+cos*x,y,e.z+cos*z-sin*x,width,width*1.42,Math.sin(Math.PI*u))
    }
   }
  }
  mesh.instanceMatrix.needsUpdate=shape.needsUpdate=true
 }
}
