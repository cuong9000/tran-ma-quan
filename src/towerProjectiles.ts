import * as T from 'three'
import type {Tower} from './command'
import type {DefencePost} from './arrayFx'
import {Finish,gold,pale,bronze,ebony,polar,sin,cos,tau,type Pt} from './towerCrownKit'

// All four solid silhouettes have their leading point at local y=0.
// Keep the fletching and crossguard large enough to read across the pass.
function arrow(){
 const f=new Finish()
 f.rod([0,-3.63,0],[0,-.55,0],.073,0xb26327,.086,8)
 for(const y of [-3.65,-2.79,-.96,-.8])f.drum(y,.103,.094,gold,.099,8)
 for(let j=0;j<4;j++){
  const a=j*tau/4,b=(j+1)*tau/4
  const tip:Pt=[0,0,0],mid=polar(.31,-.81,a),ridge=polar(.139,-.612,a+tau/8)
  f.tri(tip,mid,ridge,0x3effb1,1.9,.46,1)
  f.tri(tip,ridge,polar(.31,-.81,b),0x0aa581,1.86,.83,.44)
  f.rod(mid,tip,.026,0xd4ffcc,.008,4)
  f.tri(mid,ridge,[0,-.8,0],bronze)
  f.tri(ridge,polar(.31,-.81,b),[0,-.8,0],gold)
  f.quad(polar(.057,-2.81,a),polar(.225,-3.18,a),polar(.255,-3.7,a),polar(.057,-3.51,a),
   j%2?0x43d9a2:0xfff0c8,1.22,.68)
  f.rod(polar(.208,-3.22,a),polar(.25,-3.67,a),.019,pale,.008,3)
 }
 return f
}

function sword(){
 const f=new Finish()
 for(const side of [-1,1]){
  for(const face of [-1,1]){
   const tip:Pt=[0,0,0],ridge:Pt=[0,-2.69,.112*face]
   const edge:Pt=[.254*side,-2.69,0],bevel:Pt=[.155*side,-2.69,.068*face]
   const shoulder:Pt=[.151*side,-.43,0],a:Pt=[.091*side,-.43,face*.05]
   f.quad(shoulder,a,bevel,edge,0xe6fbff,1.56,.98)
   f.tri(tip,a,shoulder,0xe6fbff,1.88,1.56,1.5)
   f.quad(a,[0,-.43,.082*face],ridge,bevel,side*face===1?0x1286fb:0x79edff,1.78,.68)
   f.tri(tip,[0,-.43,.082*face],a,0x58dfff,1.6,1.78,1.4)
  }
  f.sweep([[0,-2.69,0,.188],[.316*side,-2.755,0,.149],[.54*side,-2.657,0,.102],
   [.652*side,-2.388,0,0]],[0,0,1],gold,pale,bronze)
 }
 f.drum(-3.52,.117,.831,ebony,.118,8)
 for(let i=0;i<5;i++)f.drum(-3.51+i*.142,.121,.049,i%2?0x9ad2ff:gold,.12,8)
 f.jewel(0,-3.56,0,.139,.18,gold,5)
 f.sweep([[0,-3.65,0,.036],[.1,-3.91,0,.085],[.08,-4.07,0,.093],[0,-4.27,0,0]],
  [1,0,0],0xa3e5ff,0xf0ffff,0x577fff)
 f.jewel(0,-2.703,0,.281,.379,0xffb456,4)
 for(const face of [-1,1])f.jewel(0,-2.703,face*.174,.146,.207,0x46ddff,4)
 return f
}

