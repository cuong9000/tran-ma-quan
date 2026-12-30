import type {Enemy} from './game'
import type {Campaign} from './campaigns'
import {bladeFlight} from './heaven'
import {sailShot} from './broadside'

export const ultimates={
 mountain:'Thiên Thạch',coast:'Song Long Châu',grove:'Đoạt Sinh',heaven:'Phượng Vũ',abyss:'Ma Đế Trấn Hồn'
}
export type Awakening={
 phase:number,age:number,left:number,hits:number,flash:number,broken:boolean
}
export const ritualFlash={broken:1.12,release:.72}
export const ritualTime=(phase:number)=>phase===2?3:3.6
export function ritualName(e:Enemy){
 switch(e.id){
  case 'mountain_king':return ultimates.mountain
  case 'hai_long_vuong':return ultimates.coast
  case 'grove_lord':return ultimates.grove
  case 'sky_phoenix':return ultimates.heaven
  default:return ultimates.abyss
 }
}
export function counter(e:Enemy,points:number){
 const a=e.awakening
 if(!a||a.left<=0||points<=0)return false
 a.hits=Math.max(0,a.hits-points)
 if(a.hits)return false
 a.left=0
 a.broken=true
 a.flash=ritualFlash.broken
 return true
}

// Existing boss logic owns HP thresholds, summons and regular attacks.
// Each new form adds a single interruptible ritual. Never reset a timer
// on subsequent frames in the same form. Ice suspends this clock too.
export function awaken(e:Enemy,dt:number){
 if(e.hp<=0||e.frozen>0||!e.phase)return
 if(!e.awakening||e.phase>e.awakening.phase){
  e.awakening={phase:e.phase,age:0,left:ritualTime(e.phase),hits:e.phase===1?3:4,broken:false,flash:0}
  return 'begin'
 }
 const a=e.awakening
 a.age+=dt
 a.flash=Math.max(0,a.flash-dt)
 if(a.left<=0)return
 a.left=Math.max(0,a.left-dt)
 if(a.left<1e-8){
  a.left=0
  a.flash=ritualFlash.release
  return 'release'
 }
}

export function unleash(zone:Campaign,e:Enemy,spawn:(id:string)=>Enemy){
 const rage=e.phase===2
 switch(zone){
  case 'coast':
   for(const side of [-1,1]){
    const pearl=spawn('naval_shell')
    pearl.launch={x:e.x+side*(rage?13:9),y:e.y+7,z:e.z+2}
    pearl.track=side
    pearl.critical=true
    sailShot(pearl)
   }
   break
  case 'mountain':
   for(const side of (rage?[-1,0,1]:[-1,1])){
    const rock=spawn('firestone')
    rock.launch={x:e.x+side*7,y:e.y+9+Math.abs(side)*1.5,z:e.z-2}
    Object.assign(rock,rock.launch)
   }
   break
  case 'heaven':
   for(let i=0,n=rage?7:5;i<n;i++){
    const sword=spawn('sky_blade')
    sword.track=i-(n-1)*.5
    sword.launch={x:e.x+sword.track*3.4,y:e.y+5-Math.abs(sword.track),z:e.z+3}
    bladeFlight(sword)
   }
   break
  case 'grove':
   // Recovery never rewinds forms or allows the same ritual twice.
   e.hp=Math.min(e.maxHp,e.hp+Math.round(e.maxHp*(rage?.055:.04)))
   return rage?42:30
  case 'abyss':
   return (rage?62:44)+8*(e.seals??0)
 }
 return 0
}
