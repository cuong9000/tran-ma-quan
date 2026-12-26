// Run against the Vite development server. All saves live in isolated profiles.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import sharp from 'sharp'
import {mkdirSync,writeFileSync} from 'node:fs'

const dir='artifacts/beach'
const base=process.env.TMQ_URL??'http://127.0.0.1:5190/'
const write=(name,data)=>writeFileSync(dir+'/'+name+'.json',JSON.stringify(data,null,2)+'\n')
mkdirSync(dir,{recursive:true})
const manifest={version:1,runId:'beach-'+Date.now(),captures:[],artifacts:[dir+'/qa.json',dir+'/landing.webm',dir+'/landing-close.webm',dir+'/broadside.webm']}
const qa={runId:manifest.runId,captures:[],broadside:[],errors:[]}
const sizes={desktop:{width:1280,height:720},mobile:{width:844,height:390}}
for(const mode of Object.keys(sizes)){
 for(const state of ['fleet','ramp','shore','charge','shot','gate','deck','parry',...(mode==='desktop'?['boss','aftermath']:['ice'])]){
  manifest.captures.push({mode,state,report:dir+'/'+mode+'-'+state+'.json'})
 }
}
write('manifest',manifest)
async function inspectDeck(p,mobile){
 await p.evaluate(mobile=>{
  const canvas=document.querySelector('canvas.battle-view')
  if(mobile){
   const drag=(action,y)=>canvas.dispatchEvent(new PointerEvent(action,{bubbles:true,pointerType:'touch',pointerId:7,clientX:300,clientY:y}))
   drag('pointerdown',200)
   drag('pointermove',170)
   drag('pointerup',170)
  }else document.dispatchEvent(new PointerEvent('pointermove',{pointerType:'mouse',movementY:-60}))
 },mobile)
 if(mobile)await p.locator('[data-a=zoom]').tap()
 else await p.mouse.down({button:'right'})
}
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 for(const [mode,viewport] of Object.entries(sizes)){
  const mobile=mode==='mobile'
  const p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile})
  p.setDefaultTimeout(45000)
  const pageErrors=[],consoleErrors=[]
  const fail=(log,error)=>{log.push(error);qa.errors.push(error);console.error(error)}
  p.on('pageerror',e=>fail(pageErrors,e.message))
  p.on('console',m=>{if(m.type()==='error')fail(consoleErrors,m.text())})
  p.on('response',r=>{if(r.status()>=400)fail(consoleErrors,r.url())})
  await p.addInitScript(m=>localStorage.setItem('tmqSettings',JSON.stringify({muted:true,quality:m?0:1})),mobile)
  const frame=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
  const hook=(method,value)=>p.evaluate(([m,x])=>window.__THREE_GAME_TEST_HOOKS__[m](x),[method,value])
  const diag=()=>p.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__)
  const freeze=x=>hook('setPausedForScreenshot',x)
  async function use(id){
   await p.locator('[data-a="'+id+'"]:visible').first()[mobile?'tap':'click']()
   await frame()
  }
  async function step(t){
   while(t>1e-8){await hook('advanceForScreenshot',Math.min(5,t));t-=5}
   await frame()
   return diag()
  }
  async function boot(){
   await p.goto(base+'?pass=hai-long-quan')
   await p.waitForFunction(()=>window.__THREE_GAME_TEST_HOOKS__)
   await freeze(true)
   await use('next')
   const d=await diag()
   assert.equal(d.region,'coast')
   assert.equal(d.muster,8)
   assert.equal(d.landing.ships.length,5)
   assert.equal(d.landing.soldiers.length,0)
   return d
  }
  async function snap(state){
   const d=await diag()
   const name=mode+'-'+state,screenshotPath=dir+'/'+name+'.png'
   const buffer=await p.screenshot({path:screenshotPath})
   const {width,height}=viewport
   const crop=await sharp(buffer).extract({left:Math.floor(width*.15),top:Math.floor(height*.23),width:Math.floor(width*.7),height:Math.floor(height*.46)}).png().toBuffer()
   const stats=await sharp(crop).stats()
   const metrics={colorEntropyBits:stats.entropy,deviation:stats.channels[0].stdev}
   const ok=metrics.colorEntropyBits>3&&metrics.deviation>12&&!qa.errors.length
   const ships=d.landing.ships.length,men=d.landing.soldiers.length
   const item={mode,state,time:d.run.seconds,wave:d.wave,ships,men,hp:d.fortress,renderer:d.renderer}
   write(name,{runId:manifest.runId,requestedState:state,appliedState:state,viewport,screenshotPath,pageErrors,consoleErrors,result:{ok,metrics},...item})
   console.log(name,d.wave,ships,men,d.fortress,d.renderer.calls,d.renderer.triangles)
   qa.captures.push(item)
   assert.ok(ok)
  }
  let d=await boot()
  await snap('fleet')
  const original=d.landing.ships.map(e=>e.uid)
  d=await step(13.6)
  assert.ok(d.landing.ships.some(e=>e.ramp===1&&e.remaining>0&&e.remaining<8))
  assert.ok(d.landing.soldiers.some(e=>e.y>0&&e.z< -37))
  assert.ok(d.landing.soldiers.some(e=>e.y<0))
  await snap('ramp')
  d=await step(3.1)
  assert.equal(d.landing.soldiers.length,40)
  assert.ok(d.landing.soldiers.some(e=>e.z> -30))
  await snap('shore')
  if(mobile)await use('fire')
  else {await p.mouse.down();await p.mouse.up();await frame()}
  assert.equal((await diag()).ammo,d.ammo-1)
  if(mobile)await use('pause')
  else await p.keyboard.press('Escape')
  await p.locator('[data-a=resume]:visible').waitFor()
  await frame()
  const paused=await diag()
  assert.equal(paused.phase,'paused')
  assert.deepEqual((await step(1)).landing,paused.landing)
  await use('resume')
  d=await step(3.2)
  assert.ok(d.landing.escorts.some(e=>e.side<0&&e.warning))
  assert.ok(d.landing.volleyParts>0)
  await snap('charge')
  d=await step(1.7)
  assert.ok(d.landing.shells[0]?.x<0)
  assert.match(await p.locator('#alert').innerText(),/Bắn vỡ Hỏa Châu/)
  await snap('shot')
  d=await step(.9)
  assert.ok(d.fortress<1000)
  await snap('gate')
  d=await step(4)
  assert.ok(d.landing.ships.length>0&&d.landing.ships.every(e=>!original.includes(e.uid)))
  if(!mobile){
   for(let wave=1;wave<=9;wave++){
    await hook('passObjective','wave')
    await frame()
    d=await diag()
    if(wave%3===0){assert.equal(d.phase,'intermission');await use('next')}
    d=await diag()
    assert.equal(d.wave,wave+1)
    assert.equal(d.phase,'combat')
   }
   d=await step(7)
   assert.equal(d.bossId,'hai_long_vuong')
   await snap('boss')
   await hook('passObjective','boss');await frame()
   assert.equal((await diag()).phase,'victory')
   await freeze(false)
   await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.tour>.85)
   await snap('aftermath')
   await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.tour>3.05)
   await p.locator('#aftermath').click()
   await p.locator('#aftermath').waitFor({state:'hidden'})
   // Aim the physical cannon at the central transport using the pointer path.
   await boot()
   await p.keyboard.press('2')
   await frame()
   await p.evaluate(()=>document.dispatchEvent(new PointerEvent('pointermove',{pointerType:'mouse',movementY:-189})))
   await frame()
   for(let j=0;j<3;j++){
    await p.mouse.down();await p.mouse.up();await step(1.92)
   }
   d=await diag()
   qa.intercept={kills:d.kills,shots:d.run.shots,ships:d.landing.ships.length}
   console.log('intercept',qa.intercept)
   assert.ok(d.kills>=1&&d.landing.ships.length<5)
  }
  await boot()
  await inspectDeck(p,mobile)
  d=await step(13.05)
  assert.equal(d.zoom,true)
  assert.ok(Math.abs(d.landing.pitch+25.2)<.1)
  const onRamp=d.landing.soldiers.filter(e=>e.z< -37)
  assert.ok(onRamp.length>=2)
  assert.ok(onRamp.every(e=>d.landing.ships.some(ship=>ship.ramp===1&&Math.abs(e.x-ship.x)<1)))
  await snap('deck')
  // Replay the same first volley. Intercept with a bolt while the pearl
  // is moving on desktop, then repeat after freezing it on touch.
  // The control uses the same timestep boundaries and frost timing, so
  // melee attacks landing near this timestamp contribute equally.
  async function setupVolley(){
   await boot()
   let state=await step(21.6)
   const shot=state.landing.shells[0]
   assert.ok(shot&&shot.left>0)
   if(mobile){
    await use('q')
    state=await step(2)
    assert.equal(state.landing.shells[0].left,shot.left)
   }
   return state
  }
  await setupVolley()
  await step(.1)
  const undefended=(await step(1.3+(mobile?2:0))).fortress
  d=await setupVolley()
  const shot=d.landing.shells[0]
  if(mobile){
   assert.match(await p.locator('#alert').innerText(),/đóng băng/)
   await snap('ice')
  }
  await p.evaluate(({shot,mobile,yaw,pitch})=>{
   const x=(yaw+Math.atan2(shot.x,-shot.z)*180/Math.PI)/.105
   const y=(pitch-Math.atan2(shot.y-19.5,Math.hypot(shot.x,shot.z))*180/Math.PI)/.105
   if(!mobile)document.dispatchEvent(new PointerEvent('pointermove',{pointerType:'mouse',movementX:x,movementY:y}))
   else{
    const c=document.querySelector('canvas.battle-view')
    const drag=(action,x,y)=>c.dispatchEvent(new PointerEvent(action,{bubbles:true,pointerType:'touch',pointerId:7,clientX:x,clientY:y}))
    drag('pointerdown',420,210)
    drag('pointermove',420+x/2,210+y/2)
    drag('pointerup',420+x/2,210+y/2)
   }
  },{shot,mobile,yaw:d.landing.yaw,pitch:d.landing.pitch})
  await frame()
  if(mobile)await use('fire')
  else {await p.mouse.down();await p.mouse.up();await frame()}
  d=await step(.1)
  assert.deepEqual([d.landing.shells.length,d.kills,d.gold,d.run.hits],[0,0,0,1])
  assert.match(await p.locator('#hit').innerText(),/Đã phá Hỏa Châu/)
  await snap('parry')
  d=await step(1.3+(mobile?2:0))
  assert.equal(d.fortress-undefended,14)
  qa.broadside.push({mode,undefended,protected:d.fortress,shots:d.run.shots,hits:d.run.hits,kills:d.kills,gold:d.gold})
  await p.close()
 }
 async function recordLanding(close,volley=false){
 const clip=await browser.newPage({viewport:{width:1152,height:648}})
 clip.on('pageerror',e=>qa.errors.push(e.message))
 clip.on('console',m=>{if(m.type()==='error')qa.errors.push(m.text())})
 await clip.addInitScript(()=>localStorage.setItem('tmqSettings',JSON.stringify({muted:true,quality:1})))
 await clip.goto(base+'?pass=hai-long-quan')
 await clip.waitForFunction(()=>window.__THREE_GAME_TEST_HOOKS__)
 await clip.evaluate(()=>window.__THREE_GAME_TEST_HOOKS__.setPausedForScreenshot(true))
 await clip.locator('[data-a=next]').click()
 if(close)await inspectDeck(clip,false)
 const movie=await clip.evaluate(async volley=>{
  const hooks=window.__THREE_GAME_TEST_HOOKS__
  hooks.advanceForScreenshot(5)
  hooks.advanceForScreenshot(3)
  if(volley){hooks.advanceForScreenshot(5);hooks.advanceForScreenshot(5)}
  const frame=()=>new Promise(done=>requestAnimationFrame(done))
  await frame();await frame()
  const stream=document.querySelector('canvas').captureStream(30)
  const rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:4500000})
  const chunks=[]
  rec.ondataavailable=e=>chunks.push(e.data)
  const done=new Promise(resolve=>rec.onstop=()=>{
   const reader=new FileReader()
   reader.onload=()=>resolve(reader.result.split(',')[1])
   reader.readAsDataURL(new Blob(chunks))
   stream.getTracks().forEach(track=>track.stop())
  })
  let frames=0
  rec.start()
  hooks.setPausedForScreenshot(false)
  const start=performance.now()
  while(window.__THREE_GAME_DIAGNOSTICS__.run.seconds<(volley?26.2:18.2)){
   await frame()
   frames++
   if(performance.now()-start>90000)throw Error('clip timed out')
  }
  rec.stop()
  return {frames,seconds:(performance.now()-start)/1000,data:await done}
 },volley)
 const bytes=Buffer.from(movie.data,'base64')
 assert.ok(bytes.length>100000&&movie.frames>=90)
 const name=volley?'broadside.webm':close?'landing-close.webm':'landing.webm'
 writeFileSync(dir+'/'+name,bytes)
 await clip.close()
 const report={frames:movie.frames,seconds:movie.seconds,bytes:bytes.length}
 console.log(name,report)
 return report
 }
 qa.clip=await recordLanding(false)
 qa.close=await recordLanding(true)
 qa.volley=await recordLanding(false,true)
 assert.deepEqual(qa.errors,[])
 write('qa',qa)
}finally{await browser.close()}
