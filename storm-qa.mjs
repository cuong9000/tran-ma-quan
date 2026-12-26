import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const dir='artifacts/storm'
const regions=['coast','mountain','grove','heaven','abyss']
const modes=['desktop','mobile']
mkdirSync(dir,{recursive:true})
const write=(name,data)=>writeFileSync(dir+'/'+name+'.json',JSON.stringify(data,null,2))
const report={shots:[],errors:[]}
const manifest={version:1,runId:'storm-'+Date.now(),captures:[],artifacts:[dir+'/qa.json',dir+'/shots.webm']}
for(const mode of modes)for(const id of regions){
 manifest.captures.push({mode,state:'storm-'+id,report:dir+'/'+mode+'-'+id+'.json'})
 for(const beat of ['descent','strike','final'])manifest.artifacts.push(dir+'/'+mode+'-'+id+'-'+beat+'.png')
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
  const cast=()=>mobile?use('e'):p.keyboard.press('e')
  const start=state=>p.evaluate(async state=>{
   const h=window.__THREE_GAME_TEST_HOOKS__
   h.setPausedForScreenshot(true)
   return (await h.setState(state))?.state
  },state)
  for(const region of regions){
   const state='storm-'+region,name=mode+'-'+region
   const appliedState=await start(state)
   assert.equal(appliedState,state)
   const idle=await step(0)
   await cast()
   const descent=await step(.205)
   const ids=descent.storm.ids
   assert.ok(ids.length>0&&ids.length<=5)
   assert.equal(new Set(ids).size,ids.length)
   assert.equal(descent.storm.pulse,0)
   assert.equal(descent.storm.hits,0)
   assert.ok(Math.abs(descent.mana-50.41)<.001)
   assert.ok(Math.abs(descent.stormCooldown-23.795)<.001)
   await p.screenshot({path:dir+'/'+name+'-descent.png'})
   const strike=await step(.175)
   assert.equal(strike.storm.pulse,1)
   assert.ok(strike.stormSegments>0)
   await p.screenshot({path:dir+'/'+name+'-strike.png'})
   if(region==='mountain'&&mobile){
    await use('pause')
    const paused=await step(.65)
    assert.equal(paused.phase,'paused')
    assert.equal(paused.storm.age,strike.storm.age)
    assert.equal(paused.storm.pulse,strike.storm.pulse)
    assert.equal(paused.stormCooldown,strike.stormCooldown)
    await use('resume')
   }
   const chain=await step(.42)
   assert.equal(chain.storm.pulse,Math.min(4,ids.length))
   assert.ok(chain.stormSegments>0)
   assert.equal(chain.region,region)
   assert.equal(chain.phase,'combat')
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
   const screenshotPath=dir+'/'+name+'.png'
   const label=await p.locator('#target').innerText()
   await p.screenshot({path:screenshotPath})
   write(name,{runId:manifest.runId,mode,state,requestedState:state,appliedState,viewport:{width,height},screenshotPath,result,...chain,label,pageErrors,consoleErrors})
   const end=await step(.23)
   assert.deepEqual(end.storm.ids,ids)
   assert.equal(end.storm.pulse,ids.length)
   assert.ok(end.storm.hits>0&&end.storm.hits<=ids.length)
   assert.ok(end.storm.total>0)
   assert.equal(end.storm.kills,end.kills)
   await p.screenshot({path:dir+'/'+name+'-final.png'})
   await cast()
   const cooled=await step(1.12)
   assert.equal(cooled.storm,undefined)
   assert.equal(cooled.stormSegments,0)
   assert.ok(Math.abs(cooled.stormCooldown-21.85)<.001)
   assert.ok(cooled.mana>=end.mana)
   const samples=[descent,strike,chain,end]
   const record={name,locked:ids.length,first:strike.storm.hits,chain:chain.storm.hits,
    hits:end.storm.hits,kills:end.storm.kills,total:end.storm.total,idle:idle.renderer,
    peakSegments:Math.max(...samples.map(d=>d.stormSegments)),
    peakCalls:Math.max(...samples.map(d=>d.renderer.calls)),
    maxTriangles:Math.max(...samples.map(d=>d.renderer.triangles))}
   report.shots.push(record)
   console.log(name,record.hits,'of',record.locked,'hit,',record.kills,'kills, calls',record.idle.calls,'to',record.peakCalls)
  }
  if(mobile){
   await p.setViewportSize({width:390,height:844})
   const portrait=async reduced=>{
    await p.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'})
    await start('storm-mountain')
    await step(0)
    await cast()
    const chain=await step(.8)
    if(reduced)assert.equal(chain.stormSegments,0)
    else assert.ok(chain.stormSegments>0)
    await p.screenshot({path:dir+(reduced?'/reduced.png':'/portrait.png')})
    const {storm:{hits,kills,total}}=await step(.23)
    return {hits,kills,total}
   }
   const full=await portrait(false)
   report.reduced=await portrait(true)
   assert.deepEqual(report.reduced,full)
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
    const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
    for(const id of regions){
     await h.setState('storm-'+id)
     h.setPausedForScreenshot(false)
     await frame()
     if(id===regions[0])rec.start()
     const start=performance.now()
     while(performance.now()-start<250)await frame()
     window.dispatchEvent(new KeyboardEvent('keydown',{key:'e'}))
     const began=performance.now()
     let visible=false
     do{
      await frame()
      if(window.__THREE_GAME_DIAGNOSTICS__.stormSegments>0)visible=true
      if(performance.now()-began>10000)throw Error('Storm did not finish in '+id)
     }while(performance.now()-began<2350||window.__THREE_GAME_DIAGNOSTICS__.storm)
     if(!visible)throw Error('No storm recorded in '+id)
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
