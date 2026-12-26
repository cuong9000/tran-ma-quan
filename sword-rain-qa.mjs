import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const dir='artifacts/sword-rain'
const regions=['coast','mountain','grove','heaven','abyss']
const cases=regions
const modes=['desktop','mobile']
mkdirSync(dir,{recursive:true})
const write=(name,data)=>writeFileSync(dir+'/'+name+'.json',JSON.stringify(data,null,2))
const report={shots:[],errors:[]}
const manifest={version:1,runId:'rain-'+Date.now(),captures:[],artifacts:[dir+'/qa.json',dir+'/shots.webm']}
for(const mode of modes)for(const id of cases){
 manifest.captures.push({mode,state:'rain-'+id,report:dir+'/'+mode+'-'+id+'.json'})
 for(const beat of ['flight','impact','end'])manifest.artifacts.push(dir+'/'+mode+'-'+id+'-'+beat+'.png')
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
  const cast=()=>mobile?use('g'):p.keyboard.press('g')
  const start=state=>p.evaluate(async state=>{
   const h=window.__THREE_GAME_TEST_HOOKS__
   h.setPausedForScreenshot(true)
   return (await h.setState(state))?.state
  },state)
  for(const region of cases){
   const state='rain-'+region,name=mode+'-'+region
   const appliedState=await start(state)
   assert.equal(appliedState,state)
   const idle=await step(0)
   await cast()
   const locked=await step(.39)
   assert.equal(locked.rain.wave,0)
   assert.equal(locked.rain.ids.length,region==='mountain'?24:12)
   assert.equal(locked.blades,mobile?120:240)
   assert.equal(locked.kills,0)
   assert.ok(Math.abs(locked.mana-20.78)<.001)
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
   const flight=await step(.34)
   await p.screenshot({path:dir+'/'+name+'-flight.png'})
   if(region==='mountain'&&mobile){
    await use('pause')
    const paused=await step(.55)
    assert.equal(paused.phase,'paused')
    assert.equal(paused.rain.age,flight.rain.age)
    await use('resume')
   }
   const impact=await step(.21)
   assert.equal(impact.rain.wave,1)
   assert.ok(impact.rain.hits>0)
   assert.equal(await p.locator('#hit').isVisible(),false)
   await p.screenshot({path:dir+'/'+name+'-impact.png'})
   assert.equal((await step(.4)).rain.wave,2)
   const end=await step(.46)
   assert.equal(end.rain.wave,3)
   assert.equal(end.rain.kills,end.kills)
   assert.match(await p.locator('#target').innerText(),/Vạn Kiếm 3\/3/)
   assert.ok(end.rain.hits<=locked.rain.ids.length)
   assert.ok(end.rain.total>0)
   await p.screenshot({path:dir+'/'+name+'-end.png'})
   await cast()
   const cooled=await step(1.04)
   assert.equal(cooled.rain,undefined)
   assert.equal(cooled.blades,0)
   assert.equal(cooled.rainTrails,0)
   assert.ok(cooled.swordCooldown>40)
   const record={name,targets:locked.rain.ids.length,blades:locked.blades,hits:end.rain.hits,kills:end.kills,total:end.rain.total,
    idle:idle.renderer,peakCalls:Math.max(...[locked,flight,impact,end].map(d=>d.renderer.calls)),
    maxTriangles:Math.max(...[locked,flight,impact,end].map(d=>d.renderer.triangles))}
   report.shots.push(record)
   console.log(name,record.hits,'hits,',record.kills,'kills, calls',record.idle.calls,'to',record.peakCalls)
  }
  if(mobile){
   await p.setViewportSize({width:390,height:844})
   await start('rain-mountain')
   await step(0)
   await cast()
   await step(.39)
   await p.screenshot({path:dir+'/portrait.png'})
   const portrait=await step(1.41)
   await p.emulateMedia({reducedMotion:'reduce'})
   await start('rain-mountain')
   await step(0)
   await cast()
   const silent=await step(1.8)
   assert.equal(silent.blades,0)
   assert.equal(silent.rainTrails,0)
   // A restart allocates fresh global ids, in the same spawn order.
   const relativeIds=run=>run.rain.ids.map(id=>id-run.rain.ids[0])
   assert.deepEqual(relativeIds(silent),relativeIds(portrait))
   assert.equal(silent.rain.total,portrait.rain.total)
   assert.equal(silent.rain.kills,portrait.rain.kills)
   report.reduced={total:silent.rain.total,hits:silent.rain.hits,kills:silent.rain.kills,blades:silent.blades}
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
    await h.setState('rain-'+regions[0])
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    rec.start()
    for(const id of regions){
     await h.setState('rain-'+id)
     h.setPausedForScreenshot(false)
     window.dispatchEvent(new KeyboardEvent('keydown',{key:'g'}))
     const began=performance.now()
     do{await new Promise(resolve=>requestAnimationFrame(resolve))}
     while((performance.now()-began<2800||window.__THREE_GAME_DIAGNOSTICS__.rain)&&performance.now()-began<10000)
     if(window.__THREE_GAME_DIAGNOSTICS__.swordCooldown===0)throw Error('No sword cast recorded')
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
