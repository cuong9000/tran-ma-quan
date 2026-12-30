import * as T from 'three'
import {wardSlot} from './spiritWard'
import {wardOrder} from './defensePlan'

// One painted mountain pass shared by all three dioramas. Crop to the mist
// and terrace, leaving the hall's indoor pillars out of the frame.
function mountainPass(){
 const canvas=document.createElement('canvas')
 canvas.width=768;canvas.height=1080
 const ctx=canvas.getContext('2d')!
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 const image=new Image()
 function paint(){
  const w=canvas.width,h=canvas.height
  ctx.fillStyle='#122736'
  ctx.fillRect(0,0,w,h)
  if(image.naturalWidth){
   const iw=image.naturalWidth,ih=image.naturalHeight
   ctx.drawImage(image,iw*.478,ih*.018,iw*.391,ih*.967,0,0,w,h)
  }
  const night=ctx.createLinearGradient(0,0,0,h)
  night.addColorStop(0,'#030e21db')
  night.addColorStop(.43,'#0b234576')
  night.addColorStop(.76,'#506cab51')
  night.addColorStop(1,'#051124a4')
  ctx.fillStyle=night
  ctx.fillRect(0,0,w,h)
  const edge=ctx.createRadialGradient(w*.5,h*.54,w*.31,w*.5,h*.54,w*.91)
  edge.addColorStop(0,'#0b122500');edge.addColorStop(1,'#030b1aca')
  ctx.fillStyle=edge
  ctx.fillRect(0,0,w,h)
  map.needsUpdate=true
 }
 paint()
 image.onload=paint
 image.src=import.meta.env.BASE_URL+'guardian-hall.webp'
 return {map,dispose(){image.onload=null;map.dispose()}}
}

export function wardGallery(environment:T.Texture){
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,55)
 const models=new T.Group()
 const slots=wardOrder.map(()=>wardSlot(models))
 const sky=new T.HemisphereLight(0xd6eaff,0x8e7793,.66)
 const key=new T.DirectionalLight(0xffe4be,2.8)
 const rim=new T.DirectionalLight(0xbadaff,2.77)
 key.position.set(5,7,3)
 rim.position.set(-5,3,-4)
 scene.environment=environment
 scene.environmentIntensity=.136
 scene.add(sky,key,rim,models)
 const ground=new T.Mesh(new T.PlaneGeometry(5.6,5.6),new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:`varying vec2 v;
   void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 v;
   void main(){gl_FragColor=vec4(.015,.026,.06,.92*(1.-smoothstep(.245,.5,length(v-.5))));}`
 }))
 ground.rotation.x=-Math.PI/2
 scene.add(ground)
 const center=new T.Vector3(0,3.14,0)
 camera.position.set(-3.2,3.82,19).add(center)
 camera.lookAt(center)
 const viewport=new T.Vector4(),clip=new T.Vector4(),color=new T.Color()
 let panels:HTMLElement[]=[]
 let backdrop:ReturnType<typeof mountainPass>|undefined
 return {
  refresh(){
   panels=Array.from(document.querySelectorAll('.ward-art'))
   if(!panels.length)for(const slot of slots)slot.clear()
  },
  render(renderer:T.WebGLRenderer,level:number,time:number,quiet:boolean){
   if(!panels.length)return
   backdrop??=mountainPass()
   scene.background=backdrop.map
   const scissor=renderer.getScissorTest(),alpha=renderer.getClearAlpha()
   renderer.getViewport(viewport);renderer.getScissor(clip);renderer.getClearColor(color)
   const auto=renderer.info.autoReset
   renderer.info.autoReset=false
   renderer.info.reset()
   try{
    renderer.setScissorTest(false)
    renderer.setClearColor(0x070f1d,1)
    renderer.clear()
    renderer.setScissorTest(true)
    const rigs=slots.map((slot,j)=>slot.show(wardOrder[j],level))
    for(const rig of rigs)rig.root.visible=false
    for(let j=0;j<panels.length;j++){
     const box=panels[j].getBoundingClientRect()
     const w=Math.ceil(box.width),h=Math.ceil(box.height)
     if(!w||!h)continue
     const x=Math.floor(box.left),y=Math.floor(innerHeight-box.bottom)
     const scale=Math.max(7.38/h,5.25/w)
     camera.left=-(camera.right=w*scale/2)
     camera.bottom=-(camera.top=h*scale/2)
     camera.updateProjectionMatrix()
     renderer.setViewport(x,y,w,h)
     renderer.setScissor(x,y,w,h)
     rigs[j].root.visible=true
     rigs[j].update(time,quiet,false)
     renderer.render(scene,camera)
     rigs[j].root.visible=false
    }
   }finally{
    renderer.info.autoReset=auto
    renderer.setClearColor(color,alpha)
    renderer.setViewport(viewport)
    renderer.setScissor(clip)
    renderer.setScissorTest(scissor)
   }
  },
  dispose(){
   for(const slot of slots)slot.clear()
   backdrop?.dispose()
   ground.geometry.dispose()
   ground.material.dispose()
  }
 }
}
