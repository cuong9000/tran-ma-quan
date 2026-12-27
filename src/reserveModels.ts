import type {PiercingLine} from './pierce'
import * as T from 'three'
import {sail} from './junk'
import {Forge,brass,gilt,gold,ember,cyan,iron,black,type Point} from './meshForge'
import {columns,capacity,type Station} from './reserves'
import type {Enemy} from './game'

// These silhouettes only occupy the far lanes. Share lit and emissive parts
// across a whole formation and switch to the articulated rig on deployment.
function jewel(f:Forge,x:number,y:number,z:number,w:number,h:number,d:number,c:number){
 const gem=new T.OctahedronGeometry(1).scale(w,h,d).translate(x,y,z)
 // Forge combines indexed primitives. Keep the eight facets flat shaded.
 gem.setIndex(Array.from({length:gem.attributes.position.count},(_,i)=>i))
 f.add(gem,c)
}
function guard(f:Forge){
 const edge=0xa5a6c8,steel=0x383752,red=0xb82325
 f.rod([0,.78,0],[0,2.1,0],.43,iron,.66,6)
 f.rod([0,.46,0],[0,1.35,0],.62,red,.33,6)
 f.rod([0,1.17,0],[0,1.3,0],.49,brass,.51,6)
 f.rod([0,1.83,0],[0,2.21,0],.58,steel,.49,6)
 f.rod([0,2.05,0],[0,2.74,0],.33,black,.45,6)
 f.rod([0,2.56,0],[0,3.13,-.05],.53,steel,.14,7)
 f.rod([0,2.58,0],[0,2.66,0],.53,edge,.5,7)
 jewel(f,0,1.77,.53,.22,.34,.18,ember)
 for(const s of [-1,1]){
  f.rod([s*.28,.06,.07],[s*.32,1.14,-.07],.17,steel,.25,5)
  f.rod([s*.69,1.02,.24],[s*.62,1.93,0],.18,iron,.21,5)
  f.rod([s*.47,1.89,0],[s*1.08,2.18,0],.38,steel,.07,6)
  f.rod([s*.4,1.85,.28],[s*1.11,2.23,.1],.095,edge,.014,5)
  f.rod([s*.33,2.69,0],[s*.76,3.38,-.08],.147,brass,.01,5)
  f.rod([s*.05,2.42,.417],[s*.35,2.52,.36],.067,ember,.045,4)
 }
 jewel(f,-.74,1.37,.54,.57,1.06,.28,edge)
 jewel(f,-.74,1.37,.63,.49,.95,.3,iron)
 jewel(f,-.74,1.38,.91,.11,.42,.053,ember)
 f.rod([.88,.05,.2],[.88,3.56,.14],.056,brass,.056,5)
 jewel(f,.88,3.61,.13,.196,.58,.16,edge)
}

function imp(f:Forge){
 const bark=0x603543,mint=0xa1ffac,jade=0x159366
 f.rod([0,.27,0],[0,1.88,0],.45,bark,.62,7)
 f.rod([0,1.73,0],[0,2.58,-.11],.48,0x784a3f,.61,6)
 for(let k=0;k<7;k++){
  const t=k*2*Math.PI/7,x=Math.sin(t),z=Math.cos(t)
  f.rod([.74*x,.04,.74*z],[.28*x,1.14,.28*z],.053,bark,.21,4)
  f.rod([.21*x,1.67,.21*z],[x*.97,2.23+.13*(k%3),z*.77],.32,k%2?jade:0x75c14e,.012,5)
 }
 for(const s of [-1,1]){
  f.rod([s*.56,1.74,0],[s*.96,.79,.33],.237,0x603c38,.138,6)
  f.rod([s*.73,1.32,.18],[s*1.11,.93,.38],.197,jade,.052,5)
  f.rod([s*.29,2.4,0],[s*.97,3.18,-.21],.174,brass,.021,5)
  f.rod([s*.52,2.68,0],[s*.43,3.53,-.19],.114,mint,.01,4)
  f.rod([s*.13,2.25,.551],[s*.43,2.4,.437],.079,cyan,.027,4)
  f.rod([s*.09,2.39,.533],[s*.69,2.76,.27],.126,0x90c469,.015,5)
 }
 jewel(f,0,1.35,.6,.171,.29,.084,cyan)
 jewel(f,0,2.76,.22,.27,.58,.26,mint)
}

