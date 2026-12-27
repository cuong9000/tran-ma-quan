import type {Enemy} from './game'
import type {Arrival} from './assault'
import type {regionalWave} from './regionalAssault'
import {gangway,rampStart,rampTip,sandHeight,shoreDepth} from './shore'
import {finalWave} from './pass'
import {volleyPeriod} from './broadside'
import {campaignPressure} from './balance.json'

type Spawn=(id:string,a:Arrival)=>Enemy
type Orders=ReturnType<typeof regionalWave>
type Passenger='infantry'|'archer'|'cavalry'
export type Landing={
 phase:'approach'|'lower'|'unload'|'recall'|'raise'|'withdraw'
 passengers:readonly Passenger[]
 remaining:number
 ramp:number
 wait:number
 step:number
}
export const cargoSize=8
// Pairs leave from the bow. All views use the same slice of the original
// manifest, even if the next wave starts before the ship reaches the beach.
export function cargoLabel(load:Landing){
 if(!load.remaining)return 'Thuyền trống'
 let bows=0,riders=0
 for(let i=cargoSize-load.remaining;i<cargoSize;i++){
  const id=load.passengers[i]
  if(id==='archer')bows++
  if(id==='cavalry')riders++
 }
 if(!bows&&!riders)return 'Còn '+load.remaining+' lính trên thuyền'
 const special=(riders?riders+' kỵ binh':'')+(bows&&riders?', ':'')+(bows?bows+' cung thủ':'')
 return load.remaining+' lính ('+special+')'
}

const lanes=[0,-1,1,-2,2]
const beam=11
const anchorage=rampStart+gangway.bow
const {deck,wade}=gangway
const pressure=campaignPressure.coast
// A lost pair delays the next transport on its own route. The other four
// approaches stay open and escort ships keep moving.
const delayPerPair=1.5
const at=(depth:number)=>({depth,from:depth,seconds:0})
const laneOf=(man:Enemy)=>Math.round(man.track/4)
function occupied(ship:Enemy,army:Enemy[]){
 return army.some(t=>t.beach&&laneOf(t)===ship.track&&t.z< -rampTip)
}

// A transport owns its passengers until they leave the bow. No timed event
// survives a sunk hull. The second row of ships covers the outer approaches.
export class LandingFleet {
 private first=true
 private late=false
 private refill=0
 private reinforcements=false
 private rushLeft=0
 rush(){this.rushLeft=8;this.refill=0;this.wait=0}
 private row=0
 private wait=0
 private support=0
 private orders!:Orders
 private tick=0
 private time=0
 private reopen=new Map<number,number>()
 private reportUntil=0
 private denied=0
 constructor(private spawn:Spawn){}

 intercept(ship:Enemy,now:number,army:Enemy[]){
  const load=ship.landing
  // The last pair can be on the boards even after the hold is empty or
  // a recall has begun. They keep their health, heading and place in line.
  if(load?.ramp===1)for(const man of army){
   if(man.beach&&laneOf(man)===ship.track&&man.z< -rampTip&&!man.plunge)
    man.plunge={velocity:man.id==='cavalry'?1.2:1.8,x:man.x,z:man.z}
  }
  if(!load?.remaining||load.phase==='recall'||load.phase==='raise'||load.phase==='withdraw')return
  this.reopen.set(ship.track,this.time+load.remaining/2*delayPerPair)
  // Combine several hulls sunk by one blast or spell. Use the combat clock
  // for the message, since the fleet clock is stopped during muster.
  this.denied=this.intercepted(now)+load.remaining
  this.reportUntil=now+1.8
 }

 intercepted(now:number){return now<this.reportUntil?this.denied:0}

 summon(){
  this.reinforcements=true
  this.refill=0
 }

 private embark():Landing{
  const {open,packets}=this.orders
  const passengers:Passenger[]=[]
  let riders=0
  for(let i=0;i<cargoSize;i+=2){
   const ids=this.row===0?open:packets[(this.row-1)%packets.length]
   this.row++
   const id=ids.find(id=>id==='archer'||id==='cavalry')??'infantry'
   passengers.push(id,'infantry')
   // Up to two mounts in four packets. Give each the head of one file
   // so the horse never has to squeeze through infantry on the narrow bow.
   if(id==='cavalry'){
    passengers[i]=passengers[riders]
    passengers[riders++]='cavalry'
   }
  }
  return {phase:'approach',passengers,remaining:cargoSize,ramp:0,wait:0,step:0}
 }

