import * as T from 'three'
import {blastRadius,type Blast} from './cannon'
import {fieldHeight} from './campaigns'
import {beachEye,sandHeight} from './shore'

// Two broken borders, four spearheads and eight pairs of gilded ticks.
// All coordinates are local to a unit disc, placed on the field or on
// a plane through an aerial detonation, perpendicular to the sight line.
function sealGeometry(){
 const xyz:number[]=[],rgb:number[]=[]
 const tint=new T.Color()
 const jade=0x4fffe7,gold=0xffcc54,white=0xfff3c8,edge=0x103544
 function vertex(angle:number,r:number,c:number){
  xyz.push(Math.sin(angle)*r,Math.cos(angle)*r,0)
  tint.setHex(c).multiplyScalar(c===edge?.75:1.45)
  rgb.push(tint.r,tint.g,tint.b)
 }
 function band(a:number,b:number,inner:number,outer:number,c:number){
  vertex(a,inner,c);vertex(a,outer,c);vertex(b,outer,c)
  vertex(a,inner,c);vertex(b,outer,c);vertex(b,inner,c)
 }
 for(let j=0;j<16;j++){
  const theta=j*Math.PI/8
  for(let k=0;k<5;k++){
   const a=theta+.026+k*.068,b=a+.068
   band(a,b,.943,1.02,edge)
   band(a,b,.96,1,jade)
   if(k>0&&k<4)band(a,b,.866,.885,gold)
  }
  if(j%4){
   band(theta-.013,theta+.013,.91,1.05,white)
   continue
  }
  for(const s of [-1,1]){
   vertex(theta,.68,white);vertex(theta+s*.112,1.09,gold);vertex(theta,.962,gold)
   vertex(theta,.96,gold);vertex(theta+s*.061,1.055,gold);vertex(theta,1.205,white)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 return geo
}

export function cannonFx(root:T.Group){
 const seal=sealGeometry()
 const material=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false})
 material.forceSinglePass=true
 const aim=new T.Mesh(seal,material)
 const flare=new T.Mesh(seal,material.clone())
 const spark=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({
  transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending
 }),32)
 spark.frustumCulled=false
 spark.instanceMatrix.setUsage(T.DynamicDrawUsage)
 const dot=new T.Object3D(),c=new T.Color()
 let age=1,size=0,air=false
 for(const m of [aim,flare,spark]){m.visible=false;m.name='cannon'}
 root.add(aim,flare,spark)
 function position(mesh:typeof aim,p:Blast,mountain:boolean,beach:boolean){
  const air=p.lane==='sky'
  mesh.position.set(p.x,p.y+(air?1:p.lane==='sea'?.39:.15),p.z)
  if(air)mesh.lookAt(0,beach?beachEye:7,0)
  else{
   const slope=mountain?fieldHeight(-p.z+.5)-fieldHeight(-p.z-.5):beach?sandHeight(p.z-.5)-sandHeight(p.z+.5):0
   mesh.rotation.set(Math.atan(slope)-Math.PI/2,0,0)
  }
 }
 function update(dt:number,clear:boolean){
  if(clear){age=1;aim.visible=false}
  age+=dt
  const t=age/.68
  spark.visible=flare.visible=t<1
  if(t>=1)return
  const expand=1-(1-Math.min(1,t*2.3))**3
  flare.scale.setScalar(size*(.28+expand*.72))
  flare.material.opacity=(1-t)**2
  spark.count=0
  for(let i=0;i<32;i++){
   const a=i*2.39996,u=Math.min(1,t*(1+.07*(i%6)))
   const scale=1-u
   const r=size*(.72+(i%5)*.087)*(1-scale**2)
   dot.position.set(Math.cos(a)*r,Math.sin(a)*r,air?0:Math.sin(Math.PI*u)*size*(.22+.086*(i%7)))
   dot.position.applyQuaternion(flare.quaternion).add(flare.position)
   dot.quaternion.copy(flare.quaternion)
   dot.rotateZ(a)
   dot.scale.set(size*(.091+.022*(i%4))*scale,.057*size*scale,.05*size*scale)
   dot.updateMatrix()
   spark.setMatrixAt(i,dot.matrix)
   spark.setColorAt(i,c.setHex(i%3?0xffb445:0x7affff).multiplyScalar(3.3*scale))
   spark.count++
  }
  spark.instanceMatrix.needsUpdate=spark.instanceColor!.needsUpdate=true
 }
 return {
  aim(p:Blast|undefined,mountain:boolean,count:number,beach=false){
   aim.visible=!!p
   if(!p)return
   position(aim,p,mountain,beach)
   aim.scale.setScalar(blastRadius[p.lane])
   material.opacity=count?.92:.52
  },
  burst(p:Blast,mountain:boolean,beach=false){
   age=0
   air=p.lane==='sky'
   size=blastRadius[p.lane]
   position(flare,p,mountain,beach)
  },
  update,
  dispose(){
   root.remove(aim,flare,spark)
   seal.dispose();material.dispose();flare.material.dispose()
   spark.dispose();spark.geometry.dispose();spark.material.dispose()
  }
 }
}
