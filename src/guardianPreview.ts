import * as T from 'three'
import type {SummonId} from './command'
import {guardianKit,dragon,tiger,phoenix,turtle,immortal} from './guardianModels'

const actors={dragon,tiger,phoenix,turtle,immortal}
const hues={dragon:0x49ffe7,tiger:0xffdf93,phoenix:0xff7224,turtle:0x52baff,immortal:0xacf5ff}
const tau=Math.PI*2

// One etched disc, shared by all five models. Its radial divisions and eight
// trigrams rotate in world space independently of the character.
function dial(){
 const sheet=document.createElement('canvas')
 sheet.width=sheet.height=1024
 const ctx=sheet.getContext('2d')!
 ctx.translate(512,512)
 const radial=ctx.createRadialGradient(0,0,0,0,0,512)
 for(const [pos,col] of [[0,'#fdffeb'],[.08,'#77ffe5'],[.49,'#137676'],[.76,'#092832'],[.95,'#274751'],[1,'#071723']] as const)
  radial.addColorStop(pos,col)
 ctx.fillStyle=radial
 ctx.fillRect(-512,-512,1024,1024)
 function ring(r:number,w:number,c:string){
  ctx.strokeStyle=c;ctx.lineWidth=w
  ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.stroke()
 }
 for(const r of [96,167,252,288,304,398,413,475,499])ring(r,r===499?10:4,'#ffce79')
 for(const r of [107,244,274,467])ring(r,5,'#8affed')
 for(let i=0;i<96;i++){
  ctx.fillStyle=i%4?'#f3c580':'#fff0ba'
  ctx.fillRect(-3,425,6,i%4?18:32)
  if(!(i%12)){
   for(let j=0;j<3;j++){
    const y=322+j*22
    if((i/12)&(1<<j)){
     ctx.fillRect(-51,y,41,11);ctx.fillRect(10,y,41,11)
    }else ctx.fillRect(-51,y,102,11)
   }
   ctx.strokeStyle='#ffed9f';ctx.lineWidth=4
   ctx.beginPath();ctx.moveTo(0,243);ctx.lineTo(-64,151);ctx.lineTo(0,58);ctx.lineTo(64,151);ctx.closePath();ctx.stroke()
  }
  ctx.rotate(tau/96)
 }
 const map=new T.CanvasTexture(sheet)
 map.colorSpace=T.SRGBColorSpace
 map.anisotropy=4
 return map
}

function gallery(environment:T.Texture){
 const scene=new T.Scene(),root=new T.Group(),camera=new T.OrthographicCamera(-4,4,2,-2,.1,40)
 scene.environment=environment;scene.environmentIntensity=.68
 const key=new T.DirectionalLight(0xffefdb,1.55),rim=new T.DirectionalLight(0xafffff,2.4)
 key.position.set(4,6,4);rim.position.set(-2,3,-3)
 const glow=new T.PointLight(0xffffff,4,6,1.7)
 glow.position.set(0,-1.76,1.1)
 scene.add(root,key,rim,glow,new T.HemisphereLight(0xc2e7ff,0x656584,.55))
 const kit=guardianKit(root)
 const map=dial(),plate=new T.Mesh(new T.CylinderGeometry(3.27,3.38,.18,96),new T.MeshStandardMaterial({color:0xa97b37,roughness:.28,metalness:.8}))
 const sigil=new T.Mesh(new T.CircleGeometry(3.27,96),new T.MeshBasicMaterial({map,toneMapped:false}))
 sigil.rotation.x=-Math.PI/2
 sigil.position.y=.092
 plate.add(sigil);scene.add(plate)
 const veil=new T.Mesh(new T.PlaneGeometry(7.1,2.2),new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{light:{value:glow.color}},
  vertexShader:`
   varying vec2 v;
   void main(){
    v=uv-.5;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   uniform vec3 light;
   varying vec2 v;
   void main(){
    float haze=exp(-22.*v.x*v.x-28.*v.y*v.y);
    float line=exp(-16.*v.x*v.x-720.*v.y*v.y);
    gl_FragColor=vec4(mix(light,vec3(1.),line),haze*.44+line*.46);
    #include <colorspace_fragment>
   }`
 }))
 veil.position.set(0,-1.42,2.9)
 scene.add(veil)
 const lip=new T.Mesh(new T.TorusGeometry(3.25,.028,6,96),new T.MeshBasicMaterial({color:0xffda91}))
 lip.rotation.x=Math.PI/2
 lip.position.y=.09
 plate.add(lip)
 camera.position.set(0,1.64,14)
 camera.lookAt(0,0,0)
 function draw(id:SummonId,age:number,yaw:number,pitch:number,low:boolean,quiet:boolean,aspect:number){
  const half=Math.max(2.39,3.42/aspect)
  camera.left=-half*aspect;camera.right=-camera.left
  camera.top=half-.24;camera.bottom=-half-.24
  camera.updateProjectionMatrix()
  const t=quiet?.25:age
  const motion=quiet?0:Math.sin(t*1.36)
  plate.position.y=-1.94
  sigil.rotation.z=t*.16
  glow.color.setHex(hues[id])
  root.rotation.set(pitch,yaw+.095*motion,0,'XYZ')
  root.position.y=.05*motion-(id==='phoenix'?.18:0)
  root.scale.setScalar(id==='phoenix'?.91:id==='immortal'?.85:id==='turtle'?.94:1)
  kit.begin()
  kit.space.identity()
  actors[id](kit,t,.28+.21*motion,low)
  if(!quiet){
   for(let i=0;i<(low?12:36);i++){
    const u=(i*.38197+t*.26)%1,a=i*2.37+t*.44
    const x=2.63*Math.cos(a),y=u*3.47-1.84,z=1.51*Math.sin(a)
    kit.flare(i%3?hues[id]:0xffedac,x,y,z,x+.029,y+.079,z,.025*Math.sin(u*Math.PI))
   }
   if(id==='dragon'){
    // Thin forked arcs hug the outside of the coil, away from the eyes.
    for(const side of [-1,1]){
     let x=side*1.61,y=side>0?.36:.94
     for(let i=1;i<=12;i++){
      const u=i/12,f=t*8+i*17*side
      const nx=side*(1.61+Math.sin(u*2.35)*1.17)+.14*Math.sin(f)
      const ny=(side>0?.36:.94)*(1-u)-1.78*u+.08*Math.sin(f*.55)
      kit.line(i%3?0xa5fff8:0x40eaff,x,y,0,nx,ny,0,.009+.004*Math.sin(f))
      if(i%4===3)kit.flare(0x5ffafa,nx,ny,0,nx+.28*side,ny+.19*Math.cos(f),0,.019)
      x=nx;y=ny
     }
    }
   }
   for(let i=0;i<(low?8:22);i++){
    const a=i*2.4+t*.41,r=2.82+.27*Math.cos(i)
    const x=r*Math.cos(a),z=r*Math.sin(a),y=-1.82+.19*Math.sin(i+t*2)
    kit.flare(hues[id],x,y,z,x,y+.14+.07*Math.sin(t*2+i),z,.025)
   }
  }
  kit.end()
 }
 return {scene,camera,draw,dispose(){
  kit.dispose()
  for(const m of [sigil,plate,lip,veil]){m.geometry.dispose();m.material.dispose()}
  map.dispose()
 }}
}

