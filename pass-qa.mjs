// Run against the Vite dev server. Each context has its own temporary IndexedDB.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'
const url=process.env.TMQ_URL??'http://127.0.0.1:5190/'
const phase=['p30','p29','p25'].find(name=>process.argv.includes('--'+name))
const p25=!!phase
const dir=phase?'artifacts/'+phase+'/mountain':process.argv.includes('--p24')?'artifacts/p24/mountain':process.argv.includes('--p227')?'artifacts/p22/tuning/mountain':process.argv.includes('--p21')?'artifacts/p21/mountain':process.argv.includes('--p20')?'artifacts/p20/mountain':process.argv.includes('--p19')?'artifacts/p19/mountain':'artifacts/p18'
mkdirSync(dir,{recursive:true})
const write=(name,data)=>writeFileSync(dir+'/'+name+'.json',JSON.stringify(data,null,2))
const manifest={version:1,runId:'pass-'+Date.now(),captures:[],artifacts:[dir+'/qa.json',dir+'/victory.webm']}
for(const mode of ['desktop','mobile']){
 const shared=['gather','march','cards','camp','siege','bull','rift','king','tour','victory']
 for(const state of shared.concat(mode==='desktop'?['briefing','defeat','landmark']:['portrait'])){
  manifest.captures.push({mode,state,report:dir+'/'+mode+'-'+state+'.json'})
 }
}
write('manifest',manifest)
const report={shots:[],runs:[],errors:[]}
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 for(const mode of ['desktop','mobile']){
  const mobile=mode==='mobile',width=mobile?844:1280,height=mobile?390:720
  const p=await browser.newPage({isMobile:mobile,hasTouch:mobile,viewport:{width,height}})
  const pageErrors=[],consoleErrors=[]
  const error=(list,msg)=>{console.error(msg);list.push(msg);report.errors.push(msg)}
  p.on('pageerror',e=>error(pageErrors,e.message))
  p.on('console',m=>{if(m.type()==='error')error(consoleErrors,m.text())})
  p.on('response',r=>{if(r.status()>=400)error(consoleErrors,r.url())})
  p.setDefaultTimeout(24000)
  await p.addInitScript(quality=>localStorage.setItem('tmqSettings',JSON.stringify({quality,muted:true})),mobile?0:2)
  const diag=()=>p.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__)
  const frame=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
  const hook=(name,x)=>p.evaluate(([name,x])=>window.__THREE_GAME_TEST_HOOKS__[name](x),[name,x])
  async function boot(){
   await p.goto(url)
   await p.waitForFunction(()=>window.__THREE_GAME_TEST_HOOKS__)
   await hook('setPausedForScreenshot',true)
   await frame()
  }
  const use=async id=>{
   const target=p.locator('[data-a="'+id+'"]:visible').first()
   await target[mobile?'tap':'click']()
   if(['start','continue','raid'].includes(id))await p.locator('main.workshop:visible').waitFor()
   await frame()
  }
  const step=async t=>{
   while(t>0){await hook('advanceForScreenshot',Math.min(t,5));t-=5}
   await frame()
  }
  const objective=async (goal='wave')=>{
   await hook('passObjective',goal)
   await frame()
   const d=await diag()
   console.log(mode,goal,d.phase,d.wave,d.kills,d.fortress,d.troops,d.pendingCards)
   return d
  }
  const snap=async state=>{
   const name=mode+'-'+state,screenshotPath=dir+'/'+name+'.png'
   const d=await diag(),viewport=p.viewportSize()
   const buf=await p.screenshot({path:screenshotPath})
   const stats=await sharp(await sharp(buf).resize(160,90).png().toBuffer()).stats()
   const metrics={deviation:stats.channels[0].stdev,entropy:stats.entropy}
   const result={ok:metrics.entropy>2&&metrics.deviation>12,metrics}
   assert.ok(result.ok)
   const shot={name,wave:d.wave,phase:d.phase,kills:d.kills,troops:d.troops,calls:d.renderer.calls}
   report.shots.push(shot)
   write(name,{runId:manifest.runId,mode,state,requestedState:state,appliedState:state,viewport,screenshotPath,result,...d,pageErrors,consoleErrors})
   console.log(name,d.renderer.calls)
  }
  const read=async key=>p.evaluate(async k=>(await import('/src/save.ts')).checkpoint(undefined,'mountain',k),key)
  await boot()
  // Keep an independent, valid V2 legacy campaign in the same region.
  await p.evaluate(async ()=>{
   const {Game}=await import('/src/game.ts'),{snapshot,checkpoint}=await import('/src/save.ts')
   const legacy=new Game()
   legacy.start('mountain')
   legacy.wave=4
   await checkpoint(snapshot(legacy,0))
  })
  await boot()
  await use('map');await use('region-0')
  await use('raid')
  assert.equal((await diag()).unified,true)
  assert.equal(await p.locator('.mode-picker:visible').count(),0)
  if(!mobile)await snap('briefing')
  await use('next')
  assert.equal((await diag()).muster,8)
  await step(1)
  await snap('gather')
  await step(18)
  assert.equal((await diag()).muster,0)
  await snap('march')
  if(mobile)await use('fire')
  else await p.mouse.click(width/2,height/2)
  await frame()
  assert.equal((await diag()).ammo,29)
  if(mobile)await use('q')
  else await p.keyboard.press('q')
  await step(.4)
  assert.ok((await diag()).frost.locked>100)
  const second=await objective()
  assert.equal(second.wave,2)
  assert.equal(second.pendingCards,1)
  if(mobile)await use('choices')
  else {await p.keyboard.press('u');await frame()}
  assert.equal((await diag()).cardBreak,true)
  const paused=(await diag()).frost.age
  await step(1)
  assert.equal((await diag()).frost.age,paused)
  assert.equal(await p.locator('[data-a=forge]:visible').count(),0)
  await snap('cards')
  await use('claim')
  assert.equal((await diag()).pendingCards,0)
  if(mobile)await use('next')
  else{await p.keyboard.press('Escape');await frame()}
  assert.equal((await diag()).wave,2)
  assert.equal(await read(true),undefined)
  assert.equal((await objective()).wave,3)
  const camp=await objective()
  assert.equal(camp.phase,'intermission')
  assert.equal(camp.pendingCards,2)
  await snap('camp')
  if(p25||process.argv.includes('--p24')){
   await use('construct');await use('build-ward')
   if(p25){
    await use('arts');await use('attune-lotus')
    assert.equal((await read(true)).command.formation,'lotus')
   }
   await use('cards')
   assert.deepEqual((await read(true)).fortifications,{tower:0,ward:1})
  }
  await use('claim')
  await use('training');await use('train-walls');await use('cards')
  await use('forge');await use('evolve');await use('cards')
  const save=await read(true)
  assert.equal(save.wave,3)
  assert.equal(save.training.walls,1)
  assert.equal(save.tiers[save.weapon],2)
  assert.equal((await read(false)).wave,4)
  if(!mobile){
   await boot()
   await use('continue')
   const d=await diag()
   assert.equal(d.pendingCards,1)
   assert.deepEqual(d.tiers,save.tiers)
   if(p25||process.argv.includes('--p24')){
    if(p25)assert.equal(d.command.formation,'lotus')
    assert.equal(d.defence.ward,1)
    assert.equal(d.defence.orders,0)
   }
   assert.equal(d.kills,save.kills)
   await use('next')
   await step(3)
   assert.equal((await objective('defeat')).phase,'defeat')
   await snap('defeat')
   await use('continue')
   assert.equal((await diag()).wave,3)
   if(p25||process.argv.includes('--p24'))assert.equal((await diag()).defence.ward,1)
   if(p25)assert.equal((await diag()).command.formation,'lotus')
  }
  await use('next')
  assert.equal((await diag()).muster,0)
  if(p25){
   if(mobile)await use('command')
   else await p.keyboard.press('c')
   await use('summon-dragon')
  }
  await step(8)
  if(p25)assert.equal((await diag()).command.active.id,'dragon')
  await snap('siege')
  assert.equal((await objective()).wave,5)
  await step(7)
  assert.ok((await diag()).mini)
  await snap('bull')
  assert.equal((await objective()).wave,6)
  await step(3)
  assert.equal((await objective()).phase,'intermission')
  assert.equal((await read(true)).wave,6)
  await use('next')
  await step(2.3)
  assert.ok((await diag()).gate)
  await snap('rift')
  assert.equal((await objective()).wave,8)
  await step(3)
  assert.equal((await objective()).wave,9)
  await step(3)
  assert.equal((await objective()).phase,'intermission')
  assert.equal((await read(true)).wave,9)
  await use('next')
  assert.equal((await diag()).bossHp,3400)
  await step(10)
  await snap('king')
  if(mobile){
   await p.setViewportSize({width:390,height:844})
   await frame()
   await snap('portrait')
   await p.setViewportSize({width,height})
   await frame()
  }else await p.evaluate(()=>{
   const stream=document.querySelector('canvas').captureStream(24)
   const rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:4000000})
   const chunks=[]
   rec.ondataavailable=e=>chunks.push(e.data)
   window.clip=()=>new Promise(done=>{
    rec.onstop=()=>{
     const file=new FileReader()
     file.onload=()=>done(file.result.split(',')[1])
     file.readAsDataURL(new Blob(chunks))
     stream.getTracks().forEach(t=>t.stop())
    }
    rec.stop()
   })
   rec.start()
  })
  const win=await objective(mobile?'wave':'boss')
  assert.equal(win.phase,'victory')
  assert.ok(mobile?win.kills===790:win.kills<790)
  assert.equal(await read(true),undefined)
  assert.equal((await read(false)).wave,4)
  const film=p.locator('#aftermath')
  assert.ok(await film.isVisible())
  await p.mouse.click(width/2,height/2)
  assert.ok(await film.isVisible())
  await hook('setPausedForScreenshot',false)
  await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.tour>.8)
  await snap('tour')
  await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.tour>=3.05)
  const unlocked=(await diag()).tour
  if(!mobile){
   await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.tour>=4)
   await snap('landmark')
  }
  if(mobile)await film.tap()
  await film.waitFor({state:'hidden'})
  if(!mobile){
   const clip=Buffer.from(await p.evaluate(()=>window.clip()),'base64')
   assert.ok(clip.length>30000)
   writeFileSync(dir+'/victory.webm',clip)
   report.videoBytes=clip.length
   report.playback=await p.evaluate(async base64=>{
    const video=document.createElement('video')
    video.muted=true
    video.src='data:video/webm;base64,'+base64
    await video.play()
    await new Promise((done,fail)=>{video.onended=done;video.onerror=fail})
    return {seconds:video.currentTime,width:video.videoWidth,height:video.videoHeight}
   },clip.toString('base64'))
   assert.ok(report.playback.seconds>6&&report.playback.seconds<11)
  }
  await snap('victory')
  report.runs.push({mode,via:mobile?'quota':'boss',kills:win.kills,unlocked,skip:mobile,legacyRetained:true})
  await p.close()
 }
 assert.deepEqual(report.errors,[])
 assert.equal(report.shots.length,manifest.captures.length)
}finally{
 write('manifest',manifest)
 write('qa',report)
 await browser.close()
}
