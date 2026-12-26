import {fieldHeight,type Campaign} from './campaigns'
import {sandHeight,sandSlope,shoreDepth} from './shore'
import type {Enemy} from './game'

type Point={x:number,y:number,z:number}
export type Blast=Point & {lane:keyof typeof blastRadius}
export type Fuse=Blast & {distance:number}
export const blastRadius={land:6,sea:12,sky:9}
export const shellSpeed=84

// Land shots are centred at the feet, naval shots at the waterline.
// Air bursts use altitude too, so they cannot reach troops below a flyer.
export function centre(e:Enemy):Blast{
 const lane=e.def.lane==='sky'?'sky':e.def.lane==='sea'?'sea':'land'
 return {x:e.x,y:lane==='sea'?0:e.y,z:e.z,lane}
}
export function fraction(p:Blast,e:Enemy){
 if(!e.hp||e.hidden||e.launch||e.def.isBoss||e.id==='abyss_ward'||e.id==='sword_circle')return 0
 // A splash in the surf can hit men still disembarking. Keep the smaller
 // infantry radius so one naval round cannot wipe a whole landing party.
 const wading=e.beach&&p.lane==='sea'&&e.z<=-shoreDepth
 if(e.def.lane!==p.lane&&!wading)return 0
 const d2=(p.x-e.x)**2+(p.y-e.y)**2+(p.z-e.z)**2
 const r2=blastRadius[wading?'land':p.lane]**2
 if(d2>r2)return 0
 // Retain the mountain crawler profile, including the tougher cart escorts.
 if(e.id==='vanguard')return .4
 return .65-.35*d2/r2
}

export function surface(region:Campaign,o:Point,v:Point,range:number,beach=false):Fuse|undefined{
 if(region==='heaven'||v.z>=0)return
 let lane:Blast['lane']='land'
 let d=v.y<0?(1-o.y)/v.y:Infinity
 if(region==='coast'&&beach){
  if(!Number.isFinite(d))return
  // Test the dry plateau, then the sloping intertidal strip, then open water.
  if(sandHeight(o.z+v.z*d)<1){
   const sea=-o.y/v.y
   if(o.z+v.z*sea<=-shoreDepth){
    d=sea
    lane='sea'
   }else d=((shoreDepth+o.z)*sandSlope-o.y)/(v.y-v.z*sandSlope)
  }
 }else if(region==='coast'){
  if(!Number.isFinite(d))return
  const z=o.z+v.z*d
  if(Math.abs(o.x+v.x*d-.4*z)>5||z< -109){
   d=-o.y/v.y
   lane='sea'
  }
 }else if(region==='mountain'&&-(o.z+v.z*Math.min(range,d))>78){
  // The far hillside curves upwards. This ray starts at the battlement.
  const above=(t:number)=>o.y+v.y*t-fieldHeight(-(o.z+v.z*t))
  if(above(range)>0)return
  let lo=0,hi=range
  for(let i=0;i<14;i++){
   const mid=(lo+hi)*.5
   if(above(mid)>0)lo=mid
   else hi=mid
  }
  d=hi
 }
 if(!(d>0&&d<=range))return
 return {x:o.x+v.x*d,y:o.y+v.y*d,z:o.z+v.z*d,lane,distance:d}
}

// The fuse locks a distance, never a unit. The projectile can be intercepted
// or miss a moving target. The same solution drives the reticle and the shot.
export function fuse(region:Campaign,o:Point,v:Point,range:number,army:Enemy[],hit?:{point:Point,enemy:Enemy},beach=false):Fuse|undefined{
 const ground=surface(region,o,v,range,beach)
 if(hit){
  const {point,enemy}=hit
  const distance=Math.hypot(point.x-o.x,point.y-o.y,point.z-o.z)
  if(ground&&ground.distance<distance)return ground
  if(enemy.launch||distance>range)return
  return {...centre(enemy),distance}
 }
 if(region!=='heaven')return ground
 // On the aerial stage a near miss can detonate where the sight line
 // passes closest to a formation. Do not home in or change direction.
 let closest=blastRadius.sky**2,distance=0
 for(const e of army){
  if(e.hidden||!e.hp||e.launch||e.def.isBoss||e.id==='sword_circle')continue
  const x=e.x-o.x,y=e.y-o.y,z=e.z-o.z
  const t=x*v.x+y*v.y+z*v.z
  if(t<=0||t>range)continue
  const d2=x*x+y*y+z*z-t*t
  if(d2<closest){closest=d2;distance=t}
 }
 if(!distance)return
 return {x:o.x+v.x*distance,y:o.y+v.y*distance,z:o.z+v.z*distance,lane:'sky',distance}
}
