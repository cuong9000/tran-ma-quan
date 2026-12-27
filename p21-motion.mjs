// On the dev server, compare exact beats from gameplay with an unpaused cast.
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'
import assert from 'node:assert/strict'
const dir='artifacts/p21/motion',runId='spells-'+Date.now()
mkdirSync(dir,{recursive:true})
const write=(id,value)=>writeFileSync(dir+'/'+id+'.json',JSON.stringify(value,null,2)+'\n')
const spells=[
 ['frost-coast','q',.84,'frost'],['fire-coast','f',.7,'field'],
 ['storm-abyss','e',.55,'storm'],['rain-abyss','g',.65,'rain'],
 ['fire-grove','f',4.32,'relics']
]
const modes=['desktop','mobile']
write('manifest',{version:1,runId,captures:modes.flatMap(mode=>spells.map(([state])=>({
 mode,state,report:dir+'/'+mode+'-'+state+'.json'
}))),artifacts:[dir+'/qa.json',dir+'/phoenix.webm']})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const qa={runId,results:[],errors:[]}
try{
 for(const mode of modes){
  const mobile=mode==='mobile',viewport=mobile?{width:844,height:390}:{width:1280,height:720}
  const p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile})
  const pageErrors=[],consoleErrors=[]
  p.on('console',m=>{if(m.type()==='error')consoleErrors.push(m.text())})
  p.on('pageerror',e=>pageErrors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)consoleErrors.push(r.url())})
  await p.addInitScript(m=>localStorage.setItem('tmqSettings',JSON.stringify({quality:m?0:2,muted:true,shake:false})),mobile)
  await p.goto(process.env.TMQ_URL??'http://127.0.0.1:5190/')
  await p.waitForFunction(()=>window.__THREE_GAME_TEST_HOOKS__)
  const call=(key,value)=>p.evaluate(([k,v])=>window.__THREE_GAME_TEST_HOOKS__[k](v),[key,value])
  const wait=()=>p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok()))))
  const diag=()=>p.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__)
  // The default fire preview targets the far reserves. Lower the aim to
  // the front rank to exercise their actual fall and debris animation.
  const front=()=>p.evaluate(()=>document.dispatchEvent(new PointerEvent('pointermove',{
   pointerType:'mouse',movementY:116,bubbles:true
  })))
  await call('setPausedForScreenshot',true)
  for(const [state,key,elapsed,flag] of spells){
   const applied=(await call('setState',state)).state
   assert.equal(state,applied)
   if(state==='fire-grove')await front()
   await wait()
   if(mobile)await p.locator('#hud [data-a="'+key+'"]:visible').first().tap()
   else await p.keyboard.press(key)
   await call('advanceForScreenshot',elapsed)
   await wait()
   const d=await diag()
   const name=mode+'-'+state,screenshotPath=dir+'/'+name+'.png'
   const stats=await sharp(await p.screenshot({path:screenshotPath})).stats()
   const metrics={deviation:stats.channels[0].stdev,colorEntropyBits:stats.entropy}
   const row={mode,state,elapsed,relics:d.relics,kills:d.kills,renderer:d.renderer,cast:!!d[flag]}
   console.log(name,d.renderer.calls,d.kills,d.relics,row.cast)
   const result={ok:row.cast&&d.phase==='combat'&&metrics.deviation>10&&metrics.colorEntropyBits>3&&!pageErrors.length&&!consoleErrors.length,metrics}
   write(name,{...row,runId,viewport,screenshotPath,requestedState:state,appliedState:applied,result,pageErrors,consoleErrors})
   qa.results.push(row)
   assert.ok(result.ok,JSON.stringify({row,pageErrors,consoleErrors}))
  }
  if(!mobile){
   await call('setState','fire-grove')
   await front()
   await wait()
   const start=(await diag()).simTime
   await p.evaluate(()=>{
    const stream=document.querySelector('canvas').captureStream(30),parts=[]
    const recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:4500000})
    recorder.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
    window.endClip=()=>new Promise(resolve=>{
     recorder.onstop=()=>{
      const reader=new FileReader()
      reader.onload=()=>resolve(reader.result.split(',')[1])
      reader.readAsDataURL(new Blob(parts))
      stream.getTracks().forEach(t=>t.stop())
     }
     recorder.stop()
    })
    recorder.start()
    window.__THREE_GAME_TEST_HOOKS__.setPausedForScreenshot(false)
   })
   const until=seconds=>p.waitForFunction(t=>window.__THREE_GAME_DIAGNOSTICS__.simTime>=t,start+seconds)
   await until(.4)
   await p.keyboard.press('f')
   await until(5.6)
   const buffer=Buffer.from(await p.evaluate(()=>window.endClip()),'base64')
   assert.ok(buffer.length>50000)
   writeFileSync(dir+'/phoenix.webm',buffer)
   qa.video=await p.evaluate(async data=>{
    const video=document.createElement('video')
    video.muted=true
    video.src='data:video/webm;base64,'+data
    let frames=0
    const tick=()=>{frames++;if(!video.ended)video.requestVideoFrameCallback(tick)}
    video.requestVideoFrameCallback(tick)
    const done=new Promise((resolve,reject)=>{video.onended=resolve;video.onerror=reject})
    await video.play()
    await done
    return {frames,seconds:video.currentTime,width:video.videoWidth,height:video.videoHeight}
   },buffer.toString('base64'))
   assert.ok(qa.video.frames>12&&qa.video.seconds>=3)
   console.log(qa.video)
  }
  qa.errors.push(...consoleErrors,...pageErrors)
  await p.close()
 }
 assert.deepEqual(qa.errors,[])
}finally{write('qa',qa);await browser.close()}
