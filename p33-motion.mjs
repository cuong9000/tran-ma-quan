// Unpaused impact check on a live canvas, one clip for each guardian.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'

const dir='artifacts/p37/motion'
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const results=[],errors=[]
try{
 const page=await browser.newPage({viewport:{width:1024,height:576}})
 await page.routeWebSocket('**/*',()=>{})
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.addInitScript(()=>localStorage.setItem('tmqSettings',JSON.stringify({quality:1,muted:true})))
 await page.goto((process.env.TMQ_URL??'http://127.0.0.1:5173/')+'?pass=son-mon')
 await page.waitForFunction(()=>window.__THREE_GAME_TEST_HOOKS__)
 // Compile the first formation and lightning shaders before starting the
 // first recording. Otherwise cold GPU compilation may hide the first bolt.
 await page.evaluate(async()=>{
  const h=window.__THREE_GAME_TEST_HOOKS__
  h.setPausedForScreenshot(true)
  await h.p24Scene({zone:'mountain',wave:6,age:10,seconds:37})
 })
 await page.keyboard.press('c')
 await page.keyboard.press('1')
 await page.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.command.active)
 await page.evaluate(()=>window.__THREE_GAME_TEST_HOOKS__.advanceForScreenshot(.69))
 await page.waitForTimeout(900)
 const zones=['mountain','grove','coast','abyss','heaven']
 for(const [index,zone] of zones.entries()){
  await page.evaluate(async zone=>{
   if(document.pointerLockElement)await new Promise(resolve=>{
    document.addEventListener('pointerlockchange',resolve,{once:true})
    document.exitPointerLock()
   })
   const h=window.__THREE_GAME_TEST_HOOKS__
   h.setPausedForScreenshot(true)
   await h.p24Scene({zone,wave:6,age:zone==='coast'?16:10,seconds:37})
  },zone)
  await page.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.phase==='combat')
  await page.keyboard.press('c')
  {
   await page.keyboard.press('a')
   await page.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.phase==='combat')
   // Wait for the desktop pointer lock to settle before reopening.
   await page.waitForTimeout(245)
   await page.keyboard.press('c')
   await page.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.command.open&&!document.pointerLockElement)
   await page.waitForTimeout(150)
  }
  await page.keyboard.press(String(index+1))
  await page.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.command.active&&window.__THREE_GAME_DIAGNOSTICS__.phase==='combat')
  // Prime the WebGL pipeline and material uploads while the clock is frozen.
  await page.waitForTimeout(450)
  const {id,data,states}=await page.evaluate(async()=>{
   const h=window.__THREE_GAME_TEST_HOOKS__,read=()=>window.__THREE_GAME_DIAGNOSTICS__.command.active
   const id=read().id,states=[],parts=[]
   // Headless Chrome can return only a container header when directly
   // recording an unpreserved WebGL buffer. Copy within the same RAF.
   const source=document.querySelector('canvas'),canvas=document.createElement('canvas')
   canvas.width=source.width;canvas.height=source.height
   const ctx=canvas.getContext('2d',{alpha:false})
   const stream=canvas.captureStream(0)
   const [track]=stream.getVideoTracks()
   const recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:4400000})
   const done=new Promise(resolve=>recorder.onstop=resolve)
   recorder.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
   recorder.start(100)
   for(let j=0;j<60&&parts.length===0;j++)await new Promise(resolve=>requestAnimationFrame(()=>{
    ctx.drawImage(source,0,0)
    track.requestFrame()
    resolve()
   }))
   h.setPausedForScreenshot(false)
   const start=performance.now()
   do{
    await new Promise(resolve=>requestAnimationFrame(()=>{
     ctx.drawImage(source,0,0)
     track.requestFrame()
     resolve()
    }))
    const s=read()
    if(!s){
     const end=states.at(-1)
     if(end){
      const elapsed=performance.now()-start-end.ms
      if(elapsed<1080)continue
     }
     break
    }
    states.push({age:s.age,hp:s.hp,skillAt:s.skillAt,strikes:s.strikes,pulse:s.pulse,ms:performance.now()-start})
   }while((!read()||read().age<(id==='phoenix'?18:4.4))&&performance.now()-start<32000)
   h.setPausedForScreenshot(true)
   await new Promise(resolve=>setTimeout(resolve,220))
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
  console.log(id,clip.length,'bytes from',states.length,'samples')
  assert.ok(clip.length>10000)
  assert.ok(states.some(s=>s.hp<states[0].hp),id+' should take damage')
  if(id==='phoenix')assert.ok(states.some(s=>s.skillAt>=0),'missed revival')
  assert.ok(states.some(s=>s.age<.55)&&states.some(s=>s.pulse<.18)&&states.some(s=>s.pulse>.75&&s.strikes===1))
  writeFileSync(dir+'/'+id+'.webm',clip)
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
