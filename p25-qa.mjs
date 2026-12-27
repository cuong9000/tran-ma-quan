// Local WebGL checks using isolated Chrome contexts and the Vite-only scene hooks.
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'
import assert from 'node:assert/strict'
const dir='artifacts/p25/qa',runId='summons-'+Date.now()
mkdirSync(dir,{recursive:true})
const write=(key,row)=>writeFileSync(dir+'/'+key+'.json',JSON.stringify(row,null,2)+'\n')
const scenes=[
 ['dragon','mountain','thunder','blades'],
 ['tiger','grove','ice','lotus'],
 ['phoenix','heaven','flame','blades'],
 ['turtle','coast','ice','lotus'],
 ['immortal','abyss','thunder','blades']
]
const modes=['desktop','mobile'],qa={runId,results:[],errors:[]}
write('manifest',{version:1,runId,captures:modes.flatMap(mode=>[
 'empty','construction','arts','command','attack','focus','cooldown',...scenes.map(s=>s[0])
 ].concat(mode==='mobile'?['portrait-arts','portrait-command']:[]).map(state=>({mode,state,report:dir+'/'+mode+'-'+state+'.json'}))),artifacts:[dir+'/qa.json',dir+'/guardians.webm']})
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
   const row={mode,state,zone:d.region,phase:d.phase,wave:d.wave,command:d.command,defence:d.defence,renderer:d.renderer}
   const result={ok:d.phase===expected&&metrics.deviation>10&&metrics.colorEntropyBits>3&&!pageErrors.length&&!consoleErrors.length,metrics}
   write(name,{...row,runId,viewport:p.viewportSize(),screenshotPath,requestedState:state,appliedState:state,result,pageErrors,consoleErrors})
   qa.results.push(row)
   console.log(name,result.ok?'OK':'FAIL',d.command.order,d.command.souls,d.renderer.calls)
   if(!result.ok)qa.errors.push({row,pageErrors,consoleErrors})
   return d
  }
  const portrait=async (name,phase)=>{
   if(!mobile)return
   await p.setViewportSize({width:360,height:740})
   await wait()
   await capture('portrait-'+name,phase)
   const overflow=await p.locator('main section').evaluate(node=>node.scrollWidth-node.clientWidth)
   assert.ok(overflow<2,'overflow '+name+' '+overflow)
   await p.setViewportSize(viewport)
   await wait()
  }
  await call('setPausedForScreenshot',true)

  const open=async()=>{
   if(mobile)await use('command')
   else {await p.keyboard.press('c');await wait()}
   assert.equal((await diag()).command.open,true)
  }
  const step=async t=>{await call('advanceForScreenshot',t);await wait()}
  const reset=async()=>{
   if(!mobile){
    await p.keyboard.press('Escape')
    await p.waitForFunction(()=>!document.pointerLockElement)
    await wait()
   }
  }
  await call('p24Scene',{zone:'mountain',wave:1,seconds:9,age:9})
  await wait()
  await open()
  await capture('empty','paused')
  assert.equal(await p.locator('[data-a^="summon-"]:enabled').count(),0)
  await use('command-close')
  await reset()
  for(const [id,zone,tower,formation] of scenes){
   await call('p24Scene',{zone,wave:6,camp:true})
   await wait()
   await use('construct')
   if(id==='dragon')await capture('construction','intermission')
   await use('build-tower')
   await use('build-ward')
   await use('arts')
   await use('attune-'+tower)
   await use('attune-'+formation)
   if(id==='dragon')await capture('arts','intermission')
   if(id==='dragon')await portrait('arts','intermission')
   await use('cards')
   await use('next')
   let d=await diag()
   assert.equal(d.command.tower,tower)
   assert.equal(d.command.formation,formation)
   if(id==='dragon'){
    await step(.42)
    await open()
    await capture('command','paused')
    await portrait('command','paused')
    const clock=(await diag()).run.seconds
    await step(.4)
    assert.equal((await diag()).run.seconds,clock)
    await use('order-attack')
    assert.equal((await diag()).command.order,'attack')
    await capture('attack','combat')
    await open()
    await use('order-focus')
    assert.equal((await diag()).command.order,'focus')
    await capture('focus','combat')
   }
   await open()
   const prior=(await diag()).command.souls
   if(mobile){await use('inspect-'+id);await use('summon-'+id)}
   else {await p.keyboard.press(String(scenes.findIndex(row=>row[0]===id)+1));await wait()}
   await step(.84)
   d=await capture(id,'combat')
   assert.equal(d.command.active?.id,id)
   assert.ok(d.command.active.strikes>0&&d.command.souls<prior+30)
   if(id==='dragon'){
    await open()
    await capture('cooldown','paused')
    assert.equal(await p.locator('[data-a^="summon-"]:enabled').count(),0)
    await use('command-close')
   }
   if(!mobile&&id==='immortal'){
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
    // Allow the first encoded WebGL frame to arrive before timing the clip.
    await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.command.active?.age>1)
    await p.waitForTimeout(5600)
    const buffer=Buffer.from(await p.evaluate(()=>window.endClip()),'base64')
    assert.ok(buffer.length>50000)
    writeFileSync(dir+'/guardians.webm',buffer)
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

   await reset()
  }
  qa.errors.push(...consoleErrors,...pageErrors)
  await p.close()
 }
 assert.deepEqual(qa.errors,[])
}finally{write('qa',qa);await browser.close()}
