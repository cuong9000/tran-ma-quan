import type {Ray} from 'three'
import type {Game} from './game'
import {beachEye,sandHeight} from './shore'
import {fronts} from './assault'

type Kind='climber'|'ram'|'intruder'|'claw'
type Side=-1|0|1
export type Raider={kind:Kind,side:Side,hp:number,maxHp:number,x:number,y:number,z:number,radius:number,age:number,duration:number,frozen:number}
const names={climber:'Quỷ leo thành',ram:'Phá môn',intruder:'Đột nhập',claw:'Cự trảo'}
const directions:Side[]=[-1,1,0]

// A separate close-range contact. It never occupies a formation slot or
// awards a kill towards the quota. Damage is applied only at the deadline.
export class Breach {
 target?:Raider
 gateBroken=false
 private wave=0
 private strike=0
 private wait=0
 private message=''
 private linger=0
 private entry?:{x:number,y:number,z:number}
 get warning(){
  const t=this.target
  if(!t)return this.linger>0?this.message:''
  const dir=t.side===-1?'◀ trái':t.side?'phải ▶':'▲ trên'
  const title=t.kind==='intruder'&&this.gateBroken?'Vỡ cổng':names[t.kind]
  return title+' '+dir+' · '+(t.frozen?'❄ ': 'Bắn lõi · ')+Math.ceil(t.duration-t.age+t.frozen)+'s'
 }
 freeze(seconds:number){if(this.target)this.target.frozen=seconds}
 reset(){
  this.target=undefined
  this.linger=this.wait=this.wave=this.strike=0
  this.gateBroken=false
 }
 trace(ray:Ray,range:number){
  const t=this.target
  if(!t)return
  const x=t.x-ray.origin.x,y=t.y-ray.origin.y,z=t.z-ray.origin.z
  const dot=ray.direction.x*x+ray.direction.y*y+ray.direction.z*z
  const disc=t.radius*t.radius-x*x-y*y-z*z+dot*dot
  if(disc<0||dot<0)return
  const d=Math.max(0,dot-Math.sqrt(disc))
  if(d<=range)return d
 }
 damage(power:number){
  const t=this.target
  if(!t||power<=0)return 0
  const hit=Math.min(t.hp,power)
  t.hp-=hit
  if(!t.hp){
   this.target=undefined
   this.message=t.kind==='claw'?'Đã đẩy lùi cự trảo':'Đã chặn đột kích'
   this.linger=1.15
  }
  return hit
 }
 private spawn(kind:Kind,side:Side,from?:Raider){
  const [hp,duration,radius]={
   climber:[54,5,1.12],ram:[90,6,1.24],intruder:[54,4,1.05],claw:[108,3.6,1.68]
  }[kind]
  this.entry=from?{x:from.x,y:from.y,z:from.z}:undefined
  this.target={kind,side,hp,maxHp:hp,x:from?.x??0,y:from?.y??0,z:from?.z??0,radius,age:0,duration,frozen:0}
 }
 update(g:Game,dt:number){
  if(g.wave<4||!g.unified||dt<=0)return 0
  const boss=g.wave===10
  if(this.wave!==g.wave){
   this.wave=g.wave
   this.strike=0
   if(boss)this.target=undefined
   this.wait=boss?1.5:2
  }
  this.linger-=dt
  if(boss&&!g.enemies.some(e=>e.id===fronts[g.campaign].boss&&e.hp>0))return 0
  if(!this.target){
   if((this.wait-=dt)>1e-8)return 0
   const side=(g.wave+Math.floor(this.strike/2))%2?1:-1
   const kind=boss?'claw':this.gateBroken?'intruder':(g.wave+this.strike)%2&&g.wave>4?'ram':'climber'
   this.spawn(kind,boss?directions[this.strike%3]:side)
   this.strike++
   this.wait=boss?1.35:7
  }
  const t=this.target!
  t.age+=Math.max(0,dt-t.frozen)
  t.frozen=Math.max(0,t.frozen-dt)
  const u=Math.min(1,t.age/t.duration)
  const a=u*u*(3-2*u)
  const claw=t.kind==='claw',ram=t.kind==='ram',inside=t.kind==='intruder'
  const depth=claw?18-5*a:ram?(g.beach?27-11*a:19-9*a):inside?9-3*a:11-2*a
  // Elevation follows the wall's eye line, including the high coastal tower.
  t.z=-depth
  t.x=t.side*depth*(claw?.53-.23*a:ram?.22:inside?.34-.22*a:.42-.13*a)
  t.y=(g.beach?beachEye:7)+depth*((g.beach?-.48:g.heaven?.19:0)+
   (claw?(t.side?.04:.18)-.12*a:ram?-.23:inside?-.12+.11*a:-.36+.42*a))
  if(ram&&!g.heaven)t.y=(g.beach?sandHeight(t.z):1)+t.radius*1.91
  if(this.entry){
   const v=Math.min(1,t.age/1.2)
   const blend=v*v*(3-2*v)
   t.x=this.entry.x+(t.x-this.entry.x)*blend
   t.y=this.entry.y+(t.y-this.entry.y)*blend
   t.z=this.entry.z+(t.z-this.entry.z)*blend
  }
  if(u<1-1e-8)return 0
  this.target=undefined
  this.linger=1.4
  if(ram||t.kind==='climber'){
   if(ram)this.gateBroken=true
   this.spawn('intruder',t.side,t)
   return ram?12:0
  }
  this.message=claw?'Cự trảo đánh trúng thành':'Địch đã lọt vào thành'
  // Experienced defenders can no longer safely ignore a succession of
  // unanswered intrusions. Freeze and intercept before the countdown ends.
  const contested=g.challenge.intensity==='veteran'&&!g.beach&&!g.mountain
  return contested?(claw?96:68):(claw?12:22)
 }
}
