import * as T from 'three'
import type {Enemy} from './game'

// Faceted double-edged jian, local +Y runs from the grip to the point.
function jian(){
 const xyz:number[]=[],rgb:number[]=[]
 const shade=new T.Color()
 function facet(points:number[],color:number,light=1){
  xyz.push(...points)
  shade.setHex(color).multiplyScalar(light)
  for(let i=0;i<3;i++)rgb.push(shade.r,shade.g,shade.b)
 }
 for(const side of [-1,1]){
  const x=.145*side
  for(const face of [-1,1]){
   const z=.08*face
   facet([0,2.8,0,x,2,0,0,1.95,z],0xffed99,2)
   facet([0,1.95,z,x,2,0,x,0,0],0xffc13b)
   facet([0,1.95,z,x,0,0,0,0,z],0xfff5ba,1.9)
   facet([0,0,z,.51*side,.22,0,.36*side,-.08,0],0xffd33e,1.65)
   facet([0,0,z,.36*side,-.08,0,0,-.21,0],0xab450b)
   facet([0,.24,z*1.2,.12*side,0,z*1.2,0,-.2,z*1.2],0x69fff8,1.8)
  }
  facet([0,0,0,x*.65,0,0,0,-.65,.03],0xba5615)
  facet([0,-.4,.03,x*.71,-.56,0,0,-.7,.03],0xffd55d,1.5)
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 return geometry
}

const unit=(x:number)=>Math.max(0,Math.min(x,1))
function anchor(out:T.Vector3,e:Enemy){
 return out.set(e.x,e.y+(e.launch?0:e.id==='bull_demon'?5.7:e.id==='catapult'?3:e.def.behavior==='siege_ram'?(e.def.isBoss?3.8:2.4):e.def.isBoss?7:e.def.lane==='sea'?2.4:1.45),e.z)
}

export function createSalvo(scene:T.Object3D){
 const color=new T.Color(),obj=new T.Object3D(),up=new T.Vector3(0,1,0)
 const ray=new T.Vector3(),p=new T.Vector3(),q=new T.Vector3(),tip=new T.Vector3()
 function pool(geometry:T.BufferGeometry,count:number,glow=false,vertexColors=false){
  const mat=new T.MeshBasicMaterial({
   transparent:true,depthWrite:false,toneMapped:false,vertexColors,
   side:vertexColors?T.DoubleSide:T.FrontSide,
   blending:glow?T.AdditiveBlending:T.NormalBlending
  })
  mat.forceSinglePass=true
  const mesh=new T.InstancedMesh(geometry,mat,count)
  mesh.frustumCulled=mesh.visible=false
  mesh.renderOrder=glow?8:7
  mesh.count=0
  mesh.setColorAt(0,color)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.instanceColor!.setUsage(T.DynamicDrawUsage)
  scene.add(mesh)
  return mesh
 }
 const blades=pool(jian(),24,false,true)
 const stones=pool(new T.DodecahedronGeometry(1),13)
 const shards=pool(new T.OctahedronGeometry(1),640,true)
 const hot=pool(new T.OctahedronGeometry(1),464)
 const batches=[blades,stones,shards,hot]
 function draw(mesh:typeof blades,tint:number,brightness=1){
  if(mesh.count>=mesh.instanceMatrix.count)return
  obj.updateMatrix()
  mesh.setMatrixAt(mesh.count,obj.matrix)
  mesh.setColorAt(mesh.count++,color.setHex(tint).multiplyScalar(brightness))
 }
 function line(a:T.Vector3,b:T.Vector3,width:number,tint:number,light=1,mesh=shards){
  ray.subVectors(b,a)
  const length=ray.length()
  if(length<.0001||width<=0)return
  obj.position.lerpVectors(a,b,.5)
  obj.quaternion.setFromUnitVectors(up,ray.multiplyScalar(1/length))
  obj.scale.set(width,length*.54,width)
  draw(mesh,tint,light)
 }
 // Keep a position snapshot so a dead unit's pooled model cannot steal a trail.
 const swords=Array.from({length:24},()=>({
  target:null as Enemy|null,uid:0,from:new T.Vector3(),to:new T.Vector3(),bend:new T.Vector3()
 }))
 const meteors=Array.from({length:13},()=>new T.Vector3())
 const marks=Array.from({length:5},()=>({age:1,point:new T.Vector3()}))
 let fireAge=2,swordAge=2,cursor=0
 function critical(e:Enemy){
  const mark=marks[cursor++%marks.length]
  mark.age=0
  anchor(mark.point,e)
 }
 function cast(i:number,targets:Enemy[]){
  if(!targets.length)return
  if(i===2){
   fireAge=0
   for(let j=0;j<meteors.length;j++){
    const t=meteors[j],angle=j*2.4,r=11*Math.sqrt(j/12)
    anchor(t,targets[0])
    if(j&&targets[0].def.lane!=='sky')t.y=targets[0].def.lane==='sea'?.32:1.16
    t.x+=Math.sin(angle)*r
    t.z=Math.min(-5,t.z+Math.cos(angle)*r)
   }
  }else if(i===3){
   swordAge=0
   for(let j=0;j<swords.length;j++){
    const s=swords[j],e=targets[j%Math.min(8,targets.length)]
    s.target=e;s.uid=e.uid
    anchor(s.to,e)
    const a=(j%12-5.5)*.21,r=j<12?.25:.39,d=Math.max(8,-e.z*.46)
    s.from.set(-d*e.x/e.z+d*r*Math.sin(a),7+d*(r*Math.cos(a)-.1),-d)
    s.bend.set(6*Math.sin(a),2+3*Math.cos(a),0)
   }
  }
 }
 function arc(out:T.Vector3,s:typeof swords[number],u:number){
  return out.lerpVectors(s.from,s.to,u).addScaledVector(s.bend,4*u*(1-u))
 }
 function petals(at:T.Vector3,time:number,n:number,radius:number,fire:boolean){
  if(time<0||time>=.68)return
  const f=time/.68
  for(let j=0;j<n;j++){
   const a=j*2.4,r=radius*(.52+.48*Math.sin(3.77*j)**2)
   const vx=Math.sin(a)*r,vy=r*(.67+(j%4)*.35),vz=Math.cos(a)*r
   const u=1-(1-f)**3,h=(u-.56*f*f)
   p.set(at.x+vx*u,at.y+vy*h-radius*f*f,at.z+vz*u)
   q.set(vx,vy-3*f*radius,vz).multiplyScalar(.22*(1-f)+.035).add(p)
   line(p,q,radius*.042*(1-f),fire?0xff5013:0xffd44c,2.8*(1-f),hot)
   if(j%2===0)line(p,q,radius*.09*(1-f),fire?0xff6d0b:0xffed93,1.4*(1-f))
  }
 }
 function firestorm(){
  for(let j=0;j<meteors.length;j++){
   const at=meteors[j],age=fireAge-.55-(j?(j%5-1)*.054:0)
   const size=j?.62:1.36
   if(age<0){
    const v=unit(1+age/.49),u=1-v*v,h=23+(j%4)*3
    const w=size*unit(v*5)
    p.set(at.x+u*9,at.y+u*h,at.z-u*5)
    obj.position.copy(p)
    obj.rotation.set(9*v,j,5*v)
    obj.scale.setScalar(w)
    draw(stones,0x93200a)
    for(let k=0;k<7;k++){
     const a=k*2.4+v*4,b=w*(k?.81:0),l=(k?2+k*.68:10)*v
     tip.set(p.x+b*Math.sin(a),p.y,p.z+b*Math.cos(a))
     q.set(tip.x+.38*l,tip.y+l,tip.z-l*.2)
     line(tip,q,w*(k?.5:1.37),k%2?0xff9512:0xff3306,1.6,hot)
     line(tip,q,w*(k?.32:1.86),k%2?0xffde53:0xff5612,1.4)
    }
   }else{
    petals(at,age,13,3*size,true)
    for(let k=0;k<6;k++){
     const f=unit(1-age/.99),a=k*2.4,b=size*(1.4-f*.9)
     p.set(at.x+Math.sin(a)*b,at.y-.4,at.z+Math.cos(a)*b)
     q.set(p.x+.52*Math.sin(12*age+k),p.y+size*f*(4+2*Math.cos(k+age*17)),p.z)
     line(p,q,size*.52*f,0xff4606,.55+f,hot)
     line(p,q,size*.28*f,0xffbb27,1.7*f)
    }
   }
  }
 }
 function volley(){
  for(let j=0;j<swords.length;j++){
   const s=swords[j],age=swordAge-.55-(j%4-1)*.024
   if(age>=0){petals(s.to,age,6,2.4,false);continue}
   if(s.target&&s.uid===s.target.uid&&s.target.hp>0&&!s.target.hidden)anchor(s.to,s.target)
   const v=unit(1+age/.35),u=v*v
   const size=unit((swordAge-(j%12)*.007)*10)*Math.min(1,-s.from.z*.06)*unit(-age*18)
   arc(tip,s,u)
   arc(q,s,u+.02)
   ray.subVectors(q,tip).normalize()
   obj.position.copy(tip).addScaledVector(ray,-size*2.8)
   obj.quaternion.setFromUnitVectors(up,ray)
   obj.rotateY(j*.14-.8)
   obj.scale.setScalar(size)
   draw(blades,0xffffff)
   p.copy(obj.position)
   line(p,tip,.23*size,0xffa414,1.2)
   for(let k=1;k<=5;k++){
    arc(q,s,Math.max(0,u-k*.094))
    if(q.distanceToSquared(tip)<(size*2.8)**2)continue
    line(p,q,(6-k)*.035*size,0xffab10,(6-k)*.24)
    p.copy(q)
   }
  }
 }
 function update(dt:number,clear:boolean){
  fireAge=clear?2:fireAge+dt
  swordAge=clear?2:swordAge+dt
  for(const mesh of batches)mesh.count=0
  if(fireAge<1.75)firestorm()
  if(swordAge<1.32)volley()
  for(const m of marks){
   m.age=clear?1:m.age+dt
   if(m.age>=.4)continue
   const f=m.age/.4,r=Math.min(3.25,-m.point.z*.08)*(1-f)**2
   for(let j=0;j<4;j++){
    const a=.53+j*Math.PI/4
    p.set(r*Math.cos(a),r*Math.sin(a),.2)
    q.copy(m.point).sub(p)
    p.add(m.point)
    line(p,q,r*(j%2?.028:.07),0xffc436,3)
   }
   petals(m.point,m.age*1.7,12,1.85,false)
  }
  for(const mesh of batches){
   mesh.visible=mesh.count>0
   if(mesh.visible)mesh.instanceMatrix.needsUpdate=mesh.instanceColor!.needsUpdate=true
  }
 }
 function dispose(){
  for(const m of batches){
   scene.remove(m)
   m.dispose();m.geometry.dispose();m.material.dispose()
  }
 }
 return {cast,critical,update,dispose}
}
