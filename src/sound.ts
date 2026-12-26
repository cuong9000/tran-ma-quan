import {makeFoley,type FoleyId} from './foley'
import type {Game} from './game'
import type {Preferences} from './preferences'

type Track='lanterns'|'siege'|'tempest'
type Sample='gate'|'sea'|'blast'|'boss'
type Cue=Sample|FoleyId
type Voice={source:AudioBufferSourceNode,gain:GainNode}
type Song=Voice & {name:Track}
const samples=new Set<Cue>(['gate','sea','blast','boss'])
const level:Record<Cue,number>={
 tap:.25,back:.23,draw:.39,load:.35,ready:.28,hit:.32,critical:.72,bolt:.52,bow:.68,
 ice:.79,thunder:.76,march:.55,danger:.83,screech:.54,ratchet:.78,forge:.67,loot:.42,win:.78,loss:.73,
 gate:.61,sea:1.12,blast:.87,boss:.85
}
const gap:Partial<Record<Cue,number>>={tap:.05,gate:.38,march:2.8,sea:2.8,hit:.07,danger:1.2}
export function scoreFor(state:Game['state'],wave:number):Track|null{
 if(state==='victory'||state==='defeat')return null
 if(state==='combat'||state==='paused')return wave===10?'tempest':'siege'
 return 'lanterns'
}

function createBus(){
 const ctx=new AudioContext()
 const master=ctx.createGain(),music=ctx.createGain(),effects=ctx.createGain()
 const limiter=ctx.createDynamicsCompressor()
 limiter.threshold.value=-7
 limiter.knee.value=5
 limiter.ratio.value=12
 limiter.attack.value=.003
 limiter.release.value=.2
 music.connect(master)
 effects.connect(master)
 master.connect(limiter).connect(ctx.destination)
 return {ctx,master,music,effects}
}

function ramp(node:GainNode,value:number,duration=.03){
 const now=node.context.currentTime,param=node.gain
 const start=param.value
 param.cancelScheduledValues(now)
 param.setValueAtTime(start,now)
 param.linearRampToValueAtTime(value,now+duration)
}
function fadeOut({source,gain}:Voice,time:number){
 ramp(gain,0,time)
 source.stop(source.context.currentTime+time+.01)
}

