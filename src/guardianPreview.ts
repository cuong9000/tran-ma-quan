import * as T from 'three'
import type {SummonId} from './command'
import {guardianKit,dragon,tiger,phoenix,turtle,immortal} from './guardianModels'
import {stance,survivalArt} from './guardianArts'
import {skillDuration} from './guardianCombat'

const actors={dragon,tiger,phoenix,turtle,immortal}
const hues={dragon:0x49ffe7,tiger:0xffdf93,phoenix:0xff7224,turtle:0x52baff,immortal:0xacf5ff}
const tau=Math.PI*2

const viewAngle={dragon:-.32,tiger:-.59,immortal:-.99,phoenix:-1,turtle:-.54}
const smooth=T.MathUtils.smoothstep
// Gilt sun rays and the flying bird frieze of a Đông Sơn bronze drum.
function dial(){
 const sheet=document.createElement('canvas')
 sheet.width=sheet.height=1024
 const ctx=sheet.getContext('2d')!
 ctx.translate(512,512)
 const radial=ctx.createRadialGradient(0,0,0,0,0,512)
 for(const [pos,col] of [[0,'#655444'],[.42,'#463832'],[.76,'#24272e'],[.95,'#433931'],[1,'#071723']] as const)
  radial.addColorStop(pos,col)
 ctx.fillStyle=radial
 ctx.fillRect(-512,-512,1024,1024)
 function ring(r:number,w:number,c:string){
  ctx.strokeStyle=c;ctx.lineWidth=w
  ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.stroke()
 }
 for(const r of [96,167,252,288,304,398,413,475,499])ring(r,r===499?10:4,'#ffce79')
 for(const r of [107,244,274,467])ring(r,5,'#a87842')
 for(let i=0;i<96;i++){
  ctx.fillStyle=i%4?'#f3c580':'#fff0ba'
  ctx.fillRect(-3,425,6,i%4?18:32)
  if(!(i%6)){
   ctx.fillStyle='#dcad67'
   ctx.fill(new Path2D('M0 0 L-24 79 0 242 24 79Z'))
   ctx.fill(new Path2D('M-72 333 L-32 334 Q-16 361 24 349 L55 316 36 352 69 354 31 361 Q-3 382-26 350 L-37 340Z M-14 352 L-34 396 21 353Z'))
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
 scene.environment=environment;scene.environmentIntensity=.44
 const key=new T.DirectionalLight(0xfff2db,1.87),rim=new T.DirectionalLight(0xffd99c,3.48)
 key.position.set(4,6,3);rim.position.set(-4,2,-3)
 const glow=new T.PointLight(0xffffff,1,6,1.7)
 glow.position.set(0,-1.76,1.1)
 scene.add(root,key,rim,glow,new T.HemisphereLight(0xc2e7ff,0x4d4657,.39))
 const kit=guardianKit(root)
 const map=dial(),plate=new T.Mesh(new T.CylinderGeometry(3.27,3.38,.18,96),new T.MeshStandardMaterial({color:0x4b3e38,roughness:.33,metalness:.6}))
 // Incised border and dark flutes wrap the plinth all the way round.
 plate.material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec2 vDrum;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n vDrum=uv;')
  shader.fragmentShader='varying vec2 vDrum;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 cell=vec2(fract(vDrum.x*56.),vDrum.y);
   float flutes=abs(cell.x-.5);
   float edge=abs(cell.y-.5);
   float band=smoothstep(.32,.38,edge)+smoothstep(.35,.4,flutes);
   float mark=1.-smoothstep(.023,.051,abs(flutes+edge*.54-.19));
   diffuseColor.rgb=mix(vec3(.021,.032,.043),vec3(.78,.41,.12),min(1.,band+mark*.64));
  `)
 }
 const heat={value:0}
 const sigil=new T.Mesh(new T.CircleGeometry(3.27,96),new T.MeshBasicMaterial({map,toneMapped:false}))
 sigil.material.onBeforeCompile=shader=>{
  shader.uniforms.heat=heat
  shader.uniforms.hue={value:glow.color}
  shader.fragmentShader='uniform float heat; uniform vec3 hue;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec2 p=vMapUv-.5;
   float r=length(p);
   float inlay=smoothstep(.3,.76,diffuseColor.r);
   float wave=exp(-66.*pow(abs(r-heat*.44),2.));
   diffuseColor.rgb*=.64+.32*smoothstep(.19,.5,r)+.08*sin(158.*p.x+sin(87.*p.y));
   diffuseColor.rgb+=hue*heat*(.14+inlay)*(.24+.91*wave);
  `)
 }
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
 veil.position.set(0,-1.91,2.9)
 scene.add(veil)
 const lip=new T.Mesh(new T.TorusGeometry(3.25,.028,6,96),new T.MeshBasicMaterial({color:0xffda91}))
 lip.rotation.x=Math.PI/2
 lip.position.y=.09
 plate.add(lip)
 const paws=[new T.Vector2(),new T.Vector2(),new T.Vector2(),new T.Vector2()]
 const shadow=new T.Mesh(new T.PlaneGeometry(6.8,3.2),new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{paws:{value:paws},weight:{value:0}},
  vertexShader:'varying vec2 v; void main(){ v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader:`
   varying vec2 v;
   uniform vec2 paws[4];
   uniform float weight;
   void main(){
    float darkness=.86*exp(-.33*v.x*v.x-1.72*v.y*v.y);
    for(int i=0;i<4;i++){
     vec2 p=(v-paws[i])*vec2(2.8,4.3);
     darkness=max(darkness,weight*exp(-.62*dot(p,p)));
    }
    gl_FragColor=vec4(.006,.004,.009,darkness);
   }`
 }))
 shadow.rotation.x=-Math.PI/2
 scene.add(shadow)
 camera.position.set(0,2.1,14)
 camera.lookAt(0,0,0)
 function draw(id:SummonId,age:number,yaw:number,pitch:number,low:boolean,quiet:boolean,aspect:number,zoom:boolean,demo:number,art:boolean){
  // Frame the head and shoulders during inspection. Return to full length
  // during a skill so the fan of swords and both hands stay visible.
  const portrait=zoom&&id==='immortal'&&demo<0
  const half=portrait?Math.max(.557,.63/aspect):Math.max(2.24,3.45/aspect)/(zoom&&id!=='immortal'?1.36:1)
  camera.left=-half*aspect;camera.right=-camera.left
  const center=portrait?1.142*Math.cos(pitch+.149)-.086:zoom&&id!=='immortal'?.12:-.135
  camera.top=half+center;camera.bottom=center-half
  camera.updateProjectionMatrix()
  const t=quiet?.25:age
  const motion=quiet?0:Math.sin(t*1.36)
  const stage=-1.56
  plate.position.y=stage-.092
  plate.scale.x=Math.max(1,Math.min(1.45,aspect*.598))
  const attack=demo>=0&&!art
  const preview=demo>=0&&art
  const time=preview?(quiet?.44:demo<1?demo-.23:.77+(skillDuration[id]-.77)*smooth(demo,1,2.32)):-1
  const powerUp=stance(id,time)
  const phase=attack?demo:0
  const power=attack?(quiet?.85:smooth(phase,.28,.64)*(1-smooth(phase,.79,1.48))):0
  const awaken=attack?(quiet?.82:smooth(phase,.03,.48)*(1-smooth(phase,.92,1.58))):
   preview?(quiet?.75:Math.max(powerUp*.94,smooth(demo,0,.22)*(1-smooth(demo,.25,.84)))):0
  const spring=attack&&!quiet?Math.sin(Math.PI*smooth(phase,.29,.89)):0
  heat.value=awaken
  shadow.position.y=stage+.009
  shadow.rotation.z=yaw+.026*motion
  shadow.scale.x=id==='immortal'?.47:1
  veil.visible=(attack||preview)&&!quiet
  glow.intensity=.18+power*3.1+powerUp*1.75
  scene.environmentIntensity=.36-.15*awaken
  rim.intensity=3.48+1.82*awaken
  key.position.set(portrait?2:4,portrait?3:6,portrait?6:3)
  glow.color.setHex(hues[id])
  const scale={tiger:1.24,immortal:1.072,dragon:1.035,turtle:1.01,phoenix:.964}[id]
  root.rotation.set(pitch,yaw+.026*motion,0,'XYZ')
  root.position.x=id==='tiger'?.26*power-.1:0
  root.position.y=id==='tiger'?stage+1.255*scale+spring*.128:
   id==='immortal'?stage+1.427*scale:id==='turtle'?stage+1.40*scale:
   id==='phoenix'?stage+1.57*scale+power*.08:-.14+.08*motion
  if(preview&&!quiet&&id==='phoenix')root.position.y+=powerUp*(smooth(time,.23,.76)*.52-.24)
  if(preview&&!quiet&&id==='tiger')root.rotation.z=.08*powerUp
  else root.rotation.z=0
  root.scale.setScalar(scale*(1-.13*powerUp))
  shadow.position.x=root.position.x
  shadow.material.uniforms.weight.value=0
  if(id==='tiger'||id==='turtle'){
   shadow.material.uniforms.weight.value=.96*(1-power)*(1-Math.abs(pitch)*1.73)
   for(let i=0;i<4;i++){
    const s=i%2===0?1:-1
    const foot=id==='tiger'?(i<2?(s>0?1.48:1.04):(s>0?-1.63:-.84)):
     -.24+(i<2?1:-1)*1.44-s*.127
    paws[i].set((foot+.14)*scale,-s*scale*(id==='turtle'?1.16:i<2?.498:.392))
   }
  }
  kit.begin(awaken,id==='tiger'?0xff9b27:hues[id],powerUp)
  kit.space.identity()
  actors[id](kit,t,power,low,true)
  if(powerUp>0)survivalArt(kit,id,time,low)
  if(attack&&!quiet&&power>0){
   // The same articulated strike pose as combat, on the paused turntable.
   const hue=hues[id],r=.45+power*1.88
   if(id==='tiger')for(let i=-1;i<=1;i++){
    const x=1.89-.123*i,y=-.527+.125*i
    for(let j=0;j<12;j++){
     const a=j*.139,b=a+.139
     const width=power*.024*Math.sin((j+.5)*Math.PI/12)
     kit.line(hue,x+.7*Math.cos(a),y-.687*Math.sin(a),.55+i*.102,
      x+.7*Math.cos(b),y-.687*Math.sin(b),.55+i*.102,width)
    }
   }
   if(id==='turtle')for(let i=0;i<5;i++)for(let j=0;j<22;j++){
    const a=j*Math.PI/22,b=a+Math.PI/22,d=i*Math.PI/5
    kit.line(hue,r*Math.cos(a)*Math.cos(d),r*Math.sin(a)-.7,r*Math.cos(a)*Math.sin(d),
     r*Math.cos(b)*Math.cos(d),r*Math.sin(b)-.7,r*Math.cos(b)*Math.sin(d),.016*power)
   }
   if(id==='phoenix')for(let i=-2;i<=2;i++){
    const x=1.29+.88*power,z=i*.69,y=.57-1.54*power
    kit.flare(0xff4b12,x-.64,y+.72,z*.7,x,y,z,.119*power)
    kit.line(0xffdd56,x-.3,y+.39,z*.87,x,y,z,.029*power)
   }
   if(id==='dragon')for(let i=0;i<3;i++)for(let j=0;j<10;j++){
    const x=2.5+.04*j,y=.22-.142*j,z=.058*j*(i-1)
    kit.line(hue,x,y,z,x+.04,y-.142,z+.058*(i-1),.023*power)
   }
  }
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
 return {scene,camera,draw,root,dispose(){
  kit.dispose()
  for(const m of [sigil,plate,lip,veil,shadow]){m.geometry.dispose();m.material.dispose()}
  map.dispose()
 }}
}

// Used before deployment and during the command pause. No second context, copy of combat
// state, GPU readback, or simulation time is needed for the turntable.
export function guardianPreview(renderer:T.WebGLRenderer,environment:T.Texture){
 let frame:HTMLElement|undefined,view:ReturnType<typeof gallery>|undefined,combatRatio=1
 let id:SummonId='dragon',age=0,yaw=0,pitch=0,drag=-1,x=0,y=0,dirty=true
 const canvas=renderer.domElement
 let enlarged=false,demo=-1,art=false
 function buttons(){
  const panel=frame?.closest('.command-sheet')
  panel?.querySelector('[data-a="guardian-zoom"]')?.setAttribute('aria-pressed',String(enlarged))
  panel?.querySelector('[data-a="guardian-skill"]')?.setAttribute('aria-pressed',String(!art&&demo>=0))
  const special=panel?.querySelector('[data-a="guardian-art"]')
  if(special){
   special.setAttribute('aria-pressed',String(art&&demo>=0))
   special.querySelector('b')!.textContent=art&&demo>=0?'Dừng xem':'Xem tuyệt kỹ'
  }
  dirty=true
 }
 function zoom(){enlarged=!enlarged;buttons()}
 function skill(survival=false){demo=demo>=0&&survival===art?-1:0;art=survival;buttons()}
 function cancel(){
  const pointer=drag
  drag=-1
  if(pointer>=0&&frame?.hasPointerCapture(pointer))frame.releasePointerCapture(pointer)
  frame?.classList.remove('holding')
 }
 function select(key:SummonId){
  cancel()
  id=key;age=0;pitch=0;yaw=viewAngle[id]
  enlarged=false;demo=-1;buttons()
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
 return {open,close,select,zoom,skill,render(dt:number,quiet:boolean,low:boolean){
  if(!view||!frame)return
  // The low tier scales battles down to 65%. The single model can afford
  // native CSS resolution, even after a resize resets the battle DPR.
  if(renderer.getPixelRatio()<1)renderer.setPixelRatio(1)
  const {left,bottom,width,height}=frame.getBoundingClientRect()
  if(!height||!width)return
  const rect=[left,bottom,width,height,canvas.width,canvas.height].join()
  if(demo>=0&&(demo+=dt)>=(art?2.44:1.68)){demo=-1;buttons()}
  if(!dirty&&wasQuiet&&quiet&&lastRect===rect&&!view.root.userData.loaded)return
  view.root.userData.loaded=false
  dirty=false;wasQuiet=quiet;lastRect=rect
  age+=dt
  view.draw(id,age,yaw,pitch,low,quiet,width/height,enlarged,demo,art)
  renderer.info.reset()
  renderer.setViewport(left,innerHeight-bottom,width,height)
  renderer.clear()
  renderer.setScissor(left,innerHeight-bottom,width,height)
  renderer.setScissorTest(true)
  try{renderer.render(view.scene,view.camera)}
  finally{renderer.setScissorTest(false);renderer.setViewport(0,0,innerWidth,innerHeight)}
 },dispose(){close();view?.dispose()}}
}
