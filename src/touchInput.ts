type Controls={
 active:()=>boolean
 fire:(down:boolean,cancelled:boolean)=>void
 zoom:(down:boolean)=>void
 aim:(x:number,y:number,touch:boolean)=>void
}

// Each gesture has one owner. A synthetic mouseup after a touch on the
// canvas or a skill must not release the other thumb's fire button.
export function bindBattleInput(doc:Document,win:Window,canvas:HTMLCanvasElement,controls:Controls){
 let drag=-1,x=0,y=0,fire=-1,mouse=-1
 function reset(){
  drag=fire=mouse=-1
  controls.fire(false,true)
  controls.zoom(false)
 }
 function press(id:number){
  if(fire!==-1)return
  fire=id
  controls.fire(true,false)
 }
 function release(id:number,cancelled:boolean){
  if(id===-1||id!==fire)return
  fire=-1
  // A genuine tap can start and finish before the next animation frame.
  controls.fire(false,cancelled)
 }
 doc.addEventListener('pointerdown',e=>{
  if(!controls.active())return
  if(e.target===canvas&&e.pointerType==='touch'){
   if(drag!==-1)return
   drag=e.pointerId;x=e.clientX;y=e.clientY
   return
  }
  if(e.target!==canvas&&(e.target as HTMLElement)?.dataset?.a!=='fire')return
  if(e.pointerType==='mouse')mouse=e.pointerId
  if(e.button===0)press(e.pointerId)
  if(e.button===2)controls.zoom(true)
 })
 doc.addEventListener('pointermove',e=>{
  if(!controls.active())return
  if(e.pointerType!=='touch'){
   if(drag===-1)controls.aim(e.movementX,e.movementY,false)
  }else if(drag===e.pointerId){
   controls.aim(e.clientX-x,e.clientY-y,true)
   x=e.clientX;y=e.clientY
  }
 })
 function finish(e:PointerEvent){
  if(e.pointerId===drag)drag=-1
  const cancelled=e.type!=='pointerup'
  release(e.pointerId,cancelled)
  if(e.pointerId===mouse){
   mouse=-1
   if(cancelled||e.button===2)controls.zoom(false)
  }else if(e.button===2)controls.zoom(false)
 }
 doc.addEventListener('pointerup',finish)
 doc.addEventListener('pointercancel',finish)
 doc.addEventListener('lostpointercapture',finish)
 // Pointer events cover only the first press and last release of a mouse
 // chord. Track the intermediate button even under pointer lock.
 doc.addEventListener('mousedown',e=>{
  if(mouse===-1||!controls.active()||e.target!==canvas||(e.buttons&3)!==3)return
  if(e.button===0)press(mouse)
  if(e.button===2)controls.zoom(true)
 })
 doc.addEventListener('mouseup',e=>{
  if(mouse===-1)return
  if(e.button===0)release(mouse,false)
  if(e.button===2)controls.zoom(false)
 })
 win.addEventListener('blur',reset)
 win.addEventListener('pagehide',reset)
 win.addEventListener('resize',reset)
 win.screen.orientation?.addEventListener('change',reset)
 return reset
}
