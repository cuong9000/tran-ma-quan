import * as T from 'three'
import type {createForge} from './evolution'
import type {Workshop} from './workshop'
import {blessingDeck} from './blessingDeck'

// Reuse the combat WebGL context. Only the five small thumbnails need readback.
// Cache those once per weapon. The rotating model goes straight to the screen.
export function showcase(renderer:T.WebGLRenderer,forge:ReturnType<typeof createForge>,workshop:Workshop,environment:T.Texture){
 let ui:{weapon:number,tier:number,forged?:boolean}=workshop
 const deck=blessingDeck(environment)
 const images=new Map<number,string>()
 const w=216,h=108
 const bytes=new Uint8Array(w*h*4)
 const tmp=document.createElement('canvas')
 tmp.width=w;tmp.height=h
 const ctx=tmp.getContext('2d')!
 const pixels=ctx.createImageData(w,h)
 function thumbs(){
  let target:T.WebGLRenderTarget|undefined
  document.querySelectorAll<HTMLImageElement>('.tiers img').forEach((img,j)=>{
   const key=ui.weapon*10+j+1
   if(!images.has(key)){
    if(!target){
     target=new T.WebGLRenderTarget(w,h,{samples:2})
     target.texture.colorSpace=T.SRGBColorSpace
     renderer.setRenderTarget(target)
    }
    forge.render(renderer,ui.weapon,j+1,0,w/h)
    renderer.readRenderTargetPixels(target,0,0,w,h,bytes)
    for(let y=0;y<h;y++)pixels.data.set(bytes.subarray(y*w*4,(y+1)*w*4),(h-y-1)*w*4)
    ctx.putImageData(pixels,0,0)
    images.set(key,tmp.toDataURL())
   }
   img.src=images.get(key)!
  })
  renderer.setRenderTarget(null)
  target?.dispose()
 }
 const reduced=matchMedia('(prefers-reduced-motion:reduce)')
 let frame:HTMLElement|null=null,intermission=false,quiet=false
 let combatRatio:number|undefined
 let weapon=-1,age=0,purchaseAge=9,drag=-1,x=0,y=0
 let aimX=0,aimY=0,lastDrag=0,moving=false
 const view={yaw:0,pitch:0,zoom:1,flash:0,dialTime:0,region:'coast'}
 function reset(){
  aimX=aimY=0
  moving=false
  age=0
  if(quiet)view.yaw=view.pitch=0
 }
 // The single model and base stay sharp even on the 65% battle setting.
 // Restore the battle resolution before handing the canvas to another scene.
 function restoreResolution(){
  if(combatRatio!==undefined&&renderer.getPixelRatio()===1)renderer.setPixelRatio(combatRatio)
  combatRatio=undefined
 }
 function cancel(){
  if(drag===-1)return
  const id=drag
  drag=-1
  if(frame?.hasPointerCapture(id))frame.releasePointerCapture(id)
  frame?.classList.remove('holding')
 }
 window.addEventListener('blur',cancel)
 document.addEventListener('visibilitychange',cancel)
 function orbit(){
  const target=frame!
  target.onpointerdown=e=>{
   if(e.button!==0||drag>=0)return
   drag=e.pointerId
   x=e.clientX;y=e.clientY
   target.setPointerCapture(drag)
   target.classList.add('holding')
  }
  target.onpointermove=e=>{
   if(e.pointerId!==drag)return
   const speed=4/Math.max(220,Math.min(550,target.clientWidth))
   aimX+=(e.clientX-x)*speed
   aimY=T.MathUtils.clamp(aimY+(e.clientY-y)*speed,-1.4,1.4)
   x=e.clientX;y=e.clientY
   lastDrag=age;moving=true
  }
  target.onpointerup=target.onpointercancel=target.onlostpointercapture=e=>{
   if(e.pointerId===drag)cancel()
  }
  target.onkeydown=e=>{
   if(e.key==='Home')reset()
   else if(e.key.startsWith('Arrow')){
    aimX+=(Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft'))*.21
    aimY=T.MathUtils.clamp(aimY+(Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp'))*.17,-1.4,1.4)
    lastDrag=age;moving=true
   }else return
   e.preventDefault()
  }

 }
 return {
  clear(){
   if(!intermission)return
   cancel()
   restoreResolution()
   intermission=false;frame=null;weapon=-1
   deck.clear()
   renderer.domElement.classList.remove('forge-scene','reward-scene')
  },
  refresh(source:typeof ui=workshop){
   ui=source
   cancel()
   intermission=true
   const initial=!frame
   frame=document.getElementById('showcase')
   renderer.domElement.classList.toggle('forge-scene',!!frame)
   renderer.domElement.classList.toggle('reward-scene',!frame)
   if(!frame)restoreResolution()
   deck.refresh(!frame&&ui===workshop?workshop.absorbed:undefined)
   if(frame){
    view.region=renderer.domElement.dataset.region??'coast'
    if(initial||weapon!==ui.weapon){
     reset();view.yaw=view.pitch=0;weapon=ui.weapon
    }
    purchaseAge=ui.forged?0:9
    thumbs()
    orbit()
   }
  },
  render(dt:number,reduce:boolean,frozen:boolean){
   if(!intermission)return false
   quiet=reduce||reduced.matches
   renderer.info.reset()
   if(!frame)return deck.render(renderer,dt,quiet||frozen)
   if(renderer.getPixelRatio()<1){
    combatRatio=renderer.getPixelRatio()
    renderer.setPixelRatio(1)
   }
   const {width,height,left,bottom}=frame.getBoundingClientRect()
   if(width<1||height<1)return false
   age+=dt;purchaseAge+=dt
   const blend=quiet||frozen?1:1-Math.exp(-dt*19)
   view.yaw+=(aimX-view.yaw)*blend
   view.pitch+=(aimY-view.pitch)*blend
   view.flash=quiet||frozen?0:Math.max(0,1-purchaseAge*1.4)**2
   view.zoom=1+(quiet||frozen?0:.052*Math.sin(Math.min(1,purchaseAge*1.7)*Math.PI))
   renderer.setViewport(left,innerHeight-bottom,width,height)
   const t=quiet||frozen?0:moving?Math.max(0,age-lastDrag-3):age
   view.dialTime=quiet||frozen?0:view.dialTime+dt
   forge.render(renderer,ui.weapon,ui.tier,t,width/height,view)
   renderer.setViewport(0,0,innerWidth,innerHeight)
   return true
  },
  dispose(){
   window.removeEventListener('blur',cancel)
   document.removeEventListener('visibilitychange',cancel)
   restoreResolution()
   deck.dispose()
   forge.dispose()
  }
 }
}