function fox(f:Forge){
 const pearl=0xfffaff,shade=0xafd8fa,ruby=0xd32b51
 f.oval([0,1.23,0],[.86,.74,1.47],shade)
 f.oval([0,2.07,.86],[.93,.89,.84],pearl)
 jewel(f,0,1.86,1.71,.49,.32,.35,pearl)
 jewel(f,0,1.04,1.44,.38,.44,.28,gold)
 jewel(f,0,1.04,1.57,.29,.34,.26,cyan)
 for(const s of [-1,1]){
  f.rod([s*.44,2.4,.89],[s*1.02,3.46,.27],.42,pearl,.018,6)
  f.rod([s*.48,2.43,1.13],[s*.99,3.36,.49],.222,ruby,.018,5)
  f.rod([s*.18,2.05,1.68],[s*.69,2.27,1.49],.132,black,.064,5)
  f.rod([s*.4,1.27,.54],[s*.68,.27,1.12],.24,pearl,.163,6)
  for(let j=0;j<3;j++){
   f.rod([s*.38,1.63,.8],[s*(1.87-.16*j),2.33-.49*j,.13],.38,j===1?ruby:pearl,.021,6)
   f.rod([s*.42,1.48,-.48],[s*(3.68-j*.45),3.1-.72*j,-2.46],.47,j===1?0x7899df:pearl,.027,6)
  }
  for(const j of [0,1]){
   const tip:Point=[s*(1.54+j*1.3),5.65-j*1.08,-3.87]
   const bend:Point=[s*(1.85+j*1.32),3.42-j*.76,-3.44]
   f.rod([0,1.13,-1.24],bend,.34,shade,.81,7)
   f.rod(bend,tip,.81,pearl,.045,7)
   f.rod([bend[0],bend[1]+.53,bend[2]+.62],tip,.184,ruby,.025,5)
  }
 }
}

function junk(f:Forge){
 const red=0x9f2225
 for(const s of [-1,1]){
  f.rod([0,.27,0],[0,1.57,s*5.48],1.89,0x55212a,.72,7)
  f.rod([0,1.31,0],[0,1.98,s*5.98],1.73,brass,.47,7)
  f.rod([s*2.22,.07,-3],[s*1.37,.14,5.25],.12,0xd1f2ff,.041,5)
  f.rod([s*1.42,.14,5.55],[s*3.5,.05,-1],.132,0xb0e7fa,.027,5)
  f.box([s*1.96,1.66,0],[.23,.46,7.94],gold)
  jewel(f,s*1.57,2.66,3.47,.31,.62,.31,ember)
 }
 f.box([0,1.8,0],[3.61,.55,7.71],0x7a3031)
 f.box([0,2.62,-3.48],[3.35,1.37,2.62],0x64191a)
 f.box([0,3.44,-3.48],[4.2,.38,3.36],iron)
 for(const [z,bottom,h,width,lean] of [[-3.53,4.15,3.97,4.28,-.67],[-.34,2.91,6.48,5.24,.31],[2.76,3.07,4.68,3.65,.55]]){
  const top=bottom+h
  f.rod([0,1.62,z],[0,top+.72,z],.107,black,.088,6)
  const point=sail(z,bottom,h,width*1.23,lean)
  const panel=(low:number,high:number,c:number)=>{
   const g=new T.PlaneGeometry(1,1,3,1)
   const uv=g.attributes.uv
   for(let i=0;i<uv.count;i++)g.attributes.position.setXYZ(i,...point(uv.getX(i),uv.getY(i)?high:low))
   g.computeVertexNormals()
   f.add(g,c)
  }
  for(let i=0;i<6;i++){
   const a=i/6,b=(i+1)/6
   panel(a,a+.021,i?0x401c1c:gilt)
   panel(a+.021,b,i%2?red:0x801926)
  }
  for(const s of [-1,1])f.rod([0,top+.38,z],[s*2,1.78,z+1.68],.04,black,.04,4)
  panel(1,1.024,gilt)
  f.rod([0,top+.65,z],[-1.98,top+.43,z],.26,red,.01,4)
 }
}

const build={coast:junk,abyss:guard,grove:imp,heaven:fox}
const maxFalling=12
function formation(sector:Station['sector']){
 const forge=new Forge()
 const id=columns[sector].id
 build[sector](forge)
 const group=forge.finish('formation-'+id)
 return group.children.map(part=>{
  const {geometry,material}=part as T.Mesh
  const batch=new T.InstancedMesh(geometry,material,capacity(sector)+maxFalling)
  batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
  batch.frustumCulled=false
  batch.name='reserve-'+id
  return batch
 })
}

