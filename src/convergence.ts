import type {Enemy} from './game'

export type Element='frost'|'storm'|'fire'|'swords'
export type Mark={element:Element,until:number}
export type Reaction={name:string,multiplier:number,element:Element}
const pairs:Record<string,[string,number]>={
 'frost-storm':['Băng Lôi',1.55],
 'frost-fire':['Băng Hỏa',1.65],
 'frost-swords':['Băng Kiếm',1.4],
 'storm-fire':['Lôi Hỏa',1.5],
 'storm-swords':['Lôi Kiếm',1.45],
 'fire-swords':['Hỏa Kiếm',1.45]
}
export const elementName={frost:'Băng',storm:'Lôi',fire:'Hỏa',swords:'Kiếm'}

// The cast locks its targets first. Combine only on contact, once per pair.
// A burn tick must never cash in a second time or repaint a consumed mark.
export function imprint(e:Enemy,element:Element,now:number):Reaction|undefined{
 if(!e.hp||e.hidden||e.launch)return
 const mark=e.mark
 if(mark&&mark.until>now+1e-8&&mark.element!==element){
  const [name,multiplier]=pairs[mark.element+'-'+element]??pairs[element+'-'+mark.element]
  e.mark=undefined
  return {name,multiplier,element}
 }
 e.mark={element,until:now+4}
}

export class Convergence{
 hits=0
 label=''
 until=0
 count=0
 note(result:Reaction,now:number){
  this.hits++
  if(this.label!==result.name||this.until<=now)this.count=0
  this.count++
  this.label=result.name
  this.until=now+1.65
 }
 text(now:number,target?:Enemy){
  if(this.until>now)return this.label+' ×'+this.count+' · Cộng hưởng'
  const mark=target?.mark
  if(!mark||!target.hp||target.hidden||mark.until<=now+1e-8)return ''
  return elementName[mark.element]+' · Phối phép khác trong '+Math.ceil(mark.until-now-1e-8)+' s'
 }
}

// The arc is reversible. Undo its last offset before the normal path
// calculation and reapply it after movement. No drift on sloping ground.
export type LaunchArc={age:number,peak:number,duration:number,lift:number}
export function launch(e:Enemy,power:number){
 if(e.hp<=0||e.def.lane!=='land'||e.def.isBoss||e.reserve||e.arrival||e.hidden||e.plunge||e.leap||e.climb||
    e.toss||e.id==='catapult'||e.id==='siege_ram'||e.id==='venom_bloom'||e.beach&&e.z< -32)return
 const peak=(e.miniBoss||e.id==='bull_demon'?.46:1.62)*Math.min(1,Math.max(.25,power))
 e.toss={age:0,peak,duration:Math.sqrt(8*peak/20),lift:0}
}
export function stepArc(e:Enemy,dt:number){
 const arc=e.toss
 if(!arc)return
 arc.age+=dt
 if(arc.age>=arc.duration){e.toss=undefined;return}
 const t=arc.age/arc.duration
 arc.lift=4*arc.peak*t*(1-t)
 e.y+=arc.lift
}
