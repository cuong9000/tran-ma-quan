import * as T from 'three'
import {Game} from './game'
import {campaignNames,type Campaign} from './campaigns'
import {passageSky} from './passageSky'
import {arrivalFlight} from './arrivalFlight'
import type {world} from './world'
import type {fieldRelics} from './fieldRelics'
import {atlasFleet} from './atlasFleet'
import {waterLevel} from './shore'
import type {wind} from './wind'
import type {Portal} from './portal'
import './passage.css'

const arrivalSeconds=2.25
const clearWeather={storm:0,flare:0,rage:0}

export function flightFrame(elapsed:number,close:boolean){
 const approach=close?1.05:1.42
 const crossed=elapsed-approach
 const landing=T.MathUtils.clamp(crossed/arrivalSeconds,0,1)
 // Keep the two scenes completely occluded for a few frames at the hand-off.
 const veil=crossed<0?T.MathUtils.smoothstep(crossed,-.48,-.055):
   1-T.MathUtils.smoothstep(crossed,.04,.54)
 return {landing,veil,field:crossed>=0,dolly:Math.min(1,elapsed/approach),
  title:T.MathUtils.smoothstep(crossed,-.05,.45)*(1-T.MathUtils.smoothstep(landing,.8,1)),
  progress:Math.min(1,elapsed/(approach+arrivalSeconds))}
}

// Render only scenery from the real play scene, with a dedicated camera.
// Stale troops, projectile trails and the player's gun must never enter this shot.
export function showScenery(scene:T.Scene,scenery:Set<T.Object3D>,accents:ReadonlyArray<T.Object3D|undefined>,draw:()=>void){
 const masked:T.Object3D[]=[]
 for(const item of scene.children)if(item.visible&&!scenery.has(item)&&!accents.includes(item)){
  item.visible=false
  masked.push(item)
 }
 try{draw()}finally{for(const item of masked)item.visible=true}
}

export function createPassage(main:HTMLElement,scene:T.Scene,environment:ReturnType<typeof world>,
 landmarks:ReturnType<typeof fieldRelics>,breeze:ReturnType<typeof wind>,portal:Portal){
 let boats:ReturnType<typeof atlasFleet>|undefined
 const sky=passageSky(),camera=new T.PerspectiveCamera(55,1,.05,550)
 const overlay=document.createElement('div')
 overlay.id='passage'
 overlay.hidden=true
 overlay.setAttribute('role','dialog')
 overlay.setAttribute('aria-modal','true')
 overlay.setAttribute('aria-labelledby','arrival-title')
 overlay.innerHTML=`<button type="button" class="passage-back" data-a="passage-back">
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 5l-7 7 7 7M4 12h17"/></svg>Về bản đồ</button>
  <button type="button" class="passage-skip" data-a="passage-skip">Bỏ qua
   <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5l8 7-8 7m9-14 8 7-8 7"/></svg></button>
  <div class="passage-place"><div class="passage-mark" aria-hidden="true"></div>
  <h2 id="arrival-title"></h2><span></span></div><i aria-hidden="true"></i>`
 const skip=overlay.querySelector<HTMLButtonElement>('.passage-skip')!
 document.body.appendChild(overlay)
 let trip:{preview:Game,close:boolean,seconds:number,path:ReturnType<typeof arrivalFlight>,enter:()=>void}|undefined
 function end(enter:boolean){
  const current=trip
  if(!current)return
  trip=undefined
  overlay.hidden=true
  main.inert=false
  main.classList.remove('departing')
  portal.resetView()
  if(enter)current.enter()
  else main.querySelector<HTMLElement>('.map-pin[aria-pressed=true]')?.focus({preventScroll:true})
 }
 return {
  get active(){return !!trip},
  get status(){
   if(!trip)return
   const {seconds,close,preview}=trip
   return {zone:preview.campaign,seconds,...flightFrame(seconds,close)}
  },
  begin(zone:Campaign,unified:boolean,enter:()=>void){
   if(trip)return
   // The preview supplies terrain/weather flags only. No live save is loaded,
   // no waves are started and no gameplay input is routed until end(true).
   const preview=new Game()
   preview.campaign=zone
   preview.unified=unified
   preview.state='preparation'
   trip={preview,seconds:0,close:portal.close,enter,path:arrivalFlight(zone,unified)}
   overlay.dataset.zone=zone
   overlay.querySelector('h2')!.textContent=campaignNames[zone]
   overlay.querySelector('.passage-place span')!.textContent=main.querySelector('.land-kind')!.textContent
   overlay.querySelector('.passage-mark')!.replaceChildren(main.querySelector('.atlas-crest svg')!.cloneNode(true))
   overlay.style.setProperty('--arrival','0')
   overlay.style.setProperty('--travel','0')
   main.inert=true
   main.classList.add('departing')
   overlay.hidden=false
   skip.focus({preventScroll:true})
  },
  skip(){end(true)},
  cancel(){end(false)},
  render(renderer:T.WebGLRenderer,dt:number,reduced:boolean,quality:number){
   if(!trip||document.hidden)return
   if(reduced){end(true);return}
   const {preview,close,path}=trip
   const zone=preview.campaign,low=quality===0
   const seconds=trip.seconds+=dt
   const frame=flightFrame(seconds,close)
   if(frame.landing>=1){end(true);return}
   if(frame.field){
    renderer.info.reset()
    camera.aspect=innerWidth/innerHeight
    path(frame.landing,camera)
    environment.surfaceLight.value.set(0,0,0,0)
    environment.animate(seconds,preview.enemies,clearWeather,zone,false,false,preview,low)
    const model=landmarks.update(zone,seconds,preview.unified,low,false)
    const air=breeze.update(zone,seconds,true,low,0)
    // Carry the red sails of the miniature bay into the full-size coastline.
    if(zone==='coast'&&preview.unified){
     boats??=atlasFleet(undefined,[[10,-65,5.7,.44],[-18,-82,4.6,-.32],[3,-96,4.5,.52],[22,-86,4.2,.47]],waterLevel)
     boats.update(seconds)
     scene.add(boats.fleet)
    }
    try{
     showScenery(scene,environment.scenery,[model,air,boats?.fleet],()=>renderer.render(scene,camera))
    }finally{boats?.fleet.removeFromParent()}
   }else portal.render(renderer,dt,false,quality,frame.dolly)
   sky.render(renderer,zone,frame.veil,seconds,low)
   overlay.style.setProperty('--arrival',String(frame.title))
   overlay.style.setProperty('--travel',String(frame.progress))
  },
  dispose(){
   end(false);sky.dispose();overlay.remove()
   if(boats){boats.fleet.dispose();boats.fleet.geometry.dispose();boats.fleet.material.dispose()}
  }
 }
}
