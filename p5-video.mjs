import {chromium} from 'playwright'
import {mkdirSync,readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
const variant=process.argv.includes('--p51')?'p51':'p5'
const dir='artifacts/'+JSON.parse(readFileSync('artifacts/'+variant+'.json')).runId
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const report={},errors=[]
try{
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 p.on('pageerror',e=>errors.push(e.message))
 const wait=ms=>p.waitForTimeout(ms)
 const click=async(id,ms)=>{
  await p.locator('[data-a="'+id+'"]:visible').first().click()
  await wait(ms)
 }
 // Supply the recorder with target coordinates for repeatable pointer input.
 await p.route('**/src/main.ts*',async route=>{
  const r=await route.fetch()
  await route.fulfill({response:r,body:(await r.text())+`
   window.pointAtLane=steps=>{
    const e=game.enemies.find(e=>e.def.lane==='land')
    if(!e)return
    const dx=yaw+Math.atan2(e.x,-e.z)*180/Math.PI
    const dy=pitch-Math.atan2(e.y+1-7,Math.hypot(e.x,e.z))*180/Math.PI
    document.dispatchEvent(new PointerEvent('pointermove',{pointerType:'mouse',
     movementX:Math.round(dx/.105/steps),movementY:Math.round(dy/.105/steps)}))
   }`})
 })
 await p.goto('http://127.0.0.1:5190/?preview=forge')
 await p.waitForSelector('.deck')
 await wait(700)
 const ffmpeg=process.argv.slice(2).find(arg=>arg!=='--p51') || process.env.LOCALAPPDATA+'/ms-playwright/ffmpeg-1013/ffmpeg-win64.exe'
 const frames=[]
 const session=await p.context().newCDPSession(p)
 if(ffmpeg){
  session.on('Page.screencastFrame',f=>{
   frames.push({t:f.metadata.timestamp,bytes:Buffer.from(f.data,'base64')})
   session.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>{})
  })
  await session.send('Page.startScreencast',{format:'jpeg',quality:94,maxWidth:1280,maxHeight:720,everyNthFrame:1})
 }

 await wait(1080)
 await click('select-0',850)
 await click('select-1',850)
 await click('claim',1040)
 await click('forge',1500)
 if(variant==='p51'){
  const {x,y,width,height}=await p.locator('#showcase').boundingBox()
  await p.mouse.move(x+width*.33,y+height*.5)
  await p.mouse.down()
  await p.mouse.move(x+width*.55,y+height*.62,{steps:15})
  await p.mouse.up()
  await wait(600)
  await p.locator('[data-view=reset]').click()
  await wait(640)
 }
 await click('weapon-1',950)
 await click('weapon-2',960)
 await click('weapon-0',800)
 await click('evolve',1210)
 await click('cards',650)
 await click('next',900)
 // Aim down the land lane, freeze the enemies, keep firing with the mouse.
 for(let i=14;i>0;i--){
  await p.evaluate(n=>window.pointAtLane(n),i)
  await wait(25)
 }
 await p.keyboard.press('q')
 await wait(500)
 await p.mouse.down()
 for(let j=0;j<24;j++){
  await p.evaluate(()=>window.pointAtLane(1))
  await wait(80)
 }
 await p.mouse.up()
 await wait(260)
 assert.ok(await p.locator('[data-effect=split]').textContent())
 assert.ok(await p.locator('[data-effect=chain]').textContent())
 assert.deepEqual(errors,[])
 if(ffmpeg){
  await session.send('Page.stopScreencast')
  assert.ok(frames.length>35)
  report.recording={frames:frames.length,seconds:frames.at(-1).t-frames[0].t}
  const samples=[]
  for(let t=frames[0].t,i=0;t<=frames.at(-1).t;t+=1/25){
   while(i+1<frames.length&&frames[i+1].t<=t)i++
   samples.push(frames[i].bytes)
  }
  const result=spawnSync(ffmpeg,['-hide_banner','-loglevel','error','-f','image2pipe','-framerate','25','-c:v','mjpeg','-i','pipe:0','-an','-pix_fmt','yuv420p','-c:v','libvpx-vp9','-threads','4','-deadline','realtime','-cpu-used','5','-b:v','0','-crf','24','-y',dir+'/'+variant+'.webm'],{input:Buffer.concat(samples),windowsHide:true})
  assert.equal(result.status,0,String(result.stderr||result.error))
  console.log(report.recording)
 }

}finally{await browser.close()}
