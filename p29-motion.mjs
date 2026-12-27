import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const p30=process.argv.includes('--p30')
const dir=p30?'artifacts/p30/motion':'artifacts/p29/motion',runId='motion-'+Date.now()
mkdirSync(dir,{recursive:true})
const write=(name,row)=>writeFileSync(dir+'/'+name+'.json',JSON.stringify(row,null,2)+'\n')
const modes=['desktop','mobile']
const scenes=['idle','repeater','cannon','smoke','bow','cool','reduced']
const captures=modes.flatMap(mode=>scenes.map(state=>({mode,state,report:dir+'/'+mode+'-'+state+'.json'})))
write('manifest',{version:1,runId,captures,artifacts:[dir+'/weapons.webm',dir+'/qa.json']})
const qa={runId,results:[],errors:[]}
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 for(const mode of modes){
  const mobile=mode==='mobile',viewport=mobile?{width:844,height:390}:{width:1280,height:720}
  const p=await browser.newPage({viewport,hasTouch:mobile,isMobile:mobile})
  const consoleErrors=[],pageErrors=[]
  p.on('pageerror',e=>{pageErrors.push(e.message);console.error(e.message)})
  p.on('response',r=>{if(r.status()>=400)consoleErrors.push(r.url())})
  p.on('console',m=>{if(m.type()==='error'){consoleErrors.push(m.text());console.error(m.text())}})
  await p.addInitScript(m=>localStorage.setItem('tmqSettings',JSON.stringify({quality:m?0:2,muted:true,shake:false})),mobile)
  await p.goto((process.env.TMQ_URL??'http://127.0.0.1:5190/')+'?pass=ma-vuc')
  await p.waitForFunction(()=>window.__THREE_GAME_TEST_HOOKS__)
  const call=(key,value)=>p.evaluate(([k,v])=>window.__THREE_GAME_TEST_HOOKS__[k](v),[key,value])
  const wait=()=>p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok()))))
  const step=async t=>{await call('advanceForScreenshot',t);await wait()}
  const tap=key=>p.locator('[data-a="'+key+'"]:visible').first().tap()
  const select=async key=>{if(mobile)await tap(key);else await p.keyboard.press(key);await wait()}
  const release=async()=>{
   if(mobile)await tap('fire')
   else {await p.mouse.down();await p.mouse.up()}
  }
  const capture=async(state,weapon,shots,lit)=>{
   const d=await p.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__)
   const name=mode+'-'+state,screenshotPath=dir+'/'+name+'.png'
   const stats=await sharp(await p.screenshot({path:screenshotPath})).stats()
   const metrics={deviation:stats.channels[0].stdev,colorEntropyBits:stats.entropy}
   const row={mode,state,phase:d.phase,weapon:d.weapon,shots:d.run.shots,cinema:d.cinema,renderer:d.renderer,depth:d.depth}
   const ok=d.phase==='combat'&&metrics.deviation>10&&metrics.colorEntropyBits>3&&!pageErrors.length&&!consoleErrors.length
   write(name,{...row,runId,viewport,screenshotPath,requestedState:state,appliedState:state,result:{ok,metrics},pageErrors,consoleErrors})
   qa.results.push(row)
   console.log(name,d.weapon,d.run.shots,d.cinema.bursts,d.cinema.light,d.renderer.calls)
   assert.ok(ok)
   assert.deepEqual([d.weapon,d.run.shots,d.cinema.bursts>0],[weapon,shots,lit])
   if(mobile||!lit)assert.equal(d.cinema.light,0)
   else if(state!=='smoke')assert.ok(d.cinema.light>0)
  }
  await call('setPausedForScreenshot',true)
  await call('p24Scene',{zone:'mountain',wave:1,seconds:9,age:15})
  await wait()
  if(!mobile)await p.mouse.move(640,360)
  await capture('idle',0,0,false)
  await release();await step(.074)
  await capture('repeater',0,1,true)
  await step(.7)
  await select('2');await release();await step(.088)
  await capture('cannon',1,2,true)
  await step(.25)
  await capture('smoke',1,2,true)
  await step(1.35)
  await select('3');await release();await step(.088)
  await capture('bow',2,3,true)
  await step(1.2)
  await capture('cool',2,3,false)
  await p.emulateMedia({reducedMotion:'reduce'})
  await select('1');await release();await step(.082)
  await capture('reduced',0,4,false)
  if(!mobile){
   await p.emulateMedia({reducedMotion:'no-preference'})
   await call('p24Scene',{zone:'mountain',wave:1,seconds:2,age:p30?18.6:15})
   if(p30)await call('focusEnemy','crawler')
   await wait()
   await p.evaluate(()=>{
    const stream=document.querySelector('canvas').captureStream(30),parts=[]
    const recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:5200000})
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
   await p.waitForTimeout(500)
   for(const [key,delay] of [['1',570],['1',620],['2',1570],['3',1450],['2',1650]]){
    await select(key);await release();await p.waitForTimeout(delay)
   }
   const clip=await p.evaluate(()=>window.endClip())
   writeFileSync(dir+'/weapons.webm',Buffer.from(clip,'base64'))
   const {frames,seconds,samples,shots}=await p.evaluate(async data=>{
    const video=document.createElement('video')
    video.muted=true
    video.src='data:video/webm;base64,'+data
    const strip=document.createElement('canvas')
    strip.width=960;strip.height=540
    const ctx=strip.getContext('2d')
    let frames=0,samples=0
    const tick=()=>{
     frames++
     if(samples<9&&video.currentTime>.22+samples*.72){
      ctx.drawImage(video,samples%3*320,Math.floor(samples/3)*180,320,180)
      samples++
     }
     if(!video.ended)video.requestVideoFrameCallback(tick)
    }
    video.requestVideoFrameCallback(tick)
    const done=new Promise((resolve,reject)=>{video.onended=resolve;video.onerror=reject})
    await video.play()
    await done
    return {frames,seconds:video.currentTime,samples:strip.toDataURL('image/jpeg',.92).split(',')[1],shots:window.__THREE_GAME_DIAGNOSTICS__.run.shots}
   },clip)
   writeFileSync(dir+'/frames.jpg',Buffer.from(samples,'base64'))
   qa.playback={frames,seconds,shots}
   console.log('playback',qa.playback)
   assert.ok(seconds>5&&frames>15&&shots>=4)
  }
  qa.errors.push(...pageErrors,...consoleErrors)
  await p.close()
 }
 assert.deepEqual(qa.errors,[])
}finally{write('qa',qa);await browser.close()}
