import {fieldHeight} from './campaigns'
import type {Enemy} from './game'
import type {Arrival} from './assault'
import {campaignPressure} from './balance.json'

export const capacities=[300,400,500] as const
type Recruit=(id:string,a:Arrival)=>Enemy
type Rift={x:number,z:number,age:number}
const files=21
const smooth=(u:number)=>u*u*(3-2*u)
const clamp=(u:number)=>Math.max(0,Math.min(1,u))
const groundEntry={depth:40,from:40,seconds:0}
const raidSize=6
const heavy=['cavalry','catapult','cavalry','bull_demon','cavalry','catapult','cavalry']
const limit:Record<string,number>={cavalry:4,catapult:2,bull_demon:1}
const passHeavy=['bull_demon','blood_hawk','catapult','cavalry','cavalry','catapult','bull_demon','blood_hawk','cavalry','cavalry','blood_hawk','cavalry']

// Only the files at the front can strike. Reinforcements keep their own
// position in line, even when a projectile removes several ranks at once.
export class Invasion{
 gate?:Rift
 private deployed=0
 private wing=1
 private nextRift=6
 private raidCount=0
 private nextRow=0
 private nextCaptain=0
 private nextHeavy=0
 private occupied=new Map<string,number>()
 private front=new Float32Array(files)
 private carts=new Map<number,Enemy>()
 private captain?:Enemy
 private initialized=false
 private time=0
 private wave=0
 private bullSent=false
 constructor(private recruit:Recruit,readonly capacity:number){}
 get pressure(){return this.wave?(this.wave-1)/9:Math.min(1,this.time/70)}
 private allowance(id:string){
  const w=this.wave
  if(!w)return limit[id]
  if(id==='cavalry')return w<2?0:w===2?2:campaignPressure.mountain.riders
  if(id==='catapult')return w<4?0:w<8?1:2
  if(id==='blood_hawk')return w<6?0:w<9?2:3
  return w>=8?2:w===5&&!this.bullSent?1:0
 }
 get command(){return this.captain}
 get warning(){
  if(!this.gate)return ''
  const side=this.gate.x<0?'trái':'phải'
  return this.gate.age<1.9?'Ma môn bên '+side+' · Chuẩn bị tập kích':'Phục binh bên '+side+'!'
 }
 private commandRider(e:Enemy){
  e.tactic='captain'
  e.def={...e.def,name:'Kỵ Tướng'}
  e.hp=e.maxHp=192
  e.stop=26
  this.captain=e
 }
 private guard(cart:Enemy,side:number){
  const e=this.recruit('vanguard',groundEntry)
  e.tactic='escort'
  e.track=side
  e.guardFor=cart.uid
  e.hp=e.maxHp=36
  e.def={...e.def,name:'Thiết Vệ'}
  this.follow(e,cart)
  cart.guards=(cart.guards??0)+1
 }
 private follow(e:Enemy,cart:Enemy){
  e.x=cart.x+e.track*1.88;e.z=cart.z+4.5
  e.y=fieldHeight(-e.z)
 }
 private filesAt(depth:number,count:number){
  for(let i=0;i<count;i++){
   const column=this.deployed++%files
   const track=column%2?-(column+1)/2:column/2
   const e=this.recruit('vanguard',groundEntry)
   e.track=track
   e.offset=((this.deployed*47)%19-9)/18
   if(Math.abs(track)>=7)e.tactic='flanker'
   e.z=-depth-.17*Math.abs(track)-e.offset*.53
   this.steer(e)
  }
 }
 private reinforce(army:Enemy[],changed:boolean){
  const first=!this.initialized
  this.initialized=true
  // Keep a lane clear for the next six troops coming through the rift.
  let room=this.capacity-raidSize
  const occupied=this.occupied
  occupied.clear()
  for(const e of army){
   if(!e.launch)room--
   if(e.id!=='vanguard')occupied.set(e.id,(occupied.get(e.id)??0)+1)
  }
  const units=this.wave?passHeavy:heavy
  for(let n=0;n<units.length&&room>0;n++){
   const id=units[this.nextHeavy++%units.length]
   if((occupied.get(id)??0)>=this.allowance(id)||id==='catapult'&&room<3)continue
   const depth=first?114+n*4:changed?104+n*3:148
   const from=id==='catapult'?64:id==='blood_hawk'?56:40
   const pace=this.wave>=7?campaignPressure.mountain.heavyPace:11.4
   const e=this.recruit(id,{depth,from,seconds:(depth-from)/pace})
   occupied.set(id,(occupied.get(id)??0)+1)
   if(id==='cavalry'&&(!this.wave||this.wave>=3)&&!this.captain&&this.time>=this.nextCaptain)this.commandRider(e)
   if(id==='bull_demon'&&this.wave===5){
    this.bullSent=e.miniBoss=true
    e.hp=e.maxHp=Math.round(e.hp*1.5)
    e.def={...e.def,name:'Ngưu Ma',rewardGold:e.def.rewardGold*2}
   }
   if(id==='catapult'){
    this.guard(e,-1);this.guard(e,1)
    room-=2
   }
   room--
   if(!first&&!changed)break
  }
  // Reserve room for the next contingent even if all files are full.
  if(this.wave)room-=10
  const rows=first?Math.floor((room-3*files)/files):1
  for(let i=0;i<rows&&room>0;i++){
   this.filesAt(first?110+i*(43/(rows-1)):153,Math.min(files,room))
   room-=files
  }
  this.nextRow=this.time+1.14-.39*this.pressure
 }
 private raid(){
  const gate=this.gate!
  const slot=this.raidCount++
  const e=this.recruit('vanguard',groundEntry)
  e.tactic=slot%2?'climber':'raider'
  e.route={x:gate.x,slot,side:Math.sign(gate.x)}
  e.x=gate.x+(slot%3-1)*2.62
  e.z=gate.z;e.y=1
  const damage=slot%2?15:11
  e.def={...e.def,name:slot%2?'Bích Trảo':'Phi Trảo',fortressDamage:this.wave?Math.ceil(damage/2):damage}
  e.attack=1.1
 }
 update(dt:number,army:Enemy[],wave=0){
  this.time+=dt
  const changed=this.wave!==wave
  if(changed){
   this.wave=wave
   this.nextHeavy=0
   if(wave===7)this.nextRift=this.time
  }
  if(changed||this.time>=this.nextRow)this.reinforce(army,changed)
  if((!wave||wave>=7)&&this.time>=this.nextRift&&!this.gate&&army.reduce((n,e)=>n+Number(!e.launch),0)<=this.capacity-raidSize){
   this.gate={x:30*this.wing,z:-65,age:0}
   this.raidCount=0
   this.wing*=-1
   this.nextRift=this.time+15-5*this.pressure
  }
  if(this.gate){
   this.gate.age+=dt
   while(this.raidCount<raidSize&&this.gate.age>=1.9+.245*this.raidCount){
    if(army.length>=this.capacity&&army.reduce((n,e)=>n+Number(!e.launch),0)>=this.capacity)break
    this.raid()
   }
   if(this.gate.age>=4.1)this.gate=undefined
  }
  const captain=this.captain
  this.carts.clear()
  this.front.fill(12)
  for(const e of army){
   if(e.id==='catapult')this.carts.set(e.uid,e)
   if(e.tactic==='captain'||e.launch||e.def.isBoss)continue
   e.rallied=!!captain&&!captain.frozen&&(e.x-captain.x)**2+(e.z-captain.z)**2<=22*22
   if(e.id==='vanguard'&&!e.route&&!e.guardFor){
    const index=e.track+10
    e.stop=Math.min(-e.z,this.front[index])
    this.front[index]=-e.z+2.56
   }
  }
 }
 callRaid(){
  this.nextRift=Math.min(this.time+.5,this.nextRift)
 }
 killed(e:Enemy,army:Enemy[]){
  if(e.miniBoss)return 'Ngưu Ma đã gục · +1 Linh Thạch'
  if(e.tactic==='captain'){
   this.captain=undefined
   this.nextCaptain=this.time+22
   for(const other of army)other.rallied=false
   return 'Kỵ Tướng đã gục · Quân địch chậm lại'
  }
  if(e.guardFor){
   const cart=this.carts.get(e.guardFor)
   if(cart&&cart.guards){
    cart.guards--
    if(!cart.guards)return 'Đã phá hộ vệ · Bắn xe đá!'
   }
  }
  if(e.id==='catapult'){
   for(const guard of army)if(guard.guardFor===e.uid){
    guard.guardFor=undefined
    guard.tactic='flanker'
    guard.track=Math.max(-10,Math.min(10,Math.round(guard.x/(1.48-.05*guard.z))))
    guard.offset=0
    guard.stop=12
   }
  }
  return ''
 }
 // A near miss causes a lateral sidestep in the following frames. Resolve
 // the current ray first so an already landed shot cannot be dodged.
 evade(army:Enemy[],dx:number,dy:number,dz:number){
  if(dz>=-.05)return
  let remaining=3
  for(const e of army){
   if(e.id!=='vanguard'||!e.tactic||e.guardFor||e.leap!==undefined||e.frozen||e.z< -72||e.z> -15)continue
   if(e.sidestep!==undefined&&e.age-e.sidestep<2.6)continue
   const k=e.z/dz,x=e.x-dx*k
   if(x*x+(e.y+.85-7-dy*k)**2>10)continue
   e.sidestep=e.age
   e.evade=x<0?-.001:.001
   if(!--remaining)break
  }
 }
 private steer(e:Enemy){
  const d=-e.z
  const curve=clamp((d-16)/62)
  const arc=e.tactic==='flanker'?Math.sign(e.track)*6.4*Math.sin(curve*Math.PI):0
  e.x=e.track*(1.48+.05*d)+arc+(e.offset??0)*Math.min(2.4,d*.033)+(e.evade??0)*1.88
  e.y=fieldHeight(d)
 }
 move(e:Enemy,dt:number){
  if(e.guardFor){
   const cart=this.carts.get(e.guardFor)
   if(cart)this.follow(e,cart)
   return false
  }
  if(e.sidestep!==undefined){
   const u=clamp((e.age-e.sidestep)/.68)
   e.evade=u>=1?0:Math.sign(e.evade!)*Math.sin(u*Math.PI)
  }
  if(e.route)return this.rush(e,dt)
  const speed=e.z< -41?9.3:e.z< -28?6.2:e.tactic==='flanker'?3.1:2.36
  e.z=Math.min(-e.stop!,e.z+dt*speed*(1+.16*this.pressure)*(e.rallied?1.24:1))
  this.steer(e)
  return e.z===-12
 }
 private rush(e:Enemy,dt:number){
  const {x,slot,side}=e.route!
  const climber=e.tactic==='climber'
  const lane=side*(2.3+Math.floor(slot/2)*2.45)
  const approach=lane+side*6.6
  if(e.z< -21){
   e.z=Math.min(-21,e.z+dt*(10.6+this.pressure*2.6)*(e.rallied?1.21:1))
   const u=(65+e.z)/44
   e.x=(x+(slot%3-1)*2.62)*(1-u)+u*approach+side*5.7*Math.sin(Math.PI*u)+(e.evade??0)*2.1
   if(e.z===-21){e.leap=0;e.critical=true}
   return false
  }
  if((e.leap??0)<1){
   if(e.attack>.52){e.attack-=dt;return false}
   const u=e.leap=Math.min(1,e.leap!+dt/1.07)
   e.x=approach+(lane-approach)*smooth(u)
   e.z=-21+u*(climber?12:9)
   e.y=1+4*4.2*u*(1-u)
   if(u===1&&climber)e.climb=0
   return false
  }
  if(climber&&(e.climb??0)<1){
   const u=e.climb=Math.min(1,e.climb!+dt/1.65)
   const progress=smooth(u)
   e.y=1+3.47*progress
   e.z=-9+4.36*progress
   e.x=lane*(1-.34*progress)+.18*Math.sin(u*Math.PI*6)
   return false
  }
  return true
 }
}
