import type {Enemy} from './game'

// Camera yaw is positive toward the causeway at negative world X.
export function panOf(enemy:Pick<Enemy,'x'|'z'>,yaw:number){
 const angle=Math.atan2(enemy.x,-enemy.z)+yaw*Math.PI/180
 return Math.max(-.88,Math.min(.88,Math.sin(angle)*1.72))
}

// Roll about the sight line. The centre ray stays fixed during the impulse.
export class ImpactRoll{
 private trauma=0
 private age=0
 kick(strength:number){
  this.trauma=Math.min(1,this.trauma+strength)
 }
 update(dt:number,enabled:boolean){
  if(!enabled){this.trauma=this.age=0;return 0}
  const k=this.trauma
  if(!k)return 0
  const roll=.011*k*k*(.72*Math.cos(73*this.age)+.28*Math.cos(117*this.age))
  this.age+=dt
  this.trauma=Math.max(0,k-dt*3.5)
  if(!this.trauma)this.age=0
  return roll
 }
}
