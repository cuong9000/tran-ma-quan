import * as T from 'three'
import {heart} from './longvuong'
import type {Enemy} from './game'
import balance from './balance.json'

// One pool of view-facing glints. Sample the actual rig after pose(), so the
// wind-up converges on the mouth and the core shatters from its last position.
export function dragonAura(root:T.Group){
 const mesh=new T.InstancedMesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  depthWrite:false,transparent:true,blending:T.AdditiveBlending,
  vertexShader:`
   varying vec3 tint;
   varying vec2 p;
   void main(){
    vec4 center=modelViewMatrix*instanceMatrix[3];
    center.xy+=mat2(instanceMatrix)*position.xy;
    gl_Position=projectionMatrix*center;
    p=position.xy;tint=instanceColor;
   }`,
  fragmentShader:`
   varying vec3 tint;
   varying vec2 p;
   void main(){
    float r=dot(p,p);
    float ray=exp(-49.*abs(p.x*p.y))*(1.-smoothstep(.015,.36,r));
    float halo=.36*exp(-4.6*r)+.56*exp(-24.*r)+.43*ray*ray;
    gl_FragColor=vec4(tint,halo*(1.-smoothstep(.7,1.,r)));
    #include <colorspace_fragment>
   }`
 }),144)
 const mouth=new T.Vector3(),core=new T.Vector3(),pos=new T.Vector3(),tint=new T.Color()
 const obj=new T.Object3D(),smooth=T.MathUtils.smoothstep
 mesh.name='Dragon sparks'
 mesh.setColorAt(0,tint)
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 mesh.instanceColor!.setUsage(T.DynamicDrawUsage)
 mesh.visible=mesh.frustumCulled=false
 mesh.renderOrder=9
 root.add(mesh)
 function put(p:T.Vector3,r:number,h:number,angle:number,c:number,k:number){
  obj.position.copy(p)
  obj.scale.set(r,h,1)
  obj.rotation.z=angle
  obj.updateMatrix()
  mesh.setMatrixAt(mesh.count,obj.matrix)
  mesh.setColorAt(mesh.count++,tint.setHex(c).multiplyScalar(k))
 }
 function update(e:Enemy|undefined,body:T.Group|undefined,death:number,reduced:boolean){
  mesh.count=0
  mesh.visible=false
  if(!e||reduced)return
  const t=e.age,rage=e.phase===2
  const light=rage?0xff5820:0x47caff
  const wind=1-smooth(e.attack,0,balance.boss.warning)
  if(!death&&body){
   body.getObjectByName('breath')!.getWorldPosition(mouth)
   body.localToWorld(core.copy(heart))
   core.y+=.04
   core.addScaledVector(pos.set(-e.x,0,-e.z).normalize(),1.36)
   if(e.weak){
    put(core,3.92,3.92,.2*t,0xff8523,.55+.18*Math.sin(t*7))
    put(core,5.7,1.25,.13,0xffda6c,.52)
   }
   if(wind||rage){
    put(mouth,2.6,2.1,.1,light,.62+wind*1.4)
    put(mouth,2.1,.84,.16,0xd5ffff,.43+wind*.58)
    for(let i=0;i<29;i++){
     const u=(t*.91+i*.61)%1,angle=i*2.4+u*1.2,r=(1-u)*(2.9+(i%6)*.47)
     pos.set(r*Math.cos(angle),r*Math.sin(angle),r*.55).add(mouth)
     put(pos,.19,.28,angle,light,wind*2.2*Math.sin(Math.PI*u))
    }
   }
  }else if(death>0){
   const flash=1-smooth(death,.054,.29)
   put(core,11,9,.23,0xffb038,1.75*flash)
   put(core,21,2.1,-.12,0xffec9c,1.97*flash)
   for(let i=0;i<107;i++){
    const a=i*2.39996
    const u=Math.max(0,death-i%9*.012)
    const blast=1-Math.exp(-6.7*u)
    const r=blast*(3+.95*(i%11))
    const k=(1-smooth(u,.22,.64+.03*(i%9)))*smooth(u,0,.055)
    pos.set(r*Math.sin(a),r*Math.cos(a)+u*18-14*u*u,r*Math.sin(2.41*a)).add(core)
    put(pos,.29+.14*Math.sin(a),.32+flash*1.4,-a,i%4?0xffb125:0x85f7ff,3.1*k)
   }
  }
  mesh.visible=mesh.count>0
  if(mesh.visible)mesh.instanceMatrix.needsUpdate=mesh.instanceColor!.needsUpdate=true
 }
 function dispose(){
  mesh.removeFromParent()
  mesh.geometry.dispose();mesh.material.dispose();mesh.dispose()
 }
 return {update,dispose}
}
