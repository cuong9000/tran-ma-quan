import {displayed} from './i18n'
import type {PerspectiveCamera,Scene} from 'three'
import {aftermath} from './aftermath'
import {duration,unlock,defeatDuration} from './afterFlight'
import {campaignNames,type Campaign} from './campaigns'
import type {Wreck} from './game'
import './victoryTour.css'

// Count visible real seconds independently of simulation speed and its frame cap.
export function victoryTour(scene:Scene,camera:PerspectiveCamera,onFinish:()=>void){
 const ruins=aftermath(scene)
 const overlay=document.createElement('button')
 overlay.id='aftermath'
 overlay.type='button'
 overlay.hidden=true
 overlay.innerHTML='<span></span><strong></strong><small></small><em></em><i></i>'
 const hint=overlay.querySelector('em')!
 document.body.append(overlay)
 let elapsed=0,clock=0,fov=0,length=duration
 const position=camera.position.clone(),rotation=camera.quaternion.clone()
 function advance(){
  const now=performance.now()
  if(clock)elapsed+=(now-clock)/1000
  clock=now
 }
 function reset(){
  if(overlay.hidden)return
  overlay.hidden=true
  clock=0
  ruins.end()
  camera.position.copy(position)
  camera.quaternion.copy(rotation)
  camera.fov=fov
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
 }
 function skip(){
  if(overlay.hidden||document.hidden)return
  advance()
  if(elapsed>=unlock){reset();onFinish()}
 }
 overlay.onclick=e=>{e.stopPropagation();skip()}
 return {
  get active(){return !overlay.hidden},
  get seconds(){return overlay.hidden?0:elapsed},
  begin(region:Campaign,wrecks:Wreck[],beach=false,low=false,lost=false,kills=0,wave=10,boss=false){
   position.copy(camera.position)
   rotation.copy(camera.quaternion)
   fov=camera.fov
   ruins.begin(region,wrecks,beach,low,lost)
   length=lost?defeatDuration:duration
   overlay.classList.toggle('lost',lost)
   overlay.querySelector('span')!.textContent=lost?'Thất thủ':'Đại thắng'
   overlay.querySelector('small')!.textContent=(lost?'Vỡ phòng tuyến · Đợt '+wave:boss?'Đã hạ chủ tướng':'Đã giữ vững cửa ải')+
    (kills?' · Hạ '+kills+' địch':'')
   elapsed=clock=0
   overlay.querySelector('strong')!.textContent=campaignNames[region]
   overlay.hidden=false
   overlay.focus({preventScroll:true})
  },
  update(reduced:boolean,paused:boolean){
   if(paused||document.hidden)clock=0
   else advance()
   if(elapsed>=length){reset();onFinish();return}
   overlay.style.setProperty('--progress',String(reduced?0:elapsed/length))
   const locked=elapsed<unlock
   const label=locked?'Bỏ qua sau '+Math.ceil(unlock-elapsed)+' giây':'Chạm để bỏ qua  ›'
   if(hint.textContent!==displayed(label)){
    hint.textContent=label
    overlay.setAttribute('aria-disabled',String(locked))
   }
   ruins.update(elapsed,camera,reduced)
  },
  pause(){clock=0},
  skip,reset,
  dispose(){reset();overlay.remove()}
 }
}
