import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const dir='artifacts/frost'
const regions=['coast','mountain','grove','heaven','abyss']
const modes=['desktop','mobile']
mkdirSync(dir,{recursive:true})
const write=(name,data)=>writeFileSync(dir+'/'+name+'.json',JSON.stringify(data,null,2))
const report={shots:[],weapons:[],errors:[]}
const manifest={version:1,runId:'frost-'+Date.now(),captures:[],artifacts:[dir+'/qa.json',dir+'/shots.webm']}
for(const mode of modes)for(const id of regions){
 manifest.captures.push({mode,state:'frost-'+id,report:dir+'/'+mode+'-'+id+'.json'})
 for(const beat of ['start','break','thaw'])manifest.artifacts.push(dir+'/'+mode+'-'+id+'-'+beat+'.png')
}
manifest.artifacts.push(dir+'/portrait.png',dir+'/reduced.png',dir+'/artillery.png',dir+'/crossbow.png')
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
  const cast=key=>mobile?use(key):p.keyboard.press(key)
  const noIce=d=>assert.deepEqual([d.iceShells,d.snowflakes,d.iceFragments],[0,0,0])
  const start=state=>p.evaluate(async state=>{
   const h=window.__THREE_GAME_TEST_HOOKS__
   h.setPausedForScreenshot(true)
   return (await h.setState(state))?.state
  },state)
  for(const region of regions){
   const state='frost-'+region,name=mode+'-'+region
   const appliedState=await start(state)
   assert.equal(appliedState,state)
   const idle=await step(0)
   assert.equal(idle.frost,undefined)
   noIce(idle)
   await cast('q')
   const rise=await step(.35)
   assert.ok(rise.frost.locked>0)
   assert.equal(rise.frost.broken,0)
   assert.ok(rise.snowflakes>0)
   assert.ok(Math.abs(rise.mana-65.7)<.001)
   assert.ok(Math.abs(rise.frostCooldown-17.65)<.001)
   await p.screenshot({path:dir+'/'+name+'-start.png'})
   if(region==='mountain'&&mobile){
    await use('pause')
    const paused=await step(.65)
    assert.equal(paused.phase,'paused')
    assert.equal(paused.frost.age,rise.frost.age)
    assert.equal(paused.frost.locked,rise.frost.locked)
    assert.equal(paused.frostCooldown,rise.frostCooldown)
    assert.equal(paused.snowflakes,rise.snowflakes)
    await use('resume')
   }
   // Press twice while mana is still high enough, isolating the cooldown check.
   await cast('q')
   const frozen=await step(.5)
   assert.equal(frozen.region,region)
   assert.equal(frozen.phase,'combat')
   assert.ok(Math.abs(frozen.frost.age-.85)<.001)
   assert.ok(Math.abs(frozen.mana-66.7)<.001)
   assert.equal(frozen.frost.locked,rise.frost.locked)
   assert.equal(frozen.frost.broken,0)
   assert.ok(frozen.iceShells>0&&frozen.snowflakes>0)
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
   write(name,{runId:manifest.runId,mode,state,requestedState:state,appliedState,viewport:{width,height},screenshotPath,result,...frozen,label,pageErrors,consoleErrors})
   await cast('e')
   const shattered=await step(.95)
   assert.ok(Math.abs(shattered.frost.age-1.8)<.001)
   assert.equal(shattered.frost.locked,frozen.frost.locked)
   assert.ok(shattered.storm.hits>0)
   assert.ok(shattered.frost.broken>=0&&shattered.frost.broken<=shattered.storm.hits)
   if(region==='mountain'){
    assert.ok(shattered.frost.broken>0)
    assert.ok(shattered.iceFragments>0)
   }
   await p.screenshot({path:dir+'/'+name+'-break.png'})
   const thawed=await step(2.6)
   assert.equal(thawed.frost,undefined)
   noIce(thawed)
   assert.ok(Math.abs(thawed.frostCooldown-13.6)<.001)
   await p.screenshot({path:dir+'/'+name+'-thaw.png'})
   const samples=[rise,frozen,shattered,thawed]
   const record={name,locked:frozen.frost.locked,broken:shattered.frost.broken,
    hits:shattered.storm.hits,kills:shattered.storm.kills,total:shattered.storm.total,
    iceShells:frozen.iceShells,snowflakes:frozen.snowflakes,iceFragments:shattered.iceFragments,
    idle:idle.renderer,peakCalls:Math.max(...samples.map(d=>d.renderer.calls)),
    maxTriangles:Math.max(...samples.map(d=>d.renderer.triangles))}
   report.shots.push(record)
   console.log(name,record.locked,'frozen,',record.broken,'shattered, calls',record.idle.calls,'to',record.peakCalls)
  }
  if(mobile){
   await p.setViewportSize({width:390,height:844})
   const portrait=async reduced=>{
    await p.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'})
    await start('frost-mountain')
    await step(0)
    await cast('q')
    const frozen=await step(.85)
    if(reduced)noIce(frozen)
    else assert.ok(frozen.iceShells>0&&frozen.snowflakes>0)
    await p.screenshot({path:dir+(reduced?'/reduced.png':'/portrait.png')})
    await cast('e')
    const shattered=await step(.95)
    if(reduced)noIce(shattered)
    else assert.ok(shattered.iceFragments>0)
    const {storm:{hits,kills,total},frost:{locked,broken}}=shattered
    assert.ok(broken>0)
    return {locked,broken,hits,kills,total}
   }
   const full=await portrait(false)
   report.reduced=await portrait(true)
   assert.deepEqual(report.reduced,full)
  }
  if(!mobile){
   for(const key of ['2','1']){
    const weapon=key==='2'?'artillery':'crossbow'
    await start('frost-mountain')
    await step(0)
    await cast(key)
    await cast('q')
    await step(.65)
    await p.mouse.down()
    await step(key==='2'?.08:2.6)
    await p.mouse.up()
    const d=await step(key==='2'?.72:.1)
    assert.ok(d.frost.broken>0&&d.iceFragments>0)
    assert.equal(d.frost.broken,d.kills)
    if(key==='2')assert.equal(d.burstInfo.kills,d.kills)
    await p.screenshot({path:dir+'/'+weapon+'.png'})
    report.weapons.push({weapon,ammo:d.ammo,broken:d.frost.broken,fragments:d.iceFragments,burst:d.burstInfo})
   }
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
     await h.setState('frost-'+id)
     h.setPausedForScreenshot(false)
     await frame()
     if(id===regions[0])rec.start()
     const start=performance.now()
     while(performance.now()-start<250)await frame()
     const press=key=>window.dispatchEvent(new KeyboardEvent('keydown',{key}))
     press('q')
     let visible=false,cast=false,chain=false
     do{
      await frame()
      const d=window.__THREE_GAME_DIAGNOSTICS__
      if(d.iceShells>0&&d.snowflakes>0)visible=true
      if(!cast&&d.frost?.age>=1.3){
       press('e')
       cast=true
      }
      if(d.storm?.hits>0)chain=true
      if(performance.now()-start>15000)throw Error('Frost did not finish in '+id)
     }while(performance.now()-start<4750||window.__THREE_GAME_DIAGNOSTICS__.frost)
     if(!visible||!chain)throw Error('Missing frost or lightning in '+id)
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
