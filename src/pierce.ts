import type {Vector3} from 'three'
import type {Enemy} from './game'

export const arrowLimit=5
export type ArrowContact={enemy:Enemy,point:Vector3,distance:number,weak:boolean}

function blocks(e:Enemy){
 return !!(e.def.isBoss||e.launch||e.guards||e.seals||e.id==='abyss_ward'||e.id==='sword_circle')
}

// Merge model, crawler and reserve intersections in distance order. A shield
// or a full line shortens the remaining search, even across different batches.
export class PiercingLine {
 private readonly ordered:ArrowContact[]=[]
 private readonly spare:ArrowContact[]=[]
 private range=0
 get hits():readonly ArrowContact[]{return this.ordered}
 get limit(){return this.range}
 reset(range:number){
  this.range=range
  while(this.ordered.length)this.spare.push(this.ordered.pop()!)
 }
 add(enemy:Enemy,point:Vector3,distance:number,weak=false){
  if(!enemy.hp||enemy.hidden||!(distance>0&&distance<=this.range))return
  const hits=this.ordered
  let index=0
  while(index<hits.length&&hits[index].distance<=distance){
   if(hits[index].enemy===enemy||blocks(hits[index].enemy))return
   index++
  }
  if(index===arrowLimit)return
  const old=hits.findIndex(h=>h.enemy===enemy)
  const slot=old>=0?hits.splice(old,1)[0]:this.spare.pop()??{point:point.clone(),enemy,distance,weak}
  slot.enemy=enemy
  slot.point.copy(point)
  slot.distance=distance
  slot.weak=weak
  hits.splice(index,0,slot)
  const stop=blocks(enemy)
  const cap=stop?index+1:arrowLimit
  while(hits.length>cap)this.spare.push(hits.pop()!)
  if(stop||hits.length===arrowLimit)this.range=hits[hits.length-1].distance
 }
}