export function soundtrack(prefs:Preferences,notify:(message:string)=>void){
 let bus:ReturnType<typeof createBus>|undefined
 let current:Song|undefined,loading:Track|undefined
 let target:Track|null='lanterns',paused=false,options=false
 let generation=0,disposed=false
 const clips=new Map<string,Promise<AudioBuffer|undefined>>()
 const active=new Set<Voice>()
 const recent=new Map<Cue,number>()
 const controller=new AbortController()
 const signal=controller.signal
 let notice=''
 function warn(message:string){
  if(disposed)return
  notice=message
  notify(message)
 }
 function load(name:Sample|Track){
  const cached=clips.get(name)
  if(cached)return cached
  const ctx=bus!.ctx
  const result=fetch(import.meta.env.BASE_URL+name+'.wav',{signal})
   .then(r=>{if(!r.ok)throw Error(String(r.status));return r.arrayBuffer()})
   .then(bytes=>ctx.decodeAudioData(bytes))
   .catch(()=>{
    warn('Không tải được một phần âm thanh. Bạn vẫn có thể chơi.')
    return undefined
   })
  clips.set(name,result)
  return result
 }
 function syncTrack(){
  if(!bus||disposed)return
  if(current&&current.name!==target){
   fadeOut(current,.6);current=undefined
  }
  if(!target||current||loading===target||!prefs.music||prefs.muted||!prefs.volume||document.hidden)return
  const name=loading=target
  const {ctx,music}=bus
  load(name).then(buffer=>{
   if(loading===name)loading=undefined
   if(!buffer||name!==target||current||disposed||document.hidden||!prefs.music||prefs.muted||!prefs.volume)return
   const source=ctx.createBufferSource(),gain=ctx.createGain()
   source.buffer=buffer
   source.loop=true
   gain.gain.value=0
   source.connect(gain).connect(music)
   source.start()
   ramp(gain,1,.48)
   current={name,source,gain}
  })
 }
 function silenceEffects(){
  generation++
  for(const v of active)fadeOut(v,.025)
  active.clear()
  recent.clear()
 }
 function mix(){
  if(!bus)return
  const {master,music,effects}=bus
  ramp(master,prefs.muted?0:prefs.volume)
  ramp(music,prefs.music*(paused&&!options?.15:.68))
  ramp(effects,prefs.sfx)
  if(prefs.muted||!prefs.volume||!prefs.sfx)silenceEffects()
  syncTrack()
 }
 function scene(state:Game['state'],wave:number,settings:boolean){
  const next=scoreFor(state,wave),pause=state==='paused'
  if(target===next&&paused===pause&&options===settings)return
  if(pause&&!paused||next!==target&&next!==null)silenceEffects()
  target=next;paused=pause;options=settings
  mix()
 }
 function unlock(){
  if(disposed||document.hidden)return
  try{
   if(!bus){
    bus=createBus()
    bus.master.gain.value=0
    mix()
   }
   if(bus.ctx.state!=='running'&&bus.ctx.state!=='closed'){
    void bus.ctx.resume().catch(()=>warn('Chạm vào màn hình để bật âm thanh.'))
   }
  }catch{warn('Trình duyệt chưa hỗ trợ âm thanh trong game.')}
 }
 function play(id:Cue,pan=0,speed=1){
  if(!bus||disposed||prefs.muted||!prefs.volume||!prefs.sfx||document.hidden)return
  const {ctx,effects}=bus
  const now=ctx.currentTime,token=generation
  if(now-(recent.get(id)??-10)<(gap[id]??.025))return
  recent.set(id,now)
  function start(buffer?:AudioBuffer){
   if(!buffer||disposed||generation!==token||document.hidden||ctx.currentTime-now>.8)return
   if(active.size>=12){
    const oldest=active.values().next().value!
    fadeOut(oldest,.02)
    active.delete(oldest)
   }
   const source=ctx.createBufferSource(),gain=ctx.createGain()
   source.buffer=buffer
   source.playbackRate.value=speed
   gain.gain.value=level[id]
   source.connect(gain)
   if(pan&&ctx.createStereoPanner){
    const panner=ctx.createStereoPanner()
    panner.pan.value=Math.max(-1,Math.min(1,pan))
    gain.connect(panner).connect(effects)
   }else gain.connect(effects)
   const voice={source,gain}
   active.add(voice)
   source.onended=()=>active.delete(voice)
   source.start()
  }
  if(samples.has(id))void load(id as Sample).then(start)
  else start(makeFoley(ctx,id as FoleyId))
 }
 function prepare(wave:number){
  if(!bus||!prefs.volume||prefs.muted||!prefs.sfx)return
  void load('blast');void load('gate')
  if(wave>=3)void load('sea')
  if(wave===10)void load('boss')
 }
 function visibility(){
  if(!bus)return
  if(document.hidden){
   silenceEffects()
   void bus.ctx.suspend().catch(()=>{})
  }else{
   unlock()
   syncTrack()
  }
 }
 function dispose(){
  disposed=true
  controller.abort()
  if(bus)void bus.ctx.close().catch(()=>{})
 }
 // Touch activation may be granted on pointerup only. Keep these listeners
 // for returning iOS tabs where an interrupted context needs a fresh gesture.
 for(const type of ['pointerdown','pointerup','keydown','click']){
  window.addEventListener(type,unlock,{capture:true,signal})
 }
 document.addEventListener('visibilitychange',visibility,{signal})
 return {play,scene,mix,prepare,dispose,get notice(){return notice},get started(){return !!bus}}
}
