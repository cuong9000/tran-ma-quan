// Run from the repository root with node artifacts/p30/bosses/poses.mjs.
// A neutral model turntable, separate from the five campaign playthroughs.
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'

const vite=await createServer({configFile:false,server:{host:'127.0.0.1',port:5213,hmr:false,watch:null}})
const errors=[]
let browser
try{
 await vite.listen()
 browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const page=await browser.newPage({viewport:{width:1600,height:980}})
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
 await page.route('**/test-boss.html',r=>r.fulfill({
  body:'<!DOCTYPE html><html><head><meta charset="utf-8"><link rel="icon" href="data:,"></head><body style="margin:0"></body></html>',
  contentType:'text/html'
 }))
 await page.goto(vite.resolvedUrls.local[0]+'test-boss.html')
 const result=await page.evaluate(async()=>{
  const {Game}=await import('/src/game.ts')
  const {enemyModel}=await import('/src/models.ts')
  const {pose}=await import('/src/actors.ts')
  const {adornBoss,animateBoss}=await import('/src/bossRegalia.ts')
  const {fronts}=await import('/src/assault.ts')
  const T=await import('/node_modules/three/build/three.module.js')
  const w=320,h=300,top=80,stats=[]
  const canvas=document.createElement('canvas')
  canvas.width=w*5
  canvas.height=h*3+top
  document.body.append(canvas)
  const ctx=canvas.getContext('2d',{alpha:false})
  ctx.fillStyle='#132037'
  ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.fillStyle='#ffca74'
  ctx.textAlign='center'
  ctx.font='bold 15px Arial'
  ctx.fillText('TRẤN MA QUAN     /     P30.6     •     Từ trên xuống     01   Chờ đánh      02   Lấy đà      03   Hồi đòn',800,25)
  const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
  renderer.setSize(w,h)
  for(const [idx,zone] of ['mountain','coast','grove','heaven','abyss'].entries()){
   const scene=new T.Scene(),cam=new T.PerspectiveCamera(41,w/h,.1,500)
   scene.background=new T.Color(0x5e6685)
   const key=new T.DirectionalLight(0xffddbb,2.9)
   key.position.set(3,7,5)
   scene.add(new T.HemisphereLight(0xffffee,0x887788,1.7),key)
   const game=new Game()
   game.start(zone)
   game.wave=10
   game.next()
   const e=game.enemies.find(e=>e.id===fronts[zone].boss)
   const m=enemyModel(e.id)
   scene.add(m)
   e.age=10;e.x=0;e.y=0;e.z=-40
   const y=[5.4,10,6,1,7][idx]
   const range=[20,46,25,45,34][idx]
   cam.position.set(0,7,-40+range)
   cam.lookAt(0,y,-40)
   ctx.fillStyle='#f8eac7'
   ctx.font='bold 21px Arial'
   ctx.fillText(e.def.name,w*(idx+.5),59)
   adornBoss(m,e.id)
   for(let v=0;v<3;v++){
    e.critical=e.weak=v===1
    e.attack=e.critical?.34:4
    e.lastSurge=v===2?e.age:undefined
    pose(m,e,false)
    animateBoss(m,e,false)
    if(v===1)stats.push([zone,m.getObjectByName('crest1').geometry.index.count*2/3])
    renderer.render(scene,cam)
    // Several combat shaders reserve alpha for post-processing. Capture the
    // visible RGB channels without treating those object pixels as transparent.
    const gl=renderer.getContext(),data=new Uint8Array(w*h*4)
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data)
    const image=ctx.createImageData(w,h)
    for(let row=0;row<h;row++)image.data.set(data.subarray(row*w*4,(row+1)*w*4),(h-row-1)*w*4)
    for(let i=3;i<image.data.length;i+=4)image.data[i]=255
    ctx.putImageData(image,idx*w,top+v*h)
    ctx.strokeStyle='#41516b'
    ctx.strokeRect(idx*w+.5,top+v*h+.5,w-1,h-1)
   }
  }
  renderer.dispose()
  return stats
 })
 assert.deepEqual(errors,[])
 console.log('Triangles added by paired ornaments',result)
 await page.screenshot({path:fileURLToPath(new URL('./poses.png',import.meta.url))})
}finally{
 await browser?.close()
 await vite.close()
}
