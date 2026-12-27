// Run against the local Vite server in isolated, disposable browser profiles.
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'
import assert from 'node:assert/strict'

const dir='artifacts/p22/qa',runId='siege-'+Date.now()
mkdirSync(dir,{recursive:true})
const write=(key,row)=>writeFileSync(dir+'/'+key+'.json',JSON.stringify(row,null,2)+'\n')
const scenes=[
 ['flanks','grove',0,1],['landing','coast',0,.73],['king','mountain',2,.49],
 ['dragon','coast',3,.24],['forest','grove',2,.73],['phoenix','heaven',3,.49],
 ['emperor','abyss',3,.24],['counter','coast',2,.49],['impact','grove',0,.24]
]
const modes=['desktop','mobile']
const qa={runId,results:[],errors:[]}
write('manifest',{version:1,runId,captures:modes.flatMap(mode=>scenes.map(([state])=>({
 mode,state,report:dir+'/'+mode+'-'+state+'.json'
}))),artifacts:[dir+'/qa.json',dir+'/ritual.webm']})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 for(const mode of modes){
  const mobile=mode==='mobile',viewport=mobile?{width:844,height:390}:{width:1280,height:720}
  const p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile})
  const consoleErrors=[],pageErrors=[]
  p.on('pageerror',e=>{pageErrors.push(e.message);console.error(e.message)})
  p.on('console',m=>{if(m.type()==='error')consoleErrors.push(m.text())})
  p.on('response',r=>{if(r.status()>=400)consoleErrors.push(r.url())})
  await p.addInitScript(m=>localStorage.setItem('tmqSettings',JSON.stringify({quality:m?0:2,muted:true,shake:true})),mobile)
  await p.goto((process.env.TMQ_URL??'http://127.0.0.1:5190/')+'?pass=ma-vuc')
  await p.waitForFunction(()=>window.__THREE_GAME_TEST_HOOKS__)
  const call=(key,value)=>p.evaluate(([k,v])=>window.__THREE_GAME_TEST_HOOKS__[k](v),[key,value])
  const wait=()=>p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok()))))
  const diag=()=>p.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__)
  const cast=key=>mobile?p.locator('#hud [data-a="'+key+'"]:visible').first().tap():p.keyboard.press(key)
  await call('setPausedForScreenshot',true)
  for(const [state,zone,form,integrity] of scenes){
   const applied=await call('p22Scene',{zone,form,integrity})
   assert.equal(applied,zone)
   await wait()
   if(state==='counter'){
    await cast('q')
    await cast('e')
    await call('advanceForScreenshot',.53)
   }
   if(state==='impact'){
    await cast('f')
    await call('advanceForScreenshot',.74)
   }
   await wait()
   const d=await diag()
   const name=mode+'-'+state,screenshotPath=dir+'/'+name+'.png'
   const stats=await sharp(await p.screenshot({path:screenshotPath})).stats()
   const metrics={deviation:stats.channels[0].stdev,colorEntropyBits:stats.entropy}
   const banner=await p.locator('#bossBar .phase').textContent()
   const row={mode,state,zone,form,integrity,stage:d.fortressStage,blocks:d.masonry,banner:form?banner:'',
    squads:d.squads,crest:d.crest,ritual:d.ritual,reactions:d.reaction.hits,bursts:d.bursts,
    airborne:d.airborne,renderer:d.renderer,phase:d.phase}
   const valid=d.phase==='combat'&&d.region===zone&&d.masonry>0&&d.fortressStage===Math.floor(4*(1-integrity))&&
    (form?d.crest>0&&d.ritual?.phase===form-1:!!d.squads.length)&&
    (state!=='counter'||d.reaction.hits>0&&d.ritual.broken&&banner.includes('Đã phá Song Long Châu'))&&
    (state!=='impact'||d.bursts>0&&d.fireHits>0&&d.airborne>0)
   const result={ok:valid&&metrics.deviation>10&&metrics.colorEntropyBits>3&&!pageErrors.length&&!consoleErrors.length,metrics}
   write(name,{...row,runId,viewport,screenshotPath,requestedState:state,appliedState:state,result,pageErrors,consoleErrors})
   qa.results.push(row)
   console.log(name,result.ok?'OK':'FAIL',d.squads.length,d.crest,d.reaction.hits,d.airborne,d.renderer.calls)
   if(!result.ok)qa.errors.push({row,pageErrors,consoleErrors})
  }
  if(!mobile&&!qa.errors.length){
   await call('p22Scene',{zone:'heaven',form:3,integrity:.74})
   await wait()
   const start=(await diag()).simTime
   await p.evaluate(()=>{
    const stream=document.querySelector('canvas').captureStream(30),parts=[]
    const recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:4000000})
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
   await p.waitForFunction(t=>window.__THREE_GAME_DIAGNOSTICS__.simTime>=t,start+4.3,{timeout:90000})
   const buffer=Buffer.from(await p.evaluate(()=>window.endClip()),'base64')
   assert.ok(buffer.length>50000)
   writeFileSync(dir+'/ritual.webm',buffer)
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
