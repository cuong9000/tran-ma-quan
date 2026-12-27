// From the project root: node artifacts/p30/beasts/poses.mjs
// Inspect the production meshes and pivots without the battlefield or HUD.
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const server=await createServer({configFile:false,server:{host:'127.0.0.1',port:5293,hmr:false,watch:null}})
let browser
try{
 await server.listen()
 browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const page=await browser.newPage()
 const errors=[]
 page.on('response',r=>{if(r.status()>=400)console.warn(r.status(),r.url())})
 page.on('requestfailed',r=>console.warn(r.url(),r.failure()))
 page.on('pageerror',err=>errors.push(err.message))
 page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
 await page.route('**/p30-gallery.html',route=>route.fulfill({
   contentType:'text/html',body:'<!doctype html><link rel="icon" href="data:,"><body></body>'
 }))
 await page.goto(server.resolvedUrls.local[0]+'p30-gallery.html')
 const {image,counts}=await page.evaluate(async()=>{
  const {enemyModel}=await import('/src/models.ts')
  const {gait}=await import('/src/rider.ts')
  const {pose}=await import('/src/actors.ts')
  const {dress,lightSpirits}=await import('/src/spiritSurface.ts')
  const {enemies}=await import('/tran-ma-quan-spec/specs/enemies.json?import')
  const T=await import('/node_modules/three/build/three.module.js')
  const cols=['wolf','hellbeast','cavalry','bull_demon']
  const names=['Lang Kỵ','Ma Thú Kỵ','Ma Kỵ Binh','Ngưu Ma']
  const labels=[['Trực diện','Phi nước đại','Chạm đất'],['Trực diện','Phi nước đại','Chạm đất'],
    ['Trực diện','Thu chân','Tiếp đất'],['Thủ thế','Nâng chùy','Giáng đòn']]
  const w=400,h=355,head=80,caption=34
  const output=document.createElement('canvas')
  output.width=w*cols.length
  output.height=(h+caption)*3+head
  const ctx=output.getContext('2d')
  ctx.fillStyle='#132037'
  ctx.fillRect(0,0,output.width,output.height)
  ctx.textAlign='center'
  ctx.fillStyle='#ffca74'
  ctx.font='bold 15px Arial'
  ctx.fillText('TRẤN MA QUAN     /     P30.5     •     Thú cưỡi và Ngưu Ma',800,25)
  const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
  renderer.setSize(w*2,h*2)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  const scene=new T.Scene()
  scene.background=new T.Color(0x5e6685)
  scene.fog=new T.Fog(0x5e6685,8.5,20)
  const key=new T.DirectionalLight(0xffddbb,2.9)
  key.position.set(3,7,5)
  key.castShadow=true
  Object.assign(key.shadow.camera,{top:5,bottom:-4,left:-4,right:4,near:.3,far:18})
  key.shadow.mapSize.set(1024,1024)
  key.shadow.normalBias=.008
  const rim=new T.DirectionalLight(0xc5e4ff,2.1)
  rim.position.set(-4,5,-7)
  const floor=new T.Mesh(new T.PlaneGeometry(90,90),new T.MeshStandardMaterial({color:0x3e475e}))
  floor.rotation.x=-Math.PI/2
  floor.receiveShadow=true
  scene.add(new T.HemisphereLight(0xffffee,0x887788,1.7),key,rim,floor)
  const camera=new T.PerspectiveCamera(41,w/h,.1,60),counts=[]
  for(const [i,id] of cols.entries()){
   const left=w*i
   ctx.font='bold 25px Georgia'
   ctx.fillStyle='#f8eac7'
   ctx.fillText(names[i],left+w*.5,59)
   const m=dress(enemyModel(id),id),bull=id==='bull_demon',horse=id==='cavalry'
   const stand=new T.Group()
   lightSpirits(horse?'coast':'mountain')
   if(bull)stand.scale.setScalar(.267)
   stand.add(m)
   scene.add(stand)
   for(let j=0;j<3;j++){
    const top=head+(h+caption)*j
    if(bull){
     const t=[-2.4,-.65,0][j],def=enemies.find(e=>e.id===id)
     pose(m,{id,def,age:10+t,attack:-t,lastSurge:j===2?10:undefined,critical:t<0,
      x:0,y:0,z:-18,heading:0,weak:true},false)
     stand.position.z=18*stand.scale.z
    }else{
     const phase=[0,.342,.018][j]
     gait(m,phase/(i===0?2.07:i===1?1.74:1.54),j>0,horse&&j===1?4:undefined,horse&&j===2?.14:undefined)
     stand.position.y=horse&&j===1?.61:0
    }
    const angle=bull?[.15,.97,.98][j]:[-.165,1.28,-.82][j]
    const distance=bull?6.1:j===0?6.1:7.42
    camera.position.set(Math.sin(angle)*distance,bull&&j===2?1.95:2.43,Math.cos(angle)*distance)
    camera.lookAt(0,bull?(j===2?1.28:1.78):horse&&j===2?1.56:1.75,0)
    renderer.render(scene,camera)
    ctx.drawImage(renderer.domElement,left+1,top,w-2,h)
    ctx.fillStyle='#d8e4f7'
    ctx.font='16px Arial'
    ctx.fillText(labels[i][j],left+w*.5,top+h+22)
   }
   const shapes=new Set()
   let triangles=0
   m.traverse(n=>{
    if(!n.isMesh)return
    shapes.add(n.geometry)
    triangles+=(n.geometry.index??n.geometry.attributes.position).count/3
   })
   counts.push({id,geometries:shapes.size,triangles})
   scene.remove(stand)
  }
  renderer.dispose()
  return {image:output.toDataURL('image/png').split(',')[1],counts}
 })
 assert.deepEqual(errors,[])
 writeFileSync(new URL('./poses.png',import.meta.url),Buffer.from(image,'base64'))
 console.table(counts)
}finally{
 await browser?.close()
 await server.close()
}
