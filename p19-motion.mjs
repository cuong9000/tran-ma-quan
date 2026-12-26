// Record the actual WebGL canvas and inspect the standalone replay on both layouts.
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import sharp from 'sharp'

const dir='artifacts/p19/motion',runId='motion-'+Date.now()
mkdirSync(dir,{recursive:true})
const save=(key,obj)=>writeFileSync(dir+'/'+key+'.json',JSON.stringify(obj,null,2)+'\n')
const scenes=['thuyen-chim','do-bo','cung-thu']
const modes=['desktop','mobile']
const clips=['landing',...scenes]
save('manifest',{version:1,runId,captures:modes.flatMap(mode=>scenes.map(state=>({
 mode,state,report:dir+'/'+mode+'-'+state+'.json'
}))),artifacts:clips.map(id=>dir+'/'+id+'.webm')})
const qa={runId,clips:[],errors:[]}
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const begin=p=>p.evaluate(()=>{
 const stream=document.querySelector('canvas').captureStream(30)
 const rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:3600000})
 const parts=[]
 rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
 window.endRecording=()=>new Promise((ok,fail)=>{
  rec.onstop=()=>{
   const r=new FileReader()
   r.onload=()=>ok(r.result.split(',')[1])
   r.onerror=fail
   r.readAsDataURL(new Blob(parts))
   stream.getTracks().forEach(t=>t.stop())
  }
  rec.stop()
 })
 rec.start()
})
async function end(p,id){
 const bytes=Buffer.from(await p.evaluate(()=>window.endRecording()),'base64')
 assert.ok(bytes.length>50000)
 writeFileSync(dir+'/'+id+'.webm',bytes)
 qa.clips.push({id,bytes:bytes.length})
 console.log(id,bytes.length)
}
try{
 for(const mode of modes){
  const mobile=mode==='mobile',viewport=mobile?{width:390,height:844}:{width:1280,height:720}
  const p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'})
  const pageErrors=[],consoleErrors=[]
  p.on('pageerror',e=>{pageErrors.push(e.message);console.error(e.message)})
  p.on('console',m=>{if(m.type()==='error'){consoleErrors.push(m.text());console.error(m.text().slice(0,360))}})
  p.on('response',r=>{if(r.status()>=400)consoleErrors.push(r.url())})
  if(!mobile){
   await p.emulateMedia({reducedMotion:'no-preference'})
   await p.addInitScript(()=>localStorage.setItem('tmqSettings',JSON.stringify({muted:true,quality:1,shake:false})))
   await p.goto('http://127.0.0.1:5190/?pass=hai-long-quan')
   await p.waitForFunction(()=>window.__THREE_GAME_TEST_HOOKS__)
   await p.evaluate(()=>window.__THREE_GAME_TEST_HOOKS__.setPausedForScreenshot(true))
   await p.locator('[data-a=next]:visible').first().click()
   await p.keyboard.press('2')
   await p.evaluate(()=>{
    const h=window.__THREE_GAME_TEST_HOOKS__
    h.advanceForScreenshot(5)
    h.advanceForScreenshot(3.1)
   })
   await begin(p)
   await p.evaluate(()=>window.__THREE_GAME_TEST_HOOKS__.setPausedForScreenshot(false))
   const wait=t=>p.waitForFunction(t=>window.__THREE_GAME_DIAGNOSTICS__.run.seconds>=t,t,{timeout:50000})
   await wait(13.5)
   await p.screenshot({path:dir+'/boarding.png'})
   await wait(16.4)
   await p.mouse.click(640,360)
   await wait(17.2)
   await p.keyboard.press('q')
   await wait(18.2)
   await p.screenshot({path:dir+'/frost.png'})
   await wait(20.1)
   qa.gameplay=await p.evaluate(()=>{
    const {phase,wave,landing,run,frost}=window.__THREE_GAME_DIAGNOSTICS__
    return {phase,wave,ashore:landing.soldiers.length,run,frozen:frost?.locked}
   })
   await end(p,'landing')
   assert.ok(qa.gameplay.ashore>0&&qa.gameplay.run.shots>0&&qa.gameplay.frozen>0)
   await p.emulateMedia({reducedMotion:'reduce'})
  }
  await p.goto(pathToFileURL(resolve('artifacts/beach/shipwreck.html')).href)
  const click=q=>p.locator(q)[mobile?'tap':'click']()
  const progress=t=>p.waitForFunction(t=>document.querySelector('progress').value>=t,t,{timeout:45000})
  for(const state of scenes){
   await click('[data-scene="'+state+'"]')
   await p.locator('[data-scene="'+state+'"][aria-pressed=true]').waitFor()
   await p.waitForFunction(()=>document.querySelector('#pause').textContent==='Phát')
   if(!mobile)await begin(p)
   await click('#pause')
   await progress(state==='cung-thu'?.39:.295)
   const screenshotPath=dir+'/'+mode+'-'+state+'.png'
   const stats=await sharp(await p.screenshot({path:screenshotPath})).stats()
   const metrics={colorEntropyBits:stats.entropy,deviation:stats.channels[0].stdev}
   const result={ok:metrics.colorEntropyBits>3&&metrics.deviation>12&&!consoleErrors.length&&!pageErrors.length,metrics}
   save(mode+'-'+state,{mode,state,runId,requestedState:state,appliedState:state,viewport,screenshotPath,result,consoleErrors,pageErrors})
   assert.ok(result.ok)
   if(mobile){
    await click('#pause')
    const at=await p.locator('progress').evaluate(el=>el.value)
    await click('#slow')
    assert.equal(await p.locator('#slow').getAttribute('aria-pressed'),'true')
    assert.equal(await p.locator('progress').evaluate(el=>el.value),at)
    await click('#slow')
   }else{
    await progress(1)
    await end(p,state)
   }
  }
  await click('#restart')
  await progress(.02)
  qa.errors.push(...consoleErrors,...pageErrors)
  await p.close()
 }
 assert.deepEqual(qa.errors,[])
}finally{save('qa',qa);await browser.close()}
