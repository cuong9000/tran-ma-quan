import type {Enemy} from './game'

export const rainTimes=[.86,1.28,1.7] as const
export const rainEnd=rainTimes[rainTimes.length-1]+.85
export const rainPower=[1,.75,.5] as const

// Pick once at cast time. A moving target keeps its place in the formation,
// but the same pooled actor under a new uid can never inherit its hit.
export function lockSwords(army:Enemy[],mountain:boolean,visible?:(e:Enemy)=>boolean,aim?:(e:Enemy)=>number){
 const rank=army.map(e=>({
  e,threat:e.def.isBoss?3:e.critical||e.launch?2:1,
  seen:!visible||visible(e),
  distance:Math.hypot(e.x,e.y-7,e.z)+(aim?Math.min(2,aim(e))*18:0)
 }))
 rank.sort((a,b)=>b.threat-a.threat||Number(b.seen)-Number(a.seen)||a.distance-b.distance||a.e.uid-b.e.uid)
 return rank.slice(0,mountain?24:12).map(t=>t.e)
}

export class SwordRain{
 age=0
 wave=0
 hits=0
 kills=0
 total=0
 readonly ids:number[]
 constructor(targets:Enemy[]){
  this.ids=targets.map(e=>e.uid)
 }
}
