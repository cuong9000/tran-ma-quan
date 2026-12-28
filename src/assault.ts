import type {Campaign} from './campaigns'
import {fieldHeight,fieldX} from './campaigns'
import {Invasion,capacities} from './invasion'
import {LandingFleet} from './landing'
import {finalWave} from './pass'
import {promote,regionalWave} from './regionalAssault'
import {capacity,Reserves} from './reserves'
import type {Enemy} from './game'
import {campaignPressure} from './balance.json'

// One formation packet repeats until either objective is met. Real combat
// units count towards the cap; incoming projectiles use their own lifetimes.
export const fronts={
 coast:{quota:40,bossAt:20,boss:'hai_long_vuong',cap:20+capacity('coast'),period:2.05,
  packets:[['infantry','infantry','archer'],['light_warship','infantry'],['infantry','cavalry'],['infantry','archer','transport_ship'],['infantry','blood_hawk'],['sea_drake','infantry','cavalry']]},
 mountain:{quota:120,bossAt:60,boss:'mountain_king',cap:capacities[2],period:1.14,packets:[]},
 grove:{quota:44,bossAt:22,boss:'grove_lord',cap:20+capacity('grove'),period:2.2,
  packets:[['thorn_imp','thorn_imp','thorn_imp'],['thorn_imp','thorn_imp','shade'],['venom_bloom','thorn_imp'],['shade','thorn_imp','thorn_imp'],['blood_hawk','thorn_imp']]},
 heaven:{quota:30,bossAt:15,boss:'sky_phoenix',cap:12+capacity('heaven'),period:2.12,
  packets:[['cloud_fox','cloud_fox'],['blood_hawk','cloud_fox'],['cloud_fox','sword_circle'],['cloud_fox','storm_hawk'],['blood_hawk','cloud_fox']]},
 abyss:{quota:42,bossAt:21,boss:'demon_emperor',cap:17+capacity('abyss'),period:2.6,
  packets:[['dread_guard','dread_guard','dread_guard'],['dread_rider','dread_guard'],['dread_guard','dread_guard','dread_guard'],['dread_guard','blood_hawk'],['dread_guard','dread_guard','dread_rider']]}
}
export function countsForVictory(e:Enemy){
 return !e.launch&&e.id!=='firestone'&&e.id!=='sky_blade'&&e.id!=='naval_shell'&&e.id!=='abyss_ward'&&e.id!=='sword_circle'
}
const limits:Record<string,number>={
 cavalry:4,dread_rider:3,venom_bloom:2,shade:3,
 light_warship:2,transport_ship:1,sea_drake:1,blood_hawk:3,storm_hawk:2,sword_circle:1
}
export type Arrival={depth:number,from:number,seconds:number,start?:{x:number,y:number}}
type Spawn=(id:string,arrival:Arrival)=>Enemy

// Ground troops share approach lanes. Near the gate, take turns at the
// front instead of attacking from the same point. Mountain files are
// already managed by Formation and flyers follow their own paths.
export function marchTime(e:Enemy,army:Enemy[],dt:number){
 if(e.field||e.hidden||e.def.isBoss||e.z< -41||!e.def.speed)return dt
 let room=Infinity
 for(const other of army){
  if(other.track!==e.track||other.z<e.z||other.hidden||other.def.lane!=='land')continue
  if(other.z===e.z&&other.uid>=e.uid)continue
  if(other.id!==e.id&&!(e.id==='infantry'&&other.id==='cavalry'||e.id==='cavalry'&&other.id==='infantry'))continue
  room=Math.min(room,other.z-e.z)
 }
 const space=e.id==='dread_rider'||e.id==='cavalry'?4.6:2.65
 return Math.min(dt,Math.max(0,room-space)/e.def.speed)
}