// Runs only while the battle is paused. No second context, copy of combat
// state, GPU readback, or simulation time is needed for the turntable.
export function guardianPreview(renderer:T.WebGLRenderer,environment:T.Texture){
 let frame:HTMLElement|undefined,view:ReturnType<typeof gallery>|undefined,combatRatio=1
 let id:SummonId='dragon',age=0,yaw=0,pitch=0,drag=-1,x=0,y=0,dirty=true
 const canvas=renderer.domElement
 function cancel(){
  const pointer=drag
  drag=-1
  if(pointer>=0&&frame?.hasPointerCapture(pointer))frame.releasePointerCapture(pointer)
  frame?.classList.remove('holding')
 }
 function select(key:SummonId){
  cancel()
  id=key;age=0;pitch=0;yaw=id==='phoenix'?-1:-.48;dirty=true
  if(frame)frame.dataset.guardian=id
 }
 function close(){
  if(!frame)return
  cancel()
  window.removeEventListener('blur',cancel)
  document.removeEventListener('visibilitychange',cancel)
  canvas.classList.remove('summoning')
  if(renderer.getPixelRatio()!==combatRatio)renderer.setPixelRatio(combatRatio)
  frame=undefined
 }
 function rotate(dx:number,dy:number){
  yaw+=dx;pitch=T.MathUtils.clamp(pitch+dy,-.56,.56);dirty=true
 }
 function open(el:HTMLElement,key:SummonId){
  close()
  frame=el
  view??=gallery(environment)
  combatRatio=renderer.getPixelRatio()
  canvas.classList.add('summoning')
  select(key)
  window.addEventListener('blur',cancel)
  document.addEventListener('visibilitychange',cancel)
  el.onpointerdown=e=>{
   if(drag!==-1||e.button!==0)return
   drag=e.pointerId;x=e.clientX;y=e.clientY
   el.setPointerCapture(drag);el.classList.add('holding')
  }
  el.onpointermove=e=>{
   if(e.pointerId!==drag)return
   rotate((e.clientX-x)*tau/Math.max(240,el.clientWidth),(e.clientY-y)*.005)
   x=e.clientX;y=e.clientY
  }
  el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{if(e.pointerId===drag)cancel()}
  el.onkeydown=e=>{
   if(e.key==='Home')select(id)
   else if(e.key==='ArrowRight'||e.key==='ArrowLeft')rotate(e.key==='ArrowRight'?.25:-.25,0)
   else if(e.key==='ArrowUp'||e.key==='ArrowDown')rotate(0,e.key==='ArrowDown'?.14:-.14)
   else return
   e.preventDefault()
  }
 }
 let lastRect='',wasQuiet=false
 return {open,close,select,render(dt:number,quiet:boolean,low:boolean){
  if(!view||!frame)return
  // The low tier scales battles down to 65%. The single model can afford
  // native CSS resolution, even after a resize resets the battle DPR.
  if(renderer.getPixelRatio()<1)renderer.setPixelRatio(1)
  const {left,bottom,width,height}=frame.getBoundingClientRect()
  if(!height||!width)return
  const rect=[left,bottom,width,height,canvas.width,canvas.height].join()
  if(!dirty&&wasQuiet&&quiet&&lastRect===rect)return
  dirty=false;wasQuiet=quiet;lastRect=rect
  age+=dt
  view.draw(id,age,yaw,pitch,low,quiet,width/height)
  renderer.info.reset()
  renderer.setViewport(left,innerHeight-bottom,width,height)
  try{renderer.render(view.scene,view.camera)}
  finally{renderer.setViewport(0,0,innerWidth,innerHeight)}
 },dispose(){close();view?.dispose()}}
}
