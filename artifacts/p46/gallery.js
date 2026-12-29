// Vite-only proof sheet. Uses the same geometry, materials and animation as the game.
import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {spiritTower} from '/src/spiritTower.ts'
const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
renderer.setSize(960,1024)
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=1.13
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
const scene=new T.Scene()
scene.environment=new T.PMREMGenerator(renderer).fromScene(new RoomEnvironment(),.04).texture
scene.environmentIntensity=.65
scene.add(new T.HemisphereLight(0xd9dcff,0xffc39e,.71))
function direct(x,y,z,color,intensity){
 const l=new T.DirectionalLight(color,intensity)
 l.position.set(x,y,z);scene.add(l)
 return l
}
const sun=direct(-4,8,6,0xffe4bd,2.87)
sun.castShadow=true
sun.shadow.mapSize.set(1536,1536)
sun.shadow.normalBias=.009
sun.shadow.bias=-.00016
Object.assign(sun.shadow.camera,{left:-6,right:6,bottom:-6,top:6,near:.1,far:30})
sun.shadow.camera.updateProjectionMatrix()
direct(3,1,2,0xbcd9ff,.99)
direct(2,4,-6,0xfac3ff,3.18)
const cam=new T.OrthographicCamera(-3.94,3.94,4.203,-4.203,.1,85)
cam.position.set(6.3,10.1,22);cam.lookAt(0,2.986,0)
const W=3072,H=2457,canvas=document.createElement('canvas')
canvas.width=W;canvas.height=H
document.body.append(canvas)
const ctx=canvas.getContext('2d')
let seed=2957
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
function haze(x,y,w,h,c,opacity){
 ctx.save();ctx.translate(x,y);ctx.scale(w,h);ctx.globalAlpha=opacity
 const g=ctx.createRadialGradient(0,0,0,0,0,1)
 g.addColorStop(0,c);g.addColorStop(.62,c+'50');g.addColorStop(1,c+'00')
 ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()
}
const sky=ctx.createLinearGradient(0,0,0,H)
sky.addColorStop(0,'#696b98');sky.addColorStop(.271,'#c7b7cd');sky.addColorStop(.63,'#949aba');sky.addColorStop(1,'#686f91')
ctx.fillStyle=sky;ctx.fillRect(0,0,W,H)
haze(747,593,2375,852,'#ffd2b8',.49)
haze(2553,320,1572,1382,'#6177b4',.69)
for(let layer=0;layer<6;layer++){
 const y=481+layer*371
 for(let j=-1;j<14;j++){
  let x=j*271+rand()*213
  const h=159+rand()*375
  const w=123+rand()*253
  ctx.beginPath()
  let f=0
  for(let q=-1;q<=1.006;q+=.009){
   f=f*.74+(rand()-.5)*14
   ctx.lineTo(x+q*w,y-h*Math.exp(-q*q*4.9)*(1+.045*Math.sin(q*45))+f+Math.sin(q*15)*15)
  }
  ctx.lineTo(x+w,y+166);ctx.lineTo(x-w,y+166);ctx.closePath()
  const g=ctx.createLinearGradient(0,y-h,0,y+64)
  g.addColorStop(0,'#323f6f29');g.addColorStop(.42,'#50598221');g.addColorStop(1,'#50598200')
  ctx.fillStyle=g;ctx.fill()
 }
 for(let k=0;k<130;k++)haze(rand()*W,y-137+rand()*198,103+rand()*563,46+rand()*118,'#e4e8ff',rand()*.19)
}
for(let k=0;k<47500;k++){
 ctx.fillStyle='rgba(255,255,233,'+(rand()*.084)+')'
 ctx.fillRect(rand()*W,rand()*H,rand()*5,1+rand()*3)
}
const types=['arrow','thunder','flame','ice']
const colors=['#56ffbf','#cb6bff','#ff7425','#55dfff']
const metrics=[]
for(let rank=1;rank<=3;rank++)for(const [i,art] of types.entries()){
 const model=spiritTower(art,rank)
 scene.add(model.root)
 model.update(.541,false,false,2,-.364)
 model.root.updateMatrixWorld()
 const x=384+i*768,y=(rank-1)*819-31
 const py=y+689
 haze(x,py+13,291,86,'#202039',.91);haze(x,py+12,208,59,'#141328',.85)
 haze(x-18,y+346-39*rank,204+28*rank,238,colors[i],i===0?.11:.21)
 renderer.render(scene,cam)
 const {triangles,calls}=renderer.info.render
 metrics.push({art,rank,triangles,calls})
 ctx.drawImage(renderer.domElement,x-384,y,768,819)
 model.dispose()
}
window.gallery={png:canvas.toDataURL('image/png'),metrics}
renderer.dispose()

// Inspect every exported rest pose through a second glTF load. Realtime
// animations are driven by the combat clock in the game, not baked into GLB.
window.exportPose=async (art,rank)=>{
 const model=spiritTower(art,rank)
 const exporter=new GLTFExporter()
 const data=await exporter.parseAsync(model.root,{binary:true,onlyVisible:true})
 const {scene}=await new GLTFLoader().parseAsync(data,'')
 const bb=new T.Box3().setFromObject(scene,true),h=bb.max.y-bb.min.y
 if(!Number.isFinite(h)||Math.abs(h-5*(1+(rank-1)*.15))>.002)throw Error(art+' '+rank+' height '+h)
 model.dispose()
 const reader=new FileReader()
 return new Promise((resolve,reject)=>{
  reader.onload=()=>resolve({buffer:reader.result.split(',')[1],height:h})
  reader.onerror=reject
  reader.readAsDataURL(new Blob([data]))
 })
}
