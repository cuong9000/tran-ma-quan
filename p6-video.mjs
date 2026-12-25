import {chromium} from 'playwright'
import {mkdirSync,readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
const variant='p6'
const dir='artifacts/'+JSON.parse(readFileSync('artifacts/p6.json')).runId
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const report={},errors=[]
try{
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(12000)
 const wait=ms=>p.waitForTimeout(ms)
 const click=async(id,ms)=>{
  await p.locator('main [data-a="'+id+'"]:visible').first().click()
  await wait(ms)
 }
 await p.goto('http://127.0.0.1:5190/')
 await p.waitForSelector('.home-menu')
 await wait(400)
 const ffmpeg=process.argv[2]||process.env.LOCALAPPDATA+'/ms-playwright/ffmpeg-1013/ffmpeg-win64.exe'
 const frames=[]
 const session=await p.context().newCDPSession(p)
 if(ffmpeg){
  session.on('Page.screencastFrame',f=>{
   frames.push({t:f.metadata.timestamp,bytes:Buffer.from(f.data,'base64')})
   session.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>{})
  })
  await session.send('Page.startScreencast',{format:'jpeg',quality:94,maxWidth:1280,maxHeight:720,everyNthFrame:1})
 }


 await wait(1660)
 await click('map',1420)
 await click('region-3',1040)
 await click('region-4',920)
 await click('region-1',1080)
 await click('home',700)
 await click('arsenal',970)
 await click('weapon-1',740)
 await click('tier-5',700)
 const {x,y,width,height}=await p.locator('#showcase').boundingBox()
 await p.mouse.move(x+width*.28,y+height*.48)
 await p.mouse.down()
 await p.mouse.move(x+width*.57,y+height*.58,{steps:17})
 await p.mouse.up()
 await wait(600)
 await click('weapon-2',680)
 await click('tier-4',840)
 await click('equip',910)
 await click('home',790)
 await click('start',1020)
 await click('next',1600)
 assert.match(await p.locator('#ammo').textContent(),/Cung Thiên Long/)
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
