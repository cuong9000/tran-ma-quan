// Vite-only close-up. Exercise the same live model updates as the bastion.
import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {spiritWard} from '/src/spiritWard.ts'
const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
renderer.setSize(1200,552)
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=1.04
const scene=new T.Scene()
const sky=new RoomEnvironment(),pmrem=new T.PMREMGenerator(renderer)
scene.environment=pmrem.fromScene(sky,.015).texture
scene.environmentIntensity=.138
scene.add(new T.HemisphereLight(0xd6eaff,0x8e7793,.65))
for(const [x,y,z,color,power] of [[5,7,3,0xffe4be,2.86],[-5,3,-4,0xbadaff,3.13]]){
 const l=new T.DirectionalLight(color,power)
 l.position.set(x,y,z)
 scene.add(l)
}
const camera=new T.OrthographicCamera(-8.15,8.15,3.75,-3.75,.1,55)
camera.position.set(0,6.45,19)
camera.lookAt(0,3.12,0)
const image=await new T.TextureLoader().loadAsync('/guardian-hall.webp')
image.colorSpace=T.SRGBColorSpace
const bg=document.createElement('canvas')
bg.width=1200;bg.height=552
const ctx=bg.getContext('2d')
ctx.drawImage(image.image,0,0,1200,552)
ctx.fillStyle='#03142d99'
ctx.fillRect(0,0,1200,552)
for(const x of [210,600,990]){
 ctx.save()
 ctx.translate(x,502)
 ctx.scale(1,.205)
 const gradient=ctx.createRadialGradient(0,0,76,0,0,187)
 gradient.addColorStop(0,'#020814')
 gradient.addColorStop(1,'#02081400')
 ctx.fillStyle=gradient
 ctx.fillRect(-190,-190,380,380)
 ctx.restore()
}
scene.background=new T.CanvasTexture(bg)
scene.background.colorSpace=T.SRGBColorSpace
const types=['ward','blades','lotus']
const rigs=types.map((art,i)=>{
 const model=spiritWard(art,3)
 model.root.position.x=(i-1)*5.3
 scene.add(model.root)
 return model
})
window.cast=age=>{
 for(const model of rigs){
  model.root.rotation.y=.132+.115*Math.sin(2.6*age)
  model.update(age,false,false,age)
 }
 renderer.render(scene,camera)
 return renderer.domElement.toDataURL('image/jpeg',.95).split(',')[1]
}
window.pose=async (art,rank)=>{
 const model=spiritWard(art,rank)
 model.update(0,true,false)
 const data=await new GLTFExporter().parseAsync(model.root,{binary:true,onlyVisible:true})
 const {scene}=await new GLTFLoader().parseAsync(data,'')
 const box=new T.Box3().setFromObject(scene,true),height=box.max.y-box.min.y
 const factor=1+.15*(rank-1)
 if(!Number.isFinite(height)||Math.abs(height/factor-5)>.05)throw Error(art+' '+rank+' height '+height)
 let triangles=0,meshes=0
 scene.traverse(o=>{
  if(!o.isMesh)return
  meshes++
  triangles+=(o.geometry.index??o.geometry.attributes.position).count/3
 })
 model.dispose()
 const file=new FileReader()
 return new Promise((resolve,reject)=>{
  file.onload=()=>resolve({data:file.result.split(',')[1],height,triangles,meshes})
  file.onerror=reject
  file.readAsDataURL(new Blob([data]))
 })
}
