import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const dir='artifacts/pierce'
const regions=['coast','mountain','grove','heaven','abyss']
const cases=regions
const modes=['desktop','mobile']
mkdirSync(dir,{recursive:true})
const write=(name,data)=>writeFileSync(dir+'/'+name+'.json',JSON.stringify(data,null,2))
const report={shots:[],controls:[],errors:[]}
const manifest={version:1,runId:'pierce-'+Date.now(),captures:[],artifacts:[dir+'/qa.json',dir+'/shots.webm']}
for(const mode of modes)for(const id of cases){
 manifest.captures.push({mode,state:'pierce-'+id,report:dir+'/'+mode+'-'+id+'.json'})
 manifest.artifacts.push(dir+'/'+mode+'-'+id+'-impact.png')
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
   const state='pierce-'+id
   const appliedState=await p.evaluate(async state=>{
    const h=window.__THREE_GAME_TEST_HOOKS__
    h.setPausedForScreenshot(true)
    return (await h.setState(state))?.state
   },state)
   assert.equal(appliedState,state)
   if(mobile)await use('zoom')
   else await p.mouse.down({button:'right'})
   await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.zoom)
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
   console.log(name,'aim',label,before.aligned)
   assert.equal(before.weapon,2)
   assert.equal(before.ammo,1)
   assert.ok(before.aligned>=1&&before.aligned<=5)
   if(before.aligned>1)assert.ok(label.includes('Xuyên '+before.aligned))
   if(mobile)await use('fire')
   else{
    await p.mouse.down({button:'left'})
    await p.mouse.up({button:'left'})
   }
   await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.arrowInfo)
   const after=await diag(p)
   const mark=await p.locator('#hit').innerText()
   await p.screenshot({path:dir+'/'+name+'-impact.png'})
   console.log('impact',after.arrowInfo,mark.replaceAll('\n',' '))
   assert.equal(after.arrowInfo.hits,before.aligned)
   assert.equal(after.kills,after.arrowInfo.kills)
   assert.equal(after.ammo,0)
   assert.ok(after.zoom)
   if(before.aligned>1)assert.match(mark,/XUYÊN/)
   report.shots.push({mode,region,state,label,mark,expected:before.aligned,...after.arrowInfo})
   if(id==='mountain'){
    assert.ok(before.aligned>=2)
    // Releasing left while still scoped must stop auto-fire after a reload.
    await p.evaluate(()=>window.__THREE_GAME_TEST_HOOKS__.setPausedForScreenshot(false))
    await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.simTime>=11.7)
    const reloaded=await diag(p)
    assert.equal(reloaded.ammo,1)
    assert.equal(reloaded.zoom,true)
    await p.evaluate(()=>window.__THREE_GAME_TEST_HOOKS__.setPausedForScreenshot(true))
   }
   if(mobile)await use('zoom')
   else await p.mouse.up({button:'right'})
   await p.waitForFunction(()=>!window.__THREE_GAME_DIAGNOSTICS__.zoom)
   assert.equal((await diag(p)).aligned,0)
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
     await h.setState('pierce-'+id)
     const press=(button,buttons)=>canvas.dispatchEvent(new PointerEvent(buttons?'pointerdown':'pointerup',{bubbles:true,pointerType:'mouse',button,buttons}))
     press(2,2)
     let start=performance.now(),fired=false
     while(performance.now()-start<2200){
      await new Promise(resolve=>requestAnimationFrame(resolve))
      if(!fired&&performance.now()-start>225){
       fired=true
       press(0,3);press(0,0)
      }
     }
     press(2,0)
     hits.push({id,...window.__THREE_GAME_DIAGNOSTICS__.arrowInfo})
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
  // Enter from the regular preview screen using the actual buttons. A
  // desktop session requests pointer lock here, unlike the capture setup.
  await p.reload()
  await p.waitForSelector('[data-a="next"]')
  if(mobile)await use('3')
  else await p.keyboard.press('3')
  const orders=await p.locator('.preparation .orders').innerText()
  assert.match(orders,mobile?/Chạm nút ngắm/:/Giữ chuột phải/)
  await p.screenshot({path:dir+'/'+mode+'-briefing.png'})
  await use('next')
  await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.phase==='combat')
  if(mobile)await use('zoom')
  else await p.mouse.down({button:'right'})
  await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.zoom)
  const locked=await p.evaluate(()=>!!document.pointerLockElement)
  if(mobile)await use('fire')
  else{
   await p.mouse.down({button:'left'})
   await p.mouse.up({button:'left'})
  }
  await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.ammo===0)
  assert.ok((await diag(p)).arrowInfo)
  if(mobile)await use('1')
  else await p.keyboard.press('1')
  await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.weapon===0)
  assert.equal(await p.locator('#cross.dragon').count(),0)
  if(mobile)await use('zoom')
  else await p.mouse.up({button:'right'})
  await p.waitForFunction(()=>!window.__THREE_GAME_DIAGNOSTICS__.zoom)
  report.controls.push({mode,orders,locked,fired:true,switched:true})
  console.log(mode,'controls OK, pointer lock:',locked)
  await p.close()
 }
 assert.deepEqual(report.errors,[])
}finally{
 write('qa',report)
 await browser.close()
}
