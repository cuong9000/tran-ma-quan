import * as T from 'three'
import {Surface} from './gateCitadel'

type Point=[number,number,number]
const moorings=[[1.48,5,.74,-.42],[2.8,6.6,.49,-.42],[-.4,9,.61,.32],[-13,10.6,.82,.28],[6.8,-2,.53,.12]]

// A miniature red junk. Hulls, spars, sailcloth and flags share a
// single geometry and material, with independent rolling at the waterline.
export function atlasFleet(shade?:(x:number,z:number,w:number,d:number,opacity:number)=>void,
 ships=moorings,water?:(x:number,z:number,time:number,storm:number)=>number){
 const wood=0x572523,brass=0xf8aa49
 const yard=new Surface()
 const hull=(i:number,side:number,top=1):Point=>{
  const u=i*.25-1
  return [u*(.85+top*.2),-.08+top*(.31+.28*u**4),side*(.36-.19*u**4)*(.65+.35*top)]
 }
 for(let i=0;i<8;i++){
  yard.quad(hull(i,-1),hull(i,1),hull(i+1,1),hull(i+1,-1),0xb45930)
  for(const side of [-1,1]){
   yard.quad(hull(i,side,0),hull(i,side),hull(i+1,side),hull(i+1,side,0),wood,.72+i%2*.2)
   yard.rod(hull(i,side),hull(i+1,side),.02,brass,.02,4)
  }
 }
 for(const i of [0,8])yard.quad(hull(i,-1,0),hull(i,-1),hull(i,1),hull(i,1,0),wood)
 yard.block(-.63,.397,0,.38,.21,.51,wood)
 yard.block(-.63,.52,0,.46,.065,.62,0x222639)
 for(const [x,h,w] of [[-.16,1.96,.94],[.55,1.34,.52]]){
  yard.rod([x,.2,0],[x,h,0],.038,wood,.017)
  yard.rod([x,h-.15,0],[x>.4?1:-1,.5,0],.009,wood)
  yard.quad([x,h,0],[x-.39,h-.03,0],[x-.34,h-.12,0],[x,h-.13,0],0xd82614)
  const sail=(i:number,j:number):Point=>{
   const u=i/5,v=j/5
   return [x+(u-.52)*w*(1-v*.23)-v*.045,.45+v*(h-.7)+.09*u*v,w*.22*Math.sin(Math.PI*u)+.01]
  }
  for(let j=0;j<=5;j++){
   for(let i=0;i<5;i++){
    if(j<5)yard.quad(sail(i,j),sail(i+1,j),sail(i+1,j+1),sail(i,j+1),0xe23419,.72+.082*j)
    yard.rod(sail(i,j),sail(i+1,j),.014,wood,.014,3)
   }
  }
 }
 const hullMesh=yard.mesh('Junk',new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}))
 const fleet=new T.InstancedMesh(hullMesh.geometry,hullMesh.material,ships.length)
 fleet.instanceMatrix.setUsage(T.DynamicDrawUsage)
 const temp=new T.Object3D()
 for(const [x,z,s] of ships)shade?.(x,z,s*1.5,s*.75,.94)
 function update(t:number){
  ships.forEach(([x,z,s,a],i)=>{
   temp.scale.setScalar(s)
   temp.position.set(x,water?water(x,z,t,0):.02+.028*Math.sin(2*t+i),z)
   temp.rotation.set(.062*Math.sin(t*1.4+i*3),a,.035*Math.cos(1.6*t+i))
   temp.updateMatrix()
   fleet.setMatrixAt(i,temp.matrix)
  })
  fleet.instanceMatrix.needsUpdate=true
 }
 update(0)
 return {fleet,update}
}