 update(dt:number,army:Enemy[],wave:number,orders:Orders){
  this.rushLeft=Math.max(0,this.rushLeft-dt)
  this.late=wave>=7
  this.time+=dt
  if(this.orders!==orders){
   this.orders=orders
   this.row=this.support=this.wait=this.refill=0
  }
  this.wait-=dt
  if(this.wait<=0){
   this.wait=5
   const ids=this.support===0?orders.open:orders.packets[(this.support-1)%orders.packets.length]
   this.support++
   // Only aerial units and drakes can join without a carrier.
   for(const id of ids){
    if(id!=='blood_hawk'&&id!=='sea_drake')continue
    const count=army.reduce((n,e)=>n+Number(e.id===id),0)
    if(count>=(id==='blood_hawk'?2:1))continue
    const from=id==='blood_hawk'?56:65
    this.spawn(id,{depth:90,from,seconds:(90-from)/9})
   }
  }
  this.refill-=dt
  // Clear the centre for the dragon even if a transport was still unloading
  // when the ninth wave ended. Its deployed ranks continue up the beach.
  if(wave===finalWave){
   const centre=army.find(e=>e.track===0&&e.landing)
   const load=centre?.landing
   if(load&&load.phase!=='raise'&&load.phase!=='withdraw')load.phase='recall'
  }
  if(this.refill>0)return
  this.refill=1.6
  for(const lane of lanes){
   if(!lane&&wave===finalWave)continue
   if(this.time+1e-9<(this.reopen.get(lane)??0))continue
   if(army.some(e=>e.landing&&e.track===lane))continue
   const depth=this.first?79+Math.abs(lane)*4+Math.max(lane,0):102+(this.tick++%5)*4
   const ship=this.spawn('transport_ship',at(depth))
   ship.track=lane
   ship.x=beam*lane
   ship.heading=-.145*lane
   ship.y=0
   ship.landing=this.embark()
  }
  this.first=false
  for(const side of [-1,1]){
   // The foremost escort moves into firing range, preserving damage and frost.
   // Leave more than a full hull length between ships on the same tack.
   let count=0,depth=81
   for(const e of army){
    if(e.id!=='light_warship'||e.track!==side)continue
    if(!count)e.reserve=undefined
    else if(e.reserve)e.reserve.stop=depth
    depth=-e.z+17
    count++
   }
   const limit=this.reinforcements||this.rushLeft>0?4:3
   while(count<limit){
    const e=this.spawn('light_warship',at(depth))
    e.track=side
    e.x=side*33
    e.heading=0
    if(side>0)e.attack+=volleyPeriod/2
    if(count)e.reserve={sector:'coast',file:side<0?0:1,band:count-1,stop:depth}
    count++
    depth+=17
   }
  }
 }

 // Return true only once an empty ship leaves the active water.
 advance(e:Enemy,dt:number,army:Enemy[]){
  const load=e.landing!
  switch(load.phase){
   case 'approach':
    e.z=Math.min(-anchorage,e.z+dt*((this.late?pressure.reinforcementPace:10)+(this.reinforcements||this.rushLeft>0?3:0)))
    // Steer into the surf, then square the bow before lowering the ramp.
    e.heading=-.145*e.track*Math.min(1,(-e.z-anchorage)/23)
    if(e.z===-anchorage)load.phase='lower'
    break
   case 'lower':
    load.ramp=Math.min(1,load.ramp+dt/.5)
    load.step=load.ramp
    if(load.ramp>=1)load.phase='unload'
    break
   case 'unload':
    load.wait-=dt
    if(load.remaining)load.step=Math.min(1,1-load.wait/gangway.interval)
    if(load.wait>1e-9)break
    // Check the actual last pair, including riders queued behind archers.
    // The timer alone can elapse before the rear file has cleared the boards.
    if(occupied(e,army))break
    if(!load.remaining){
     load.phase='raise'
     break
    }
    if(army.reduce((n,t)=>n+Number(t.beach===true),0)>(this.late?pressure.beachLimit:48)-2)break
    this.deploy(e)
    load.wait=load.remaining ? gangway.interval : .85
    load.step=0
    break
   case 'recall':
    // The dragon recalls the centre ship. Stop releasing pairs immediately
    // but let those committed to the ramp reach the water before folding it.
    load.step=Math.max(0,load.step-dt/.4)
    if(!load.step&&!occupied(e,army))load.phase='raise'
    break
   case 'raise':
    load.ramp=Math.max(0,load.ramp-dt/.5)
    if(!load.ramp)load.phase='withdraw'
    break
   case 'withdraw':
    e.z-=dt*13
    return e.z< -123
  }
  e.y=(1-load.ramp)*.12*Math.sin(e.age*2+e.track)
  e.critical=!!load.remaining&&-e.z<anchorage+9&&(load.phase==='approach'||load.phase==='lower'||load.phase==='unload')
  return false
 }

