import * as T from 'three'
import type {createForge} from './evolution'
import type {Workshop} from './workshop'

// Reuse the combat WebGL context. Only the five small thumbnails need readback.
// Cache those once per weapon. The rotating model goes straight to the screen.
export function showcase(renderer:T.WebGLRenderer,forge:ReturnType<typeof createForge>,ui:Workshop){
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
 let frame:HTMLElement|null=null
 return {
  clear(){
   if(!frame)return
   frame=null
   renderer.domElement.classList.remove('forge-scene')
  },
  refresh(){
   frame=document.getElementById('showcase')
   renderer.domElement.classList.toggle('forge-scene',!!frame)
   if(frame)thumbs()
  },
  render(time:number){
   if(!frame)return false
   const {width,height,left,bottom}=frame.getBoundingClientRect()
   renderer.info.reset()
   renderer.setViewport(left,innerHeight-bottom,width,height)
   forge.render(renderer,ui.weapon,ui.tier,time,width/height)
   renderer.setViewport(0,0,innerWidth,innerHeight)
   return true
  }
 }
}
