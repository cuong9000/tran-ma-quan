// Unpaused impact check on a live canvas, one clip for each guardian.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'

const dir='artifacts/p33/motion'
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const results=[],errors=[]
try{
 const page=await browser.newPage({viewport:{width:1024,height:576}})
 await page.routeWebSocket('**/*',()=>{})
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.addInitScript(()=>localStorage.setItem('tmqSettings',JSON.stringify({quality:1,muted:true})))
 await page.goto((process.env.TMQ_URL??'http://127.0.0.1:5190/')+'?pass=son-mon')
 await page.waitForFunction(()=>window.__THREE_GAME_TEST_HOOKS__)
 const zones=['mountain','grove','coast','abyss','heaven']
 for(const [index,zone] of zones.entries()){
  await page.evaluate(async zone=>{
   document.exitPointerLock()
   const h=window.__THREE_GAME_TEST_HOOKS__
   h.setPausedForScreenshot(true)
   await h.p24Scene({zone,wave:6,age:zone==='coast'?16:10,seconds:37})
  },zone)
  await page.keyboard.press('c')
  if(index<2){
   await page.keyboard.press('t')
   await page.keyboard.press('c')
  }
  await page.keyboard.press(String(index+1))
  await page.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.command.active)
  const {id,data,states}=await page.evaluate(async()=>{
   const h=window.__THREE_GAME_TEST_HOOKS__,read=()=>window.__THREE_GAME_DIAGNOSTICS__.command.active
   const id=read().id,states=[],parts=[]
   const canvas=document.querySelector('canvas')
   const stream=canvas.captureStream(30)
   const recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:4400000})
   const done=new Promise(resolve=>recorder.onstop=resolve)
   recorder.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
   recorder.start()
   h.setPausedForScreenshot(false)
   const start=performance.now()
   do{
    await new Promise(resolve=>requestAnimationFrame(resolve))
    const s=read()
    if(!s)break
    states.push({age:s.age,strikes:s.strikes,pulse:s.pulse,ms:performance.now()-start})
   }while(read()?.age<1.65&&performance.now()-start<24000)
   h.setPausedForScreenshot(true)
   recorder.stop()
   await done
   stream.getTracks().forEach(t=>t.stop())
   const reader=new FileReader()
   const data=await new Promise(resolve=>{
    reader.onload=()=>resolve(reader.result.split(',')[1])
    reader.readAsDataURL(new Blob(parts))
   })
   return {id,data,states}
  })
  const clip=Buffer.from(data,'base64')
  writeFileSync(dir+'/'+id+'.webm',clip)
  assert.ok(states.some(s=>s.age<.55)&&states.some(s=>s.pulse<.18)&&states.some(s=>s.pulse>.75&&s.strikes===1))
  const frames=await page.evaluate(async data=>{
   const video=document.createElement('video')
   video.muted=true;video.src='data:video/webm;base64,'+data;video.playbackRate=2
   const done=new Promise((resolve,reject)=>{video.onended=resolve;video.onerror=reject})
   await video.play()
   await done
   return video.getVideoPlaybackQuality().totalVideoFrames
  },data)
  console.log(id,clip.length,'bytes,',frames,'frames')
  assert.ok(frames>=8)
  results.push({id,zone,frames,bytes:clip.length,states})
 }
 assert.deepEqual(errors,[])
}finally{
 writeFileSync(dir+'/qa.json',JSON.stringify({results,errors},null,2))
 await browser.close()
}