 private deploy(ship:Enemy){
  const load=ship.landing!
  const outer=load.remaining%4===0
  for(const side of [-1,1]){
   const soldier=this.spawn(load.passengers[cargoSize-load.remaining],at(rampStart))
   soldier.beach=true
   soldier.track=ship.track*4+side*(outer?1.5:.5)
   soldier.offset=ship.y+deck
   soldier.x=ship.x+side*gangway.file
   soldier.y=soldier.offset
   soldier.heading=0
   soldier.stop=soldier.id==='archer'?25:12
   load.remaining--
  }
 }
}

// Pairs split to either side of the firing line. Stagger the melee ranks
// slightly until they leave the wet sand, keeping the centre free for bows.
function meleeFile(track:number){return Math.floor(track/2)*2+1}
export function runAshore(e:Enemy,dt:number,army:Enemy[]){
 const stop=e.stop!
 if(!dt)return e.z===-stop
 const cavalry=e.id==='cavalry'
 const archer=e.id==='archer'
 const stride=1+.12*Math.sin(e.uid*5.37)
 const speed=e.z< -rampTip?5:e.def.speed*(cavalry?1.45:1.7)*stride
 const x=e.x,z=e.z
 const file=meleeFile(e.track)
 let next=Math.min(-stop,z+dt*speed)
 for(const other of army){
  if(!other.beach||other.z<z||other.uid===e.uid)continue
  if(other.z===z&&other.uid>e.uid)continue
  if(meleeFile(other.track)!==file)continue
  // Archers step into the centre file in the shallows. A second archer
  // waiting behind the first must leave both melee routes open.
  const otherArcher=other.id==='archer'
  if(archer!==otherArcher&&other.z>=-31)continue
  const gap=cavalry||other.id==='cavalry'?3.6:archer&&otherArcher?1.9:2.65
  next=Math.min(next,other.z-gap)
 }
 e.z=Math.max(z,next)
 e.blocked=e.z===z&&z< -stop
 const onRamp=e.z< -rampTip
 if(onRamp&&!e.plunge){
  const u=(rampStart+e.z)/gangway.run
  e.y=e.offset!*(1-u)-u*wade
 }else{
  const lane=laneOf(e)
  const spread=Math.min(1,Math.max(0,(rampTip+e.z)/6))
  const side=Math.sign(e.track-lane*4)
  const start=lane*beam+side*gangway.file
  const merge=Math.min(1,Math.max(0,(31+e.z)/5))
  const slot=archer?lane*4:file+(e.track-file)*.24*(1-merge)
  const across=slot*(1.04+Math.min(1,(-e.z-12)/19)*1.27)
  // Separate the files in the shallows before the archers turn inward.
  e.x=start+(across-start)*spread+side*.55*Math.sin(Math.PI*spread)
  const floor=onRamp?-wade:e.z< -shoreDepth?-wade*(-e.z-shoreDepth)/(rampTip-shoreDepth):sandHeight(e.z)
  const jump=e.plunge
  if(jump&&jump.landed===undefined){
   // Integrate from the actual step height, including a broken plank near
   // the water. Ice and pauses stop both this clock and the horizontal run.
   const gravity=22
   e.y+=dt*(jump.velocity-.5*gravity*dt)
   jump.velocity-=gravity*dt
   if(e.y<=floor){
    e.y=floor
    jump.landed=e.age
    jump.x=e.x
    jump.z=e.z
   }
  }else{
   e.y=floor
   if(!onRamp&&jump?.landed!==undefined&&e.age-jump.landed>.54)e.plunge=undefined
  }
 }
 if(e.z!==z)e.heading=Math.atan2(e.x-x,e.z-z)
 if(e.z===-stop)e.heading=Math.atan2(-e.x,-e.z)
 e.critical=!e.blocked&&(cavalry||-e.z<stop+4)
 return e.z===-stop
}