function ice(){
 const f=new Finish()
 // Asymmetrical octagonal slab with chipped corners and a pair of spurs.
 for(let j=0;j<8;j++){
  const a=j*tau/8,b=(j+1)*tau/8
  const lip=(v:number)=>polar(.66+.052*cos(v*3),-.67+.15*sin(3*v),v)
  const tail=(v:number)=>polar(.532+.134*cos(3*v),-1.64-.1*sin(v*2),v+.19)
  const p=lip(a),q=lip(b),r=tail(a),s=tail(b)
  f.tri([.13,0,-.11],p,q,0x99efff,1.86,.46,.95)
  f.tri(p,r,q,j%2?0x70e5ff:0x1784e8,1.15,.64,1)
  f.tri(q,r,s,j%2?0x1271c1:0x80faff,.39,.73,1.1)
  f.tri(r,[0,-2.108,0],s,0x54bcff,1.36,.17,.54)
  f.rod(p,r,.024,0xa4faff,.016,4)
  f.rod(p,q,.032,0xf4ffff,.018,3)
  if(j===3||j===6)f.jewel(.49*sin(a),-1.586,.49*cos(a),.246,.715,0x6ad1fa,5)
 }
 return f
}

function fireball(){
 const f=new Finish()
 // Painted incandescent skin with scalloped tongues peeling off the back.
 const ring=(i:number,j:number):Pt=>{
  const a=i*tau/20+.134*j,h=Math.PI*j/13,s=sin(h)
  return polar(.695*s*(1+.074*sin(5*a+2.34*j)),-.77+.77*cos(h),a)
 }
 for(let i=0;i<20;i++)for(let j=0;j<13;j++){
  const heat=j+1.51*sin(i*2.55+j*.53)
  const dye=heat<4.3?0xfff6ad:heat<6.7?0xffbc17:heat<9?0xff5c06:0xdc1804
  f.quad(ring(i,j),ring(i+1,j),ring(i+1,j+1),ring(i,j+1),dye,1.35,.87)
 }
 for(let i=0;i<9;i++){
  const a=i*tau/9
  f.sweep([[...polar(.586,-.54,a),.109],[...polar(.65,-.959,a+.23),.236],
   [...polar(.49,-1.48,a+.43),.144],[...polar(.32,-2.26-.47*sin(3*a),a+.8),0]],
   [cos(a),0,-sin(a)],0xff5603,0xffb808,0xb41203)
 }
 return f
}

