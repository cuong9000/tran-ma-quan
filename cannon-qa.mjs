import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const dir='artifacts/cannon'
const regions=['coast','mountain','grove','heaven','abyss']
const cases=[...regions,'abyss-ground']
const modes=['desktop','mobile']
mkdirSync(dir,{recursive:true})
const write=(name,data)=>writeFileSync(dir+'/'+name+'.json',JSON.stringify(data,null,2))
const report={shots:[],errors:[]}
const manifest={version:1,runId:'cannon-'+Date.now(),captures:[],artifacts:[dir+'/qa.json',dir+'/shots.webm']}
for(const mode of modes)for(const id of cases){
 manifest.captures.push({mode,state:'cannon-'+id,report:dir+'/'+mode+'-'+id+'.json'})
 manifest.artifacts.push(dir+'/'+mode+'-'+id+'-burst.png')
}
write('manifest',manifest)
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const diag=p=>p.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__)
try{
 for(const mode of modes){
  const mobile=mode==='mobile',width=mobile?844:1280,height=mobile?390:720
  const p=await browser.newPage({isMobile:mobile,hasTouch:mobile,viewport:{width,height}})
  const pageErrors=[],consoleErrors=[]
  p.on('pageerror',e=>{console.error(e.message);pageErrors.push(e.message);report.errors.push(e.message)})
  p.on('console',m=>{if(m.type()==='error'){consoleErrors.push(m.text());report.errors.push(m.text())}})
  p.on('response',r=>{if(r.status()>=400)report.errors.push(r.url())})
  p.setDefaultTimeout(16000)
  await p.addInitScript(quality=>localStorage.setItem('tmqSettings',JSON.stringify({quality,muted:true})),mobile?0:2)
  await p.goto('http://127.0.0.1:5190/?assault=son-mon')
  await p.waitForFunction(()=>window.__THREE_GAME_TEST_HOOKS__)
  if(!mobile)await p.mouse.move(width/2,height/2)
  const use=id=>p.locator('[data-a="'+id+'"]:visible').first()[mobile?'tap':'click']()
  for(const id of cases){
   const region=id.split('-')[0]
   const state='cannon-'+id
   const appliedState=await p.evaluate(async state=>{
    const h=window.__THREE_GAME_TEST_HOOKS__
    h.setPausedForScreenshot(true)
    return (await h.setState(state))?.state
   },state)
   assert.equal(appliedState,state)
   const sample=await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
    const c=document.createElement('canvas')
    c.width=160;c.height=90
    c.getContext('2d').drawImage(document.querySelector('canvas'),0,0,c.width,c.height)
    resolve(c.toDataURL().split(',')[1])
   }))))
   const stats=await sharp(Buffer.from(sample,'base64')).stats()
   const metrics={deviation:stats.channels[0].stdev,entropy:stats.entropy}
   const result={ok:metrics.entropy>2&&metrics.deviation>15,metrics}
   assert.ok(result.ok)
   const before=await diag(p)
   assert.equal(before.region,region)
   assert.equal(before.phase,'combat')
   const name=mode+'-'+id
   const screenshotPath=dir+'/'+name+'.png'
   const label=await p.locator('#target').innerText()
   await p.screenshot({path:screenshotPath})
   write(name,{runId:manifest.runId,mode,state,requestedState:state,appliedState,viewport:{width,height},screenshotPath,result,...before,label,pageErrors,consoleErrors})
   console.log(name,'aim',label,before.coverage)
   if(mobile)await use('fire')
   else await p.mouse.click(width/2,height/2)
   await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.inFlight===1)
   if(id==='abyss-ground')await p.keyboard.press('1')
   if(region==='mountain'){
    if(mobile)await use('pause')
    else await p.keyboard.press('Escape')
    await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.phase==='paused')
    if(mobile)await use('resume')
    else await p.keyboard.press('Escape')
    assert.equal((await diag(p)).inFlight,1)
   }
   const after=await p.evaluate(()=>new Promise((resolve,reject)=>{
    const h=window.__THREE_GAME_TEST_HOOKS__
    h.setPausedForScreenshot(false)
    let t
    const start=performance.now()
    function watch(){
     const d=window.__THREE_GAME_DIAGNOSTICS__
     if(d.burstInfo)t??=d.simTime
     if(t&&d.simTime-t>.16){
      h.setPausedForScreenshot(true)
      resolve(d)
     }else if(performance.now()-start>5000)reject(Error('No cannon burst'))
     else requestAnimationFrame(watch)
    }
    requestAnimationFrame(watch)
   }))
   const mark=await p.locator('#hit').innerText()
   await p.screenshot({path:dir+'/'+name+'-burst.png'})
   console.log('burst',after.burstInfo,mark.replaceAll('\n',' '))
   assert.ok(after.burstInfo.hits>0)
   if(id==='abyss-ground')assert.equal(after.burstInfo.direct,0)
   assert.equal(after.kills,after.burstInfo.kills)
   assert.equal(after.inFlight,0)
   report.shots.push({mode,region,state,label,mark,expected:before.coverage,...after.burstInfo})
   // Release a desktop pointer lock from Resume before the next setup.
   if(region==='mountain'){
    await p.keyboard.press('Escape')
    await p.waitForFunction(()=>!document.pointerLockElement)
    await p.waitForTimeout(180)
   }
  }
  if(!mobile){
   const movie=await p.evaluate(async regions=>{
    const canvas=document.querySelector('canvas'),stream=canvas.captureStream(30)
    const rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:5300000})
    const chunks=[],hits=[]
    const done=new Promise(resolve=>{
     rec.ondataavailable=e=>chunks.push(e.data)
     rec.onstop=()=>{
      stream.getTracks().forEach(t=>t.stop())
      const reader=new FileReader()
      reader.onload=()=>resolve({data:reader.result.split(',')[1],hits})
      reader.readAsDataURL(new Blob(chunks,{type:'video/webm'}))
     }
    })
    const h=window.__THREE_GAME_TEST_HOOKS__
    h.setPausedForScreenshot(false)
    rec.start()
    for(const id of regions){
     await h.setState('cannon-'+id)
     let start=performance.now(),fired=false
     while(performance.now()-start<3000){
      await new Promise(resolve=>requestAnimationFrame(resolve))
      if(!fired&&performance.now()-start>310){
       fired=true
       for(const type of ['pointerdown','pointerup'])canvas.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerType:'mouse',button:0}))
      }
     }
     hits.push({id,...window.__THREE_GAME_DIAGNOSTICS__.burstInfo})
    }
    rec.stop()
    return done
   },regions)
   const bytes=Buffer.from(movie.data,'base64')
   assert.ok(bytes.length>30000)
   writeFileSync(dir+'/shots.webm',bytes)
   report.video={bytes:bytes.length,hits:movie.hits}
   console.log('video',report.video.hits)
  }
  await p.close()
 }
 assert.deepEqual(report.errors,[])
}finally{
 write('qa',report)
 await browser.close()
}
