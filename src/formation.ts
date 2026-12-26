import type {Enemy} from './game'
import {files} from './campaigns'
import {siege} from './balance.json'

// Troops cross the open ground at a run, then slow to attack speed.
// Integrate a partial step at the change of pace, without snapping position.
export function approach(e:Enemy,dt:number,speed:number){
 const boundary=e.id==='vanguard'?30:e.id==='cavalry'?36:e.id==='bull_demon'?41:e.id==='catapult'?e.stop!:65
 const run=e.id==='vanguard'?6.65:e.id==='catapult'?7.7:e.def.behavior==='siege_ram'?6.2:8
 const sprint=Math.min(dt,Math.max(0,-e.z-boundary)/run)
 return sprint*run+(dt-sprint)*speed
}

export class Formation{
 private counts=new Map<string,number>()
 private front=new Map<number,number>()
 reset(){this.counts.clear()}

 place(e:Enemy,wave:number){
  const n=this.counts.get(e.id)??0
  this.counts.set(e.id,n+1)
  switch(e.id){
   case 'vanguard':{
    const row=Math.floor(n/files.length)
    e.track=files[n%files.length]
    e.offset=((row*5+e.track*9+72)%12-5.5)/12
    e.z=-101-row*3.65-(n*7%13)*.16
    break
   }
   case 'cavalry':
    e.track=wave===10?-3:[0,-3,3][n%3]
    e.z=wave===10?-65:-95-n*1.14
    break
   case 'catapult':
    e.track=n?-2.8:-6.6
    e.stop=n?52:38
    e.z=n?-133:-98
    break
   case 'bull_demon':
    e.track=n?-3.8:3.8
    e.stop=siege.bullStop
    e.z=n?-123:-105
    break
   case 'siege_ram':e.track=n?-6.2:6.2;e.z=-96;break
   case 'mountain_king':e.track=3.5;e.z=-96;break
   default:
    e.track=wave===10?-6+n*1.6:[-5,-2,2,5][n%4]
    if(wave!==10||e.id==='archer'&&n<3)e.z=-110
  }
 }

 // Only the front of a file can attack. Take a snapshot before movement so
 // opening one gap cannot teleport the whole column in a single frame.
 advance(enemies:Enemy[]){
  this.front.clear()
  for(const e of enemies){
   if(e.id==='cavalry')this.front.set(e.track,-e.z+3)
   if(e.def.behavior==='siege_ram'){
    // Keep the ramming head exposed by reserving its approach.
    for(const file of files)if(Math.abs(file-e.track)<1.55)
     this.front.set(file,-e.z+4)
   }
  }
  for(const e of enemies)if(e.id==='vanguard'){
   e.stop=Math.max(12,Math.min(-e.z,this.front.get(e.track)??12))
   this.front.set(e.track,-e.z+2.45)
  }
 }
}