export function reserveModels(scene:T.Scene){
 const sets=new Map<string,T.InstancedMesh[]>()
 const live:Enemy[]=[]
 const frame=new T.Object3D(),colour=new T.Color()
 const hits:T.Intersection[]=[]
 const falling:{start:number,enemy:Enemy}[]=[]
 let current:T.InstancedMesh[]=[]
 let closest=Infinity
 return {
  update(army:Enemy[],reduced:boolean,time=0,clear=false){
   for(const b of current)b.count=0
   if(clear||reduced||!army.length)falling.length=0
   else for(const e of live){
    if(e.reserve&&!e.hp&&falling.length<maxFalling)falling.push({start:time,enemy:{...e}})
   }
   live.length=0
   closest=Infinity
   for(const e of army){
    if(!e.reserve)continue
    if(!live.length){
     if(!sets.has(e.id)){
      const parts=formation(e.reserve.sector)
      scene.add(...parts)
      sets.set(e.id,parts)
     }
     current=sets.get(e.id)!
    }
    const n=live.push(e)-1
    const ship=e.id==='light_warship',fox=e.id==='cloud_fox'
    const swing=reduced?0:Math.sin(e.age*(ship?1.65:fox?2.83:6.6)+e.uid*3.19)
    frame.position.set(e.x,e.y+(ship||fox?0:.09*Math.abs(swing)),e.z)
    frame.rotation.set(0,e.heading??(Math.atan2(-e.x,-e.z)+(ship?.26:0)),swing*(ship?.032:fox?.157:.043),'YXZ')
    frame.updateMatrix()
    colour.setHex(e.frozen?0x68dfff:e.seals?0xff93e2:0xffffff)
    colour.multiplyScalar(1-e.reserve.band*.13)
    for(const b of current){
     b.setMatrixAt(n,frame.matrix)
     b.setColorAt(n,colour)
    }
    closest=Math.min(closest,-e.z-(ship?7:fox?6:2))
   }
   // The tail of the same instance buffer is visual only. Fallen units
   // never get an entry in the live target list used by trace().
   let count=live.length
   for(let i=falling.length-1;i>=0;i--){
    const {start,enemy:e}=falling[i]
    const ship=e.id==='light_warship',fox=e.id==='cloud_fox'
    const u=(time-start)/(ship?1.85:fox?1.18:.69)
    if(u<0||u>=1||!current.length||current[0].name!=='reserve-'+e.id){
     falling.splice(i,1)
     continue
    }
    const sign=e.uid%2?1:-1
    const drop=ship?13*u*u:fox?(e.y+7)*u*u:2.2*T.MathUtils.smoothstep(u,.31,1)
    frame.position.set(e.x,e.y-drop,e.z)
    frame.rotation.set(ship?.48*u:fox?.91*u:-1.53*T.MathUtils.smoothstep(u,0,.67),
     e.heading??(Math.atan2(-e.x,-e.z)+(ship?.26:0)),sign*(ship?.96:fox?3.9:.35)*u,'YXZ')
    frame.updateMatrix()
    colour.setScalar(1-u*.79)
    for(const b of current){
     b.setMatrixAt(count,frame.matrix)
     b.setColorAt(count,colour)
    }
    count++
   }
   for(const b of current)if(count){
    b.count=count
    b.instanceMatrix.needsUpdate=true
    b.instanceColor!.needsUpdate=true
    b.boundingSphere=null
   }
  },
  trace(ray:T.Raycaster,range:number,line?:PiercingLine){
   if(!live.length||range<closest+ray.ray.origin.z)return
   hits.length=0
   ray.intersectObjects(current,false,hits)
   if(line){
    for(const h of hits){
     if(h.distance>line.limit)break
     const e=live[h.instanceId!]
     if(e)line.add(e,h.point,h.distance)
    }
    return
   }
   const hit=hits.find(h=>h.distance<=range&&live[h.instanceId!]?.hp)
   if(hit)return {enemy:live[hit.instanceId!],point:hit.point,weak:false}
  },
  dispose(){
   for(const parts of sets.values())for(const b of parts){
    scene.remove(b);b.dispose();b.geometry.dispose()
   }
   sets.clear()
   current=[]
   live.length=falling.length=hits.length=0
   closest=Infinity
  }
 }
}