// Only this additive layer samples the scene depth. The rigid projectiles
// and their bright filaments use normal depth testing on every quality tier.
function lightMaterial(post?:DefencePost){
 return new T.ShaderMaterial({
  uniforms:{...post?.depth},transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
  vertexShader:`
   varying vec3 light;
   varying float face;
   void main(){
    mat4 m=modelViewMatrix*instanceMatrix;
    vec4 p=m*vec4(position,1.);
    vec3 axis=normalize(mat3(m)*vec3(0.,1.,0.)+vec3(.00001));
    vec3 n=normalize(mat3(m)*vec3(normal.x,0.,normal.z)+vec3(.00001));
    float radial=length(normal.xz);
    face=dot(axis*normal.y+n*radial,normalize(-p.xyz+vec3(.00001)));
    light=instanceColor;
    gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:`
   varying float face;
   varying vec3 light;
   ${post?`uniform sampler2D uDepth;
    uniform vec2 uScreen;
    uniform float uNear,uFar,uHasDepth;
    float eye(float z){return uNear*uFar/max(.0001,uFar-z*(uFar-uNear));}`:''}
   void main(){
    float a=max(0.,face);
    a*=a;
    ${post?`if(uHasDepth>.5){
     float behind=eye(texture2D(uDepth,gl_FragCoord.xy/max(uScreen,vec2(1.))).x);
     a*=smoothstep(0.,.22,behind-eye(gl_FragCoord.z));
    }`:''}
    gl_FragColor=vec4(light,a*a);
    #include <colorspace_fragment>
   }`
 })
}

export function towerProjectiles(scene:T.Object3D,post?:DefencePost){
 const root=new T.Group()
 root.name='tower-projectiles'
 scene.add(root)
 const batches:T.InstancedMesh<T.BufferGeometry,T.Material>[]=[]
 const axis=new T.Vector3(0,1,0),direction=new T.Vector3(),q=new T.Quaternion(),roll=new T.Quaternion()
 const position=new T.Vector3(),size=new T.Vector3(),matrix=new T.Matrix4(),color=new T.Color()
 const solids=new T.MeshBasicMaterial({toneMapped:false})
 function batch(name:string,n:number,geo:T.BufferGeometry,material:T.Material=solids){
  const m=new T.InstancedMesh(geo,material,n)
  m.name='shot-'+name
  m.count=0
  m.frustumCulled=m.visible=false
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  m.setColorAt(0,color)
  m.instanceColor!.setUsage(T.DynamicDrawUsage)
  batches.push(m)
  ;(name==='glow'&&post?post.root:root).add(m)
  return m
 }
 function body(name:string,f:Finish){
  const mesh=f.mesh(new T.Group(),name,true)
  return batch(name,8,mesh.geometry,mesh.material)
 }
 const heads={arrow:body('arrow',arrow()),flame:body('flame',fireball()),ice:body('ice',ice()),blades:body('blades',sword())}
 const lightning=batch('thunder',256,new T.CylinderGeometry(.48,.52,1,5))
 const wake=batch('wake',128,new T.CylinderGeometry(.52,.41,1,5))
 const flecks=batch('sparks',192,new T.OctahedronGeometry(.5))
 const glow=batch('glow',320,new T.SphereGeometry(.5,9,7),lightMaterial(post))
 function add(m:T.InstancedMesh,point:T.Vector3,r:number,h:number,dye:number,energy=1){
  if(m.count>=m.instanceMatrix.count||h<.0001||r<.0001)return
  m.setMatrixAt(m.count,matrix.compose(point,q,size.set(r,h,r)))
  m.setColorAt(m.count++,color.setHex(dye).multiplyScalar(energy))
 }
 const from=new T.Vector3(),to=new T.Vector3(),fork=new T.Vector3()
 function segment(m:T.InstancedMesh,a:T.Vector3,b:T.Vector3,width:number,dye:number,light:number){
  const length=direction.subVectors(b,a).length()
  if(length<.001)return
  q.setFromUnitVectors(axis,direction.normalize())
  position.lerpVectors(a,b,.5)
  add(m,position,width,length+width*.45,dye)
  add(glow,position,width*5.5,length*1.7,light,.62)
 }
 function strike(start:T.Vector3,end:T.Vector3,u:number,low:boolean,reduced:boolean){
  const n=reduced?9:low?15:27
  const t=reduced?0:Math.floor(u*5),seed=t*2.36+start.x*.715
  const width=reduced?.092:.113+.079*sin(u*Math.PI)
  const spread=Math.min(.97,start.distanceTo(end)*.055)*(reduced?.44:1)
  from.copy(start)
  for(let i=1;i<=n;i++){
   const k=i/n,v=Math.min(1,5*k,5*(1-k))*spread
   to.lerpVectors(start,end,k)
   to.x+=v*(sin(seed+i*2.42)*.62+cos(seed*.52+k*13)*.61)
   to.y+=v*(cos(seed*1.44+i*4.52)*.75+sin(seed*3.1+k*19)*.76)
   to.z+=v*cos(seed*1.71+i*8.21)*.49
   segment(lightning,from,to,width,i%4===0?0xc084ff:0xf1caff,0x8a14ff)
   if(!reduced&&i===Math.min(n,1+Math.floor(u*n))){
    position.lerpVectors(from,to,u*n+1-i)
    add(glow,position,1.58,1.58,0x8b36ff,.84)
   }
   if(!reduced&&i%5===2&&i<n-1){
    fork.lerpVectors(start,end,(i+1)/n)
    fork.y+=v*2.5*sin(seed*3+i)
    fork.x+=v*2.77*cos(seed+i)
    fork.z+=v*1.74*cos(seed+i*3.3)
    segment(lightning,to,fork,width*.53,0xcb65ff,0x812aff)
    from.copy(fork)
    fork.y+=v*1.42*sin(seed+i)
    fork.z-=v*1.53
    segment(lightning,from,fork,width*.29,0xb14aff,0x7713ff)
   }
   from.copy(to)
  }
 }
 const apex=new T.Vector3(),head=new T.Vector3(),step=new T.Vector3(),particle=new T.Vector3()
 function arc(out:T.Vector3,start:T.Vector3,end:T.Vector3,u:number){
  out.lerpVectors(start,end,u).addScaledVector(apex,4*u*(1-u))
 }
 function fire(art:Tower|'blades',origin:T.Vector3,tip:T.Vector3,u:number,low:boolean,reduced:boolean,index=0){
  if(!Number.isFinite(u)||u<0||u>(art==='blades'?1.55:1))return
  if(art==='thunder'){strike(origin,tip,u,low,reduced);return}
  const blade=art==='blades',arrow=art==='arrow',heat=art==='flame'
  const t=Math.min(1,u),span=step.subVectors(tip,origin).length()
  if(span<.001)return
  const seed=index*1.67+origin.x*.45
  if(blade)apex.set((index-2.5)*1.1,1.04+.61*(index%3),(index-2.5)*.74)
  else apex.setScalar(0)
  arc(head,origin,tip,t)
  const reach=Math.min(blade?.72:1,t*span/(blade||arrow?3.74:2.25))
  step.addScaledVector(apex,4*(1-2*t)).normalize()
  q.setFromUnitVectors(axis,step)
  q.multiply(roll.setFromAxisAngle(axis,reduced?0:blade?.37+.41*sin(t*4+index):t*(heat?6:arrow?.78:3.2)))
  if(u<=1){
   add(heads[art],head,Math.min(blade?.72:1,reach*2),reach,0xffffff)
   if(!reduced){
    position.copy(head).addScaledVector(step,-reach*(arrow?.45:blade?1.44:.83))
    const extent=heat?2.95:arrow?1.34:blade?.94:2.55
    add(glow,position,extent*reach,(blade?3.45:extent)*reach,heat?0xff4204:arrow?0x1cff89:0x1494ff,heat?.98:.55)
   }
  }
  if(reduced||reach<.001)return
  if(blade){
   const count=low?5:9,begin=Math.max(0,u-.55)
   const last=Math.max(0,t-3.91*reach*(1-T.MathUtils.smoothstep(u,.88,1.05))/span)
   arc(from,origin,tip,begin)
   for(let i=1;i<=count&&last>begin;i++){
    arc(to,origin,tip,begin+(last-begin)*i/count)
    segment(wake,from,to,.133*i/count*Math.min(1,(1.55-u)*2),0x93edff,0x1677ff)
    from.copy(to)
   }
   return
  }
  const count=arrow?4:low?9:18
  for(let i=0;i<count;i++){
   const age=(i/count+t*.819)%1,a=seed+i*2.4+t*4
   const width=arrow?.026:heat?.62:.157
   const trail=arrow?3.32:1.17,back=trail+age*(heat?6.17:4.3)
   if(back>span*t)continue
   const radius=arrow?.13:heat?.49-.38*age:.31+.55*age
   particle.set(radius*cos(a),-back,radius*sin(a)).applyQuaternion(q).add(head)
   const length=arrow?.42:heat?2.32:.92
   const shade=arrow?0x6affcc:heat?(i%3?0xff4611:0xffd227):(i%3?0x83ecff:0xeaffff)
   add(flecks,particle,width*(1-age),length*(1-age*.74),shade)
   if(!arrow&&i%2===0)add(glow,particle,(heat?1.75:1.2)*(1-age),length*1.8,heat?0xff2c0b:0x24a9ff,.48)
  }
 }
 return {
  begin(){for(const mesh of batches)mesh.count=0},
  fire,
  end(){
   for(const mesh of batches){
    mesh.visible=mesh.count>0
    if(mesh.visible)mesh.instanceMatrix.needsUpdate=mesh.instanceColor!.needsUpdate=true
   }
  },
  dispose(){
   for(const mesh of batches){
    mesh.removeFromParent()
    mesh.geometry.dispose()
    if(mesh.material!==solids)mesh.material.dispose()
    mesh.dispose()
   }
   solids.dispose()
   root.removeFromParent()
  }
 }
}
