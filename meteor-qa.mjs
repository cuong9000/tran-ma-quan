import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const dir='artifacts/meteor'
const regions=['coast','mountain','grove','heaven','abyss']
const cases=regions
const modes=['desktop','mobile']
mkdirSync(dir,{recursive:true})
const write=(name,data)=>writeFileSync(dir+'/'+name+'.json',JSON.stringify(data,null,2))
const report={shots:[],errors:[]}
const manifest={version:1,runId:'fire-'+Date.now(),captures:[],artifacts:[dir+'/qa.json',dir+'/shots.webm']}
for(const mode of modes)for(const id of cases){
 manifest.captures.push({mode,state:'fire-'+id,report:dir+'/'+mode+'-'+id+'.json'})
 for(const beat of ['impact','wave','burn'])manifest.artifacts.push(dir+'/'+mode+'-'+id+'-'+beat+'.png')
}
manifest.artifacts.push(dir+'/portrait.png',dir+'/reduced.png')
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
  const step=async seconds=>{
   await p.evaluate(seconds=>{
    window.__THREE_GAME_TEST_HOOKS__.advanceForScreenshot(seconds)
    return new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))
   },seconds)
   return diag(p)
  }
  const cast=()=>mobile?use('f'):p.keyboard.press('f')
  const start=state=>p.evaluate(async state=>{
   const h=window.__THREE_GAME_TEST_HOOKS__
   h.setPausedForScreenshot(true)
   return (await h.setState(state))?.state
  },state)
  for(const region of cases){
   const state='fire-'+region,name=mode+'-'+region
   const appliedState=await start(state)
   assert.equal(appliedState,state)
   const idle=await step(0)
   await cast()
   const locked=await step(.44)
   assert.equal(locked.field.pulse,0)
   assert.equal(locked.field.at.lane,region==='coast'?'sea':region==='heaven'?'sky':'land')
   assert.ok(locked.fallingRock&&locked.fireVisible)
   assert.equal(locked.kills,0)
   assert.ok(Math.abs(locked.mana-35.88)<.001)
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
   const screenshotPath=dir+'/'+name+'.png'
   const label=await p.locator('#target').innerText()
   await p.screenshot({path:screenshotPath})
   write(name,{runId:manifest.runId,mode,state,requestedState:state,appliedState,viewport:{width,height},screenshotPath,result,...before,label,pageErrors,consoleErrors})
   const impact=await step(.22)
   assert.equal(impact.field.pulse,1)
   assert.ok(impact.embers>0&&!impact.fallingRock)
   await p.screenshot({path:dir+'/'+name+'-impact.png'})
   const wave=await step(.2)
   assert.equal(wave.field.pulse,2)
   await p.screenshot({path:dir+'/'+name+'-wave.png'})
   if(region==='mountain'&&mobile){
    await use('pause')
    const paused=await step(.65)
    assert.equal(paused.phase,'paused')
    assert.equal(paused.field.age,wave.field.age)
    assert.equal(paused.embers,wave.embers)
    await use('resume')
   }
   const burn=await step(1.14)
   assert.equal(burn.field.pulse,4)
   assert.deepEqual(burn.field.at,locked.field.at)
   await p.screenshot({path:dir+'/'+name+'-burn.png'})
   await cast()
   const end=await step(2.25)
   assert.equal(end.field.pulse,8)
   assert.equal(end.field.kills,end.kills)
   assert.ok(end.field.total>0)
   const cooled=await step(.62)
   assert.equal(cooled.field,undefined)
   assert.ok(!cooled.fallingRock&&!cooled.fireVisible&&!cooled.embers)
   assert.ok(cooled.fireCooldown>26)
   const record={name,at:locked.field.at,direct:impact.fireHits,afterShock:wave.fireHits,hits:end.fireHits,kills:end.kills,total:end.field.total,
    idle:idle.renderer,peakCalls:Math.max(...[locked,wave,impact,burn].map(d=>d.renderer.calls)),
    maxTriangles:Math.max(...[locked,wave,impact,burn].map(d=>d.renderer.triangles))}
   report.shots.push(record)
   console.log(name,impact.fireHits,'at impact,',record.hits,'overall,',record.kills,'kills, calls',record.idle.calls,'to',record.peakCalls)
  }
  if(mobile){
   await p.setViewportSize({width:390,height:844})
   await start('fire-mountain')
   await step(0)
   await cast()
   await step(.415)
   await p.screenshot({path:dir+'/portrait.png'})
   const portrait=await step(1.8)
   await p.emulateMedia({reducedMotion:'reduce'})
   await start('fire-mountain')
   await step(0)
   await cast()
   const quiet=await step(.415)
   assert.ok(quiet.fireVisible&&!quiet.embers&&!quiet.fallingRock)
   const silent=await step(1.8)
   assert.equal(silent.embers,0)
   assert.deepEqual(silent.field.at,portrait.field.at)
   assert.equal(silent.field.total,portrait.field.total)
   assert.equal(silent.field.kills,portrait.field.kills)
   report.reduced={total:silent.field.total,hits:silent.fireHits,kills:silent.field.kills}
   await p.screenshot({path:dir+'/reduced.png'})
  }
  if(!mobile){
   const movie=await p.evaluate(async regions=>{
    const canvas=document.querySelector('canvas'),stream=canvas.captureStream(30)
    const rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:4700000})
    const chunks=[]
    const done=new Promise(resolve=>{
     rec.ondataavailable=e=>chunks.push(e.data)
     rec.onstop=()=>{
      stream.getTracks().forEach(t=>t.stop())
      const reader=new FileReader()
      reader.onload=()=>resolve(reader.result.split(',')[1])
      reader.readAsDataURL(new Blob(chunks,{type:'video/webm'}))
     }
    })
    const h=window.__THREE_GAME_TEST_HOOKS__
    await h.setState('fire-'+regions[0])
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    rec.start()
    for(const id of regions){
     await h.setState('fire-'+id)
     h.setPausedForScreenshot(false)
     window.dispatchEvent(new KeyboardEvent('keydown',{key:'f'}))
     const began=performance.now()
     do{await new Promise(resolve=>requestAnimationFrame(resolve))}
     while((performance.now()-began<4750||window.__THREE_GAME_DIAGNOSTICS__.field)&&performance.now()-began<10000)
     if(window.__THREE_GAME_DIAGNOSTICS__.fireCooldown===0)throw Error('No meteor cast recorded')
    }
    rec.stop()
    return done
   },['mountain','coast','grove','heaven','abyss'])
   const bytes=Buffer.from(movie,'base64')
   assert.ok(bytes.length>30000)
   writeFileSync(dir+'/shots.webm',bytes)
   report.videoBytes=bytes.length
  }
  await p.close()
 }
 assert.deepEqual(report.errors,[])
 assert.equal(report.shots.length,regions.length*2)
}finally{
 write('qa',report)
 await browser.close()
}