export class Assault{
 private packet=0
 private wait=0
 private deployed=false
 private time=0
 readonly invasion?:Invasion
 fleet?:LandingFleet
 private readonly reserves?:Reserves
 private wave=0
 private regional?:ReturnType<typeof regionalWave>
 get pressure(){return this.wave?(this.wave-1)/(finalWave-1):Math.min(1,this.time/70)}
 private serial=0
 private boss=false
 private get front(){return fronts[this.campaign]}
 constructor(private campaign:Campaign,private spawn:Spawn,capacity:number){
  if(campaign==='mountain')this.invasion=new Invasion(spawn,capacity)
  else this.reserves=new Reserves(campaign,spawn)
 }
 update(dt:number,kills:number,army:Enemy[],wave=0,bossReady=true){
  this.time+=dt
  const plan=this.front
  const spawn=this.spawn
  let arrived=false
  if(bossReady&&!this.boss&&(wave?wave===finalWave:kills>=plan.bossAt)){
   this.boss=arrived=true
   const boss=spawn(plan.boss,this.invasion?{depth:122,from:40,seconds:82/13}:this.approach(plan.boss,0,true))
   // The optional campaign has nine opportunities to level up before a
   // boss. In a single uninterrupted run all weapons start at tier I.
   if(!wave)boss.maxHp=boss.hp=Math.round(boss.maxHp*.43)
   if(!wave&&this.campaign==='abyss'){
    for(let i=0;i<2;i++)spawn('abyss_ward',{depth:32,from:32,seconds:0})
   }
  }
  const reserves=this.reserves
  if(!reserves){
   this.invasion!.update(dt,army,wave)
   return arrived
  }
  const entering=wave!==this.wave
  if(entering&&this.campaign!=='mountain'){
   this.wave=wave
   this.packet=0
   this.wait=0
   const formation=this.regional=regionalWave(this.campaign,wave)
   if(formation.wards){
    const active=army.filter(e=>e.id==='abyss_ward').length
    for(let i=active;i<formation.wards;i++)spawn('abyss_ward',{depth:32,from:32,seconds:0})
   }
   if(formation.mini){
    const mini=formation.mini
    promote(spawn(mini.id,this.approach(mini.id,0,false)),mini)
   }
  }
  if(wave&&this.campaign==='coast'){
   this.fleet??=new LandingFleet(spawn)
   this.fleet.update(dt,army,wave,this.regional!)
   return arrived
  }
  this.wait-=dt
  if(this.wait>1e-9&&army.some(e=>!e.reserve&&countsForVictory(e))){
   reserves.update(dt,army)
   return arrived
  }
  const first=!this.deployed
  this.deployed=true
  this.wait=plan.period*(this.boss ? .84 : 1)*(1-.24*this.pressure)*(wave ? .88 : 1)
  if(wave===finalWave&&(this.campaign==='grove'||this.campaign==='abyss'))
   this.wait*=campaignPressure[this.campaign].escortDelay
  if(wave>=4&&this.campaign==='heaven')this.wait*=campaignPressure.heaven.flightInterval
  const packets=first?3:1
  // Keep space for new threats without clearing any survivors at a boundary.
  const late=wave>=7&&this.campaign!=='mountain'&&this.campaign!=='coast'?campaignPressure[this.campaign]:undefined
  const cap=plan.cap-reserves.size
  let room=wave&&!entering?Math.min(cap,late?.front??cap-3):cap
  const occupied=new Map<string,number>()
  for(const unit of army){
   if(unit.reserve)continue
   if(!unit.launch)room--
   occupied.set(unit.id,(occupied.get(unit.id)??0)+1)
  }
  for(let j=0;j<packets&&room>0;j++){
   const pool=this.regional?.packets??plan.packets
   const ids=entering&&j===0?this.regional!.open:pool[this.packet++%pool.length]
   for(const id of ids){
    const count=occupied.get(id)??0
    const limit=wave>=7&&id==='sword_circle'?2:wave&&id==='bull_demon'?1:limits[id]??plan.cap
    if(!room||count>=limit)continue
    const pace=late?.arrivalPace
    if(!reserves.deploy(id,army,pace))spawn(id,this.approach(id,first?j:-1,false,pace))
    occupied.set(id,count+1)
    room--
   }
  }
  reserves.update(dt,army)
  return arrived
 }

 private approach(id:string,row:number,boss:boolean,pace=9.8):Arrival{
  const n=this.serial++
  const stagger=row>=0?row:n%3
  const air=id==='cloud_fox'||id.includes('hawk')||id==='sword_circle'||id==='sky_phoenix'
  const ship=id.includes('ship')||id==='sea_drake'||id==='hai_long_vuong'
  // Water, forest and causeway have different far edges. The run-in joins
  // the regional controller at its normal approach point.
  const depth=(this.campaign==='abyss'?80:this.campaign==='grove'?86:air?94:93)+stagger*5+n%3*1.2
  const from=air?56:ship?65:44
  return {depth,from,seconds:(depth-from)/(boss?11:pace)}
 }
}

// Initial travel is separate from local attack timers. Enter the ordinary
// movement/attack state exactly at its own first point without teleporting.
export function runIn(e:Enemy){
 const a=e.arrival!
 const u=Math.min(1,e.age/a.seconds)
 const z=a.depth+(a.from-a.depth)*u
 e.z=-z
 if(a.start){
  const t=u*u*(3-2*u)
  e.x=a.start.x+(a.x-a.start.x)*t
  e.y=a.start.y+(a.y-a.start.y)*t
 }else if(e.field)e.x=fieldX(e.track,z)
 else if(e.id==='infantry'||e.id==='cavalry'||e.id==='archer')e.x=-.4*z+e.track*1.4
 else e.x=a.x*z/a.from
 if(!a.start)e.y=e.field?fieldHeight(z):a.y+(e.def.lane==='sky'?8*(1-u):0)
 if(u<1)return false
 // Flight paths and ambushes use a local clock. Keep the other animation
 // clocks running, especially the dragon's one-time breach.
 if(e.def.lane==='sky'||e.id==='shade')e.age=0
 e.arrival=undefined
 return true
}
