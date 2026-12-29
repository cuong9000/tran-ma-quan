import type {Game,Enemy} from './game'
import type {Tower,TowerImpact} from './command'
import type {Raider} from './breach'
import {aimHeight} from './campaigns'
import {canAim,type Point,type Hit} from './guardianCombat'
import {rampartPosition} from './rampart'
import {towerSkills} from './balance.json'

const {pierce,thunder,ice,flame}=towerSkills
export type TowerStatus={slowed?:number,towerBurn?:number}
type Fire=Point&{age:number,duration:number,radius:number}
type Burn={uid?:number,raider?:Raider,age:number}
const center=(e:Enemy)=>({x:e.x,y:e.y+aimHeight(e),z:e.z})

// Slow the unit's own clock, never the player's spells, damage ticks or freeze timer.
export function towerStep(target:({frozen:number}&TowerStatus)|undefined,dt:number){
 if(!target?.slowed)return dt
 const active=Math.min(dt,target.slowed)
 target.slowed=target.slowed>dt+1e-8?target.slowed-dt:undefined
 return target.frozen>0?dt:dt-active*ice.slow
}
function chill(e:(Enemy|Raider)&TowerStatus,freeze:boolean){
 const duration='def' in e&&e.def.isBoss?ice.bossDuration:ice.duration
 if(freeze)e.frozen=Math.max(e.frozen,duration)
 else e.slowed=Math.max(e.slowed??0,duration)
}

// Resolve all secondary contacts before a lethal hit can recycle an enemy object.
// Chain lightning searches from the previous contact; area attacks stay centered.
function nearby(g:Game,p:Point,radius:number,limit:number,origin?:Enemy,chain=false){
 const targets:Enemy[]=[]
 while(targets.length<limit){
  let nearest:Enemy|undefined,best=radius*radius
  for(const e of g.enemies){
   if(e===origin||!canAim(e)||targets.includes(e))continue
   const d=(e.x-p.x)**2+(e.y+aimHeight(e)-p.y)**2+(e.z-p.z)**2
   if(d<=best){best=d;nearest=e}
  }
  if(!nearest)break
  targets.push(nearest)
  if(chain)p=center(nearest)
 }
 return targets
}
function behind(g:Game,p:Point,site:number,origin?:Enemy){
 const from=rampartPosition(g.campaign,site)
 const x=p.x-from.x,z=p.z-from.z,d=Math.hypot(x,z)
 if(!d)return []
 const contacts:{e:Enemy,along:number}[]=[]
 for(const e of g.enemies){
  if(e===origin||!canAim(e)||Math.abs(e.y+aimHeight(e)-p.y)>pierce.height)continue
  const dx=e.x-p.x,dz=e.z-p.z,along=(dx*x+dz*z)/d
  if(along<=0||along>pierce.length||Math.abs(dx*z-dz*x)>pierce.width*d)continue
  contacts.push({e,along})
 }
 return contacts.sort((a,b)=>a.along-b.along).slice(0,pierce.extra).map(v=>v.e)
}
const ticks=(age:number)=>Math.floor((age+1e-8)/flame.interval)

export class TowerEffects{
 readonly fires:Fire[]=[]
 private burns:Burn[]=[]
 reset(){this.fires.length=this.burns.length=0}

 impact(g:Game,hit:Hit,e:Enemy|undefined,t:Raider|undefined,damage:number,p:Point,art:Tower,level:number,site=0){
  const event:TowerImpact={x:p.x,y:p.y,z:p.z,age:0,art,level}
  let others:Enemy[]=[],power=0
  if(art==='arrow'&&level===3){
   others=behind(g,p,site,e)
   power=Math.round(damage*pierce.scale)
  }
  if(art==='thunder'&&level>1){
   const chain=level===2
   if(!chain)event.radius=thunder.radius
   others=nearby(g,p,thunder.radius,chain?thunder.hops:thunder.targets-1,e,chain)
   power=Math.round(damage*thunder.scale)
  }
  if(art==='ice'){
   if(level>1){
    event.radius=ice.radius
    others=nearby(g,p,ice.radius,ice.targets-1,e)
   }
   const target=e??t
   if(target)chill(target,level===3)
   for(const other of others)chill(other,level===3)
  }
  if(art==='flame'&&level===2){
   const target:(Enemy|Raider)&TowerStatus|undefined=e??t
   if(target){
    const previous=this.burns.find(b=>e?b.uid===e.uid:b.raider===t)
    if(previous)previous.age=0
    else this.burns.push({age:0,uid:e?.uid,raider:t})
    target.towerBurn=flame.interval*flame.burnTicks
   }
  }
  if(art==='flame'&&level===3){
   event.radius=flame.radius
   this.fires.push({x:p.x,y:p.y,z:p.z,age:0,duration:flame.interval*flame.fieldTicks,radius:flame.radius})
  }
  if(others.length)event.splashes=others.map(center)
  if(art!=='arrow'||level===3)g.command.towerImpacts.push(event)
  if(t)g.breach.damage(damage)
  else if(e)hit(g,e,damage)
  if(power)for(const other of others){
   if(g.state!=='combat')return
   hit(g,other,power)
  }
 }

 update(g:Game,dt:number,hit:Hit){
  // Hỏa II follows a live UID, separate from the player's weapon burn.
  for(let i=this.burns.length-1;i>=0;i--){
   const b=this.burns[i]
   const e=b.uid===undefined?undefined:g.enemies.find(e=>e.uid===b.uid)
   const target:((Enemy|Raider)&TowerStatus)|undefined=e??(g.breach.target===b.raider?b.raider:undefined)
   if(!target){this.burns.splice(i,1);continue}
   const before=ticks(b.age),after=Math.min(flame.burnTicks,ticks(b.age+=dt))
   const done=after===flame.burnTicks
   target.towerBurn=done?undefined:flame.burnTicks*flame.interval-b.age
   if(done)this.burns.splice(i,1)
   for(let j=before;j<after;j++){
    if(e&&e.uid===b.uid&&canAim(e))hit(g,e,flame.burnDamage)
    else if(b.raider&&b.raider===g.breach.target)g.breach.damage(flame.burnDamage)
    if(g.state!=='combat')return
   }
  }
  // Hỏa III checks current occupants at every pulse, including late arrivals.
  for(let i=this.fires.length-1;i>=0;i--){
   const f=this.fires[i],before=ticks(f.age),after=Math.min(flame.fieldTicks,ticks(f.age+=dt))
   if(after===flame.fieldTicks)this.fires.splice(i,1)
   for(let j=before;j<after;j++){
    const t=g.breach.target
    const close=t&&(t.x-f.x)**2+(t.y-f.y)**2+(t.z-f.z)**2<=f.radius*f.radius
    if(close)g.breach.damage(flame.fieldDamage)
    for(const e of nearby(g,f,f.radius,flame.targets-(close?1:0))){
     hit(g,e,flame.fieldDamage)
     if(g.state!=='combat')return
    }
   }
  }
 }
}
