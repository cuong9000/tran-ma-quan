import type {Enemy} from './game'
import type {Arrival} from './assault'
import {guardX,flanks} from './abyss'
import {impPaths,impX} from './grove'
import {escortPaths,glide} from './heaven'

// A column is a queue of live enemies. The forward line has its own limit,
// so an extra rank at the horizon cannot add simultaneous melee strikes.
export const columns={
 coast: {id:'light_warship',files:5,rows:3,near:82,spacing:15,pace:4.7},
 grove: {id:'thorn_imp',files:12,rows:6,near:54,spacing:5,pace:7.2},
 heaven:{id:'cloud_fox',files:8,rows:3,near:74,spacing:14,pace:6.2},
 abyss: {id:'dread_guard',files:14,rows:6,near:54,spacing:5.8,pace:7.8}
}
type Sector=keyof typeof columns
export type Station={file:number,stop:number,band:number,sector:Sector}
export function capacity(sector:Sector){
 const p=columns[sector]
 return p.files*p.rows
}
export function berth(army:Enemy[]){
 return [1,-1,2,0].find(t=>!army.some(e=>!e.reserve&&e.id.endsWith('ship')&&e.track===t))
}
export function shipX(track:number,z:number){
 return -.38*z+track*8.6+Math.max(0,.38*z+10.9)+Math.sin((65+z)*.12)*.9
}

// Choose a path on the same side, preferring the shortest queue. The
// reserve file and the smaller set of attack lanes are independent.
function joinLane(e:Enemy,army:Enemy[]){
 const paths=e.id==='dread_guard'?flanks:e.id==='cloud_fox'?escortPaths:impPaths
 let best=Infinity
 for(const lane of paths){
  if(lane*e.x<0)continue
  let cost=Math.abs(lane)
  for(const other of army)if(!other.reserve&&other.id===e.id&&other.track===lane)cost+=4
  if(cost<best){best=cost;e.track=lane}
 }
}

export function advanceReserve(e:Enemy,dt:number){
 const {file,stop,band,sector}=e.reserve!
 const plan=columns[sector]
 const d=Math.max(stop,-e.z-plan.pace*dt)
 e.z=-d
 const side=file%2?-1:1,i=Math.floor(file/2)
 if(sector==='coast'){
  e.x=d*(.385+side*Math.ceil(file/2)*.158+(band===1?.055:band===2?-.052:0))
  e.y=.18*Math.sin(e.age*2+file)
 }else if(sector==='heaven'){
  e.x=side*d*(.102+i*.156+.034*band+.019*Math.sin(.81*e.age-d*.071))
  e.y=7+d*(.117+i*.048+band*.09)+Math.sin(1.7*e.age+file-d*.18)*.85
 }else{
  const woods=sector==='grove'
  const bend=woods?.053*Math.sin(d*.105+side*.74):.024*(band-1)
  e.x=side*d*((woods?.08:.047)+i*(woods?.063:.054)+bend)
  e.y=1
 }
}

export class Reserves{
 readonly size:number
 private readonly plan
 private readonly tail:Float32Array
 private readonly count:Uint8Array
 private readonly bands:Uint8Array
 private refill=0
 private first=true
 constructor(private sector:Sector,private recruit:(id:string,a:Arrival)=>Enemy){
  this.plan=columns[sector]
  this.size=capacity(sector)
  this.tail=new Float32Array(this.plan.files)
  this.count=new Uint8Array(this.plan.files)
  this.bands=new Uint8Array(this.plan.files)
 }
 // Assign stops from a snapshot before movement, including frozen units.
 // Removing the front rank then opens a gap without snapping the next one.
 update(dt:number,army:Enemy[]){
  const {id,near,spacing,files,rows}=this.plan
  this.count.fill(0)
  for(let i=0;i<files;i++){
   const k=Math.floor(i/2)
   this.tail[i]=near+(id==='cloud_fox'?k*5:id==='light_warship'?Math.ceil(i/2)*4:
    id==='thorn_imp'?4*Math.sin(i*4.1):k*.91)
  }
  for(const e of army)if(e.reserve){
   const {file}=e.reserve
   e.reserve.stop=Math.min(-e.z,this.tail[file])
   this.tail[file]=-e.z+spacing
   this.count[file]++
  }
  this.refill-=dt
  if(this.refill>0)return
  this.refill=2.6
  const from=id==='light_warship'?65:id==='cloud_fox'?56:44
  for(let r=0;r<(this.first?rows:1);r++)for(let file=0;file<files;file++){
   if(this.count[file]>=rows)continue
   const stop=this.tail[file]
   const depth=this.first?stop+(r===0?(id==='light_warship'?108:98)-near:0):Math.max(stop,132)
   const e=this.recruit(id,{depth,from,seconds:(depth-from)/9.8})
   e.reserve={file,stop,band:this.bands[file],sector:this.sector}
   this.bands[file]=(this.bands[file]+1)%3
   advanceReserve(e,0)
   this.tail[file]=depth+spacing
   this.count[file]++
  }
  this.first=false
 }

 // Convert a real reserve into a member of the incoming packet. Keep UID,
 // health, status and position so missiles and delayed spells still connect.
 deploy(id:string,army:Enemy[],pace=11){
  if(id!==this.plan.id)return false
  let next:Enemy|undefined
  for(const e of army){
   if(!e.reserve||!e.arrival)continue
   if(!next||e.z>next.z)next=e
  }
  if(!next)return false
  const a=next.arrival!
  if(id==='light_warship'){
   const lane=berth(army)
   if(lane===undefined)return false
   next.track=lane
   a.x=shipX(lane,-a.from)
  }else{
   joinLane(next,army)
   if(id==='cloud_fox'){
    const entry={...next,age:0}
    glide(entry)
    a.x=entry.x
    a.y=entry.y
   }else a.x=id==='thorn_imp'?impX(next.track,a.from,0):guardX(next.track,a.from)
  }
  a.depth=-next.z
  a.start={x:next.x,y:next.y}
  a.seconds=Math.max(1.6,Math.hypot(next.x-a.x,a.depth-a.from)/(id==='light_warship'?8:pace))
  if(id==='thorn_imp')a.x=impX(next.track,a.from,a.seconds)
  if(id==='light_warship')a.y=.18*Math.sin(a.seconds*2+next.track)
  next.reserve=undefined
  next.age=0
  return true
 }
}
