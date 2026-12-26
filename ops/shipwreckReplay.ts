import * as T from 'three'
import {Game,type Enemy} from '../src/game'
import {centre} from '../src/cannon'
import {pose,Departures} from '../src/actors'
import {junk} from '../src/junk'
import {marine} from '../src/marines'
import {unitRanks} from '../src/unitRanks'
import {rider} from '../src/rider'
import {reserveModels} from '../src/reserveModels'
import {spindrift} from '../src/spindrift'
import {createPyro} from '../src/pyro'
import {broadsideFx} from '../src/broadsideFx'
import type {DepthUniforms} from '../src/post'

export const start=9.8,impact=12.24,end=19.3
export type SceneId='thuyen-chim'|'do-bo'|'cung-thu'
// Repeatable close-ups of three landings. Use the live simulation and
// pooled Three.js models. No save, test hooks, remote assets or player input.
export function replay(scene:T.Scene,layer:T.Group,depth:DepthUniforms,camera=new T.PerspectiveCamera(40,1,.05,550)){
 const actors=new Map<number,T.Group>(),idle=new Map<string,T.Group[]>()
 const ranks=unitRanks(scene),fleet=reserveModels(scene),spray=spindrift(scene)
 const pyro=createPyro(layer,depth)
 const shots=broadsideFx(layer)
 function release(m:T.Group){
  m.removeFromParent()
  idle.get(m.name)!.push(m)
 }
 const departures=new Departures(release)
 let g:Game,ship:Enemy,time=start,view:SceneId='thuyen-chim'
 const at=new T.Vector3()
 function reset(next:SceneId=view){
  view=next
  for(const m of actors.values())release(m)
  actors.clear()
  departures.update(0,true)
  fleet.update([],false,0,true)
  pyro.update(0,true)
  time=start
  g=new Game()
  g.startPass('coast')
  if(view==='do-bo')g.wave=3
  if(view==='cung-thu')g.wave=2
  g.next()
  ship=g.enemies.find(e=>e.landing&&e.track===0)!
  if(view!=='thuyen-chim'){
   g.update(view==='do-bo'?start-8:7.2)
   return
  }
  g.hit(ship,1,false)
  g.update(2)
  g.hit(ship,1,false)
  g.update(start-2)
  g.onSink=e=>{
   const model=actors.get(e.uid)!
   pose(model,e,false)
   actors.delete(e.uid)
   departures.retire(model,e.uid,impact,true)
   pyro.explode(at.set(e.x,e.y+1.4,e.z),'ship',e.heading)
   pyro.wreckage.sink(e)
  }
 }
 function frame(seconds:number,aspect:number,low:boolean){
  const next=Math.min(end,time+seconds)
  const hit=view==='thuyen-chim'&&time<impact&&next>=impact
  if(hit){
   g.update(impact-time)
   g.detonate(centre(ship),ship)
  }
  const dt=next-(hit?impact:time)
  if(dt>0)g.update(dt)
  time=next
  const army=g.enemies
  departures.update(time,false)
  ranks.clear()
  fleet.update(army,false,time)
  for(const [uid,m] of actors)if(!army.some(e=>e.uid===uid)){
   actors.delete(uid)
   release(m)
  }
  for(const e of army){
   if(e.reserve||(!e.landing&&e.id!=='light_warship'&&!e.beach))continue
   const foot=e.beach&&e.id!=='cavalry'
   let m=actors.get(e.uid)
   if(!m){
    if(!idle.has(e.id))idle.set(e.id,[])
    m=idle.get(e.id)!.pop()??(foot?marine(e.id==='archer'):e.beach?rider():junk(!!e.landing,!!e.landing))
    m.userData.enemy=e
    m.name=e.id
    actors.set(e.uid,m)
    if(!e.beach)scene.add(m)
   }
   pose(m,e,false)
   m.updateMatrixWorld()
   if(e.beach)ranks.add(m,e)
  }
  spray(army,false,low)
  shots.update(true,army,false)
  pyro.wreckage.update(dt,army,time,0,low)
  pyro.update(dt,false,undefined,false,low)
  const follow=view==='do-bo'?T.MathUtils.smoothstep(time,impact-.44,impact+3.2):T.MathUtils.smoothstep(time,impact+.25,impact+4.7)
  const approach=1-T.MathUtils.smoothstep(time,start,11.55)
  camera.aspect=aspect
  camera.fov=Math.max(40,Math.min(88,360/Math.PI*Math.atan(.412/aspect)))
  if(view==='cung-thu'){
   // Track the first archer down the middle, then pull back above the
   // infantry line to reveal the rest of the volley.
   const target=army.find(e=>e.id==='archer'&&Math.abs(e.track)<2)!
   const pull=T.MathUtils.smoothstep(time-start,4.7,8.9)
   const enter=1-T.MathUtils.smoothstep(time-start,0,2.3)
   // Look between the two shield files as they overtake the archer.
   camera.position.set(target.x-1.86-pull*3.44,3.63+enter*2.8+pull*7.87,target.z+4.12+enter*4+pull*14.08)
   camera.lookAt(target.x,target.y+1.16+pull*2,target.z+pull*2)
  }else if(view==='do-bo'){
   camera.position.set(6.1-follow*4.9,7.85+follow*3.3,-25.5+follow*25)
   camera.lookAt(0,2.85-.56*follow,-43.4-approach*12+follow*27)
  }else{
   camera.position.set(8.1-follow*3,7.85+follow*4,-25.5+follow*21)
   camera.lookAt(0,2.49-1.53*follow,-43.4-approach*12+follow*14)
  }
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  return army
 }
 reset()
 frame(0,16/9,false)
 return {camera,frame,reset,get time(){return time},get wood(){return pyro.wreckage.count},get volley(){return shots.count}}
}
