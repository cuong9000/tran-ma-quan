import type {Enemy} from './game'
import {aimHeight} from './campaigns'
import balance from './balance.json'

export const strikeAt=.30,hopInterval=.14,stormEnd=1.8
export const contactTime=(index:number)=>strikeAt+hopInterval*index

// Query the visible army once. The player chooses the first target, then
// each hop is measured from the last one in world space, including height.
function lock(targets:Enemy[],aim?:(e:Enemy)=>number){
 const chosen:Enemy[]=[]
 const limit=Math.min(targets.length,balance.lightningTargets)
 while(chosen.length<limit){
  const prev=chosen[chosen.length-1]
  let best:Enemy|undefined,distance=Infinity
  for(const e of targets){
   if(chosen.includes(e))continue
   const d=prev?(e.x-prev.x)**2+(e.y-prev.y)**2+(e.z-prev.z)**2:
    aim?aim(e):-e.z
   if(d<distance||d===distance&&best&&e.uid<best.uid){
    best=e;distance=d
   }
  }
  if(!best)break
  chosen.push(best)
 }
 return chosen
}

function contact(e:Enemy){
 const sea=e.def.lane==='sea'
 return {x:e.x,y:e.y,z:e.z,offset:sea?3.6:aimHeight(e),
  reach:e.def.isBoss?2.9:sea?3.2:e.launch?.24:.72,
  air:e.def.lane==='sky',missed:false}
}

export class ThunderChain{
 age=0
 pulse=0
 hits=0
 total=0
 kills=0
 readonly ids:number[]
 readonly nodes:ReturnType<typeof contact>[]
 constructor(targets:Enemy[],aim?:(e:Enemy)=>number){
  const chosen=lock(targets,aim)
  this.ids=chosen.map(e=>e.uid)
  this.nodes=chosen.map(contact)
  this.follow(chosen)
 }
 // A retired unit may immediately be recycled. Keep the position of its
 // last discharge and never pass a pending strike to the new occupant.
 follow(army:Enemy[]){
  for(let i=0;i<this.ids.length;i++){
   const p=this.nodes[i]
   if(p.missed)continue
   for(let j=0;j<army.length;j++){
    const e=army[j]
    if(e.uid!==this.ids[i])continue
    if(e.hp&&!e.hidden){
     p.x=e.x;p.y=e.y+p.offset;p.z=e.z
    }
    break
   }
  }
 }
}
