// Local WebGL checks using isolated Chrome contexts and the Vite-only scene hooks.
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'
import assert from 'node:assert/strict'
const dir='artifacts/p24/qa',runId='defence-'+Date.now()
mkdirSync(dir,{recursive:true})
const write=(key,row)=>writeFileSync(dir+'/'+key+'.json',JSON.stringify(row,null,2)+'\n')
const scenes=[
 ['snow','mountain',4,18,4,'snow','climber'],
 ['moon','mountain',1,70,14,'storm'],
 ['rain','coast',7,18,5,'rain','ram'],
 ['fog','grove',7,18,8.4,'fog','intruder'],
 ['claw','heaven',10,38,3.5,'fog','claw'],
 ['night','abyss',10,64,8.2,'fog','claw'],
 ['storm','mountain',10,64,12.6,'storm','claw'],
 ['dawn','coast',4,94,13,'clear']
]
const modes=['desktop','mobile'],qa={runId,results:[],errors:[]}
write('manifest',{version:1,runId,captures:modes.flatMap(mode=>[
 'camp','construction',...scenes.map(s=>s[0]),'frozen','defeat','result'
].map(state=>({mode,state,report:dir+'/'+mode+'-'+state+'.json'}))),artifacts:[dir+'/qa.json',dir+'/siege.webm']})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 for(const mode of modes){
  const mobile=mode==='mobile',viewport=mobile?{width:844,height:390}:{width:1280,height:720}
  const p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile})
  p.setDefaultTimeout(45000)
  const consoleErrors=[],pageErrors=[]
  p.on('pageerror',e=>{pageErrors.push(e.message);console.error(e.message)})
  p.on('console',m=>{if(m.type()==='error'){consoleErrors.push(m.text());console.error(m.text())}})
  p.on('response',r=>{if(r.status()>=400)consoleErrors.push(r.url())})
  await p.addInitScript(m=>localStorage.setItem('tmqSettings',JSON.stringify({quality:m?0:2,muted:true})),mobile)
  await p.goto((process.env.TMQ_URL??'http://127.0.0.1:5190/')+'?pass=ma-vuc')
  await p.waitForFunction(()=>window.__THREE_GAME_TEST_HOOKS__)
  const call=(key,value)=>p.evaluate(([k,v])=>window.__THREE_GAME_TEST_HOOKS__[k](v),[key,value])
  const wait=()=>p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok()))))
  const diag=()=>p.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__)
  const use=async key=>{
   await p.locator('[data-a="'+key+'"]:visible').first()[mobile?'tap':'click']()
   await wait()
  }
  const capture=async(state,expected)=>{
   const d=await diag(),name=mode+'-'+state,screenshotPath=dir+'/'+name+'.png'
   const stats=await sharp(await p.screenshot({path:screenshotPath})).stats()
   const metrics={deviation:stats.channels[0].stdev,colorEntropyBits:stats.entropy}
   const row={mode,state,zone:d.region,phase:d.phase,wave:d.wave,sky:d.climate,threat:d.breach,defence:d.defence,renderer:d.renderer}
   const result={ok:d.phase===expected&&metrics.deviation>10&&metrics.colorEntropyBits>3&&!pageErrors.length&&!consoleErrors.length,metrics}
   write(name,{...row,runId,viewport,screenshotPath,requestedState:state,appliedState:state,result,pageErrors,consoleErrors})
   qa.results.push(row)
   console.log(name,result.ok?'OK':'FAIL',d.breach?.kind,d.breach?.side,d.breach?.hp,d.renderer.calls)
   if(!result.ok)qa.errors.push({row,pageErrors,consoleErrors})
   return d
  }
  await call('setPausedForScreenshot',true)
  await call('p24Scene',{zone:'mountain',wave:6,camp:true})
  await wait()
  await capture('camp','intermission')
  await use('construct')
  await capture('construction','intermission')
  await use('build-tower')
  await use('build-ward')
  assert.equal((await diag()).defence.orders,0)
  assert.equal(await p.locator('[data-a^="build-"]:enabled').count(),0)
  await use('cards')
  await use('next')
  const built=(await diag()).defence
  assert.deepEqual([built.tower,built.ward,built.shield],[1,1,24])
  assert.match(await p.locator('.fortress [role=meter]').getAttribute('aria-valuetext'),/24\/24/)
  if(!mobile){
   await p.keyboard.press('Escape')
   await p.waitForFunction(()=>!document.pointerLockElement)
   await p.mouse.move(viewport.width/2,viewport.height/2)
   await wait()
  }
  for(const [state,zone,wave,seconds,age,weather,kind] of scenes){
   await call('p24Scene',{zone,wave,seconds,age})
   await wait()
   const d=await capture(state,'combat')
   assert.equal(d.climate.condition,weather)
   if(kind)assert.equal(d.breach?.kind,kind)
   if(state==='fog')assert.ok(d.gateBroken)
  }
  await call('p24Scene',{zone:'mountain',wave:4,seconds:36,age:3.5,aimAt:true})
  await wait()
  if(mobile)await use('q')
  else await p.keyboard.press('q')
  await call('advanceForScreenshot',.12)
  await wait()
  const iced=await capture('frozen','combat')
  assert.ok(iced.breach.frozen>0)
  if(mobile)await use('fire')
  else {await p.mouse.down();await p.mouse.up()}
  await call('advanceForScreenshot',.08)
  await wait()
  const shot=await diag()
  assert.equal(shot.boltCharge,1)
  assert.ok(shot.run.shots>iced.run.shots&&(!shot.breach||shot.breach.hp<iced.breach.hp),'manual shot '+JSON.stringify([shot.phase,shot.run,shot.breach]))
  await call('passObjective','defeat')
  await p.waitForSelector('#aftermath.lost:visible')
  await p.locator('#aftermath').click({force:true})
  assert.ok(await p.locator('#aftermath').isVisible())
  await capture('defeat','defeat')
  await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.tour>=3)
  await p.locator('#aftermath')[mobile?'tap':'click']()
  await p.waitForSelector('main:visible')
  await wait()
  await capture('result','defeat')
  qa[mode]={construction:built,manualHit:shot.run.hits,skipChecked:true}
  if(!mobile){
   await call('p24Scene',{zone:'mountain',wave:10,seconds:61,age:1.4})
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
   await p.waitForFunction(t=>window.__THREE_GAME_DIAGNOSTICS__.simTime>=t,start+3.6,{timeout:140000})
   const buffer=Buffer.from(await p.evaluate(()=>window.endClip()),'base64')
   assert.ok(buffer.length>50000)
   writeFileSync(dir+'/siege.webm',buffer)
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
  }
  qa.errors.push(...consoleErrors,...pageErrors)
  await p.close()
 }
 assert.deepEqual(qa.errors,[])
}finally{write('qa',qa);await browser.close()}
